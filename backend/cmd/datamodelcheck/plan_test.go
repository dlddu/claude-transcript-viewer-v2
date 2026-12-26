package main

import "testing"

func TestClassifyAccess(t *testing.T) {
	byName := map[string]schemaIndex{
		"sqlite_autoindex_transcript_sessions_1": {
			Table:  "transcript_sessions",
			Name:   "sqlite_autoindex_transcript_sessions_1",
			Origin: "pk",
			Label:  "PK(transcript_sessions)",
		},
	}
	cases := []struct {
		detail    string
		table     string
		index     string
		supported bool
		isAccess  bool
	}{
		{"SEARCH transcript_sessions USING INDEX sqlite_autoindex_transcript_sessions_1 (session_id=?)", "transcript_sessions", "PK(transcript_sessions)", true, true},
		{"SEARCH t USING INTEGER PRIMARY KEY (rowid=?)", "t", "PK(t)", true, true},
		{"SEARCH t USING PRIMARY KEY (a=?)", "t", "PK(t)", true, true},
		{"SCAN transcript_sessions", "transcript_sessions", "", false, true},
		{"SCAN transcript_sessions USING COVERING INDEX sqlite_autoindex_transcript_sessions_1", "transcript_sessions", "PK(transcript_sessions)", false, true},
		{"USE TEMP B-TREE FOR ORDER BY", "", "", false, false},
	}
	for _, c := range cases {
		a, ok := classifyAccess(c.detail, byName)
		if ok != c.isAccess {
			t.Fatalf("classifyAccess(%q) 접근 여부 = %v, 기대 %v", c.detail, ok, c.isAccess)
		}
		if !ok {
			continue
		}
		if a.Table != c.table || a.Index != c.index || a.Supported != c.supported {
			t.Fatalf("classifyAccess(%q) = %+v, 기대 table=%s index=%s supported=%v", c.detail, a, c.table, c.index, c.supported)
		}
	}
}

func TestExpectedSupport(t *testing.T) {
	search := []planAccess{{Table: "transcript_sessions", Index: "PK(transcript_sessions)", Supported: true}}
	scan := []planAccess{{Table: "transcript_sessions"}}

	if kind, value := expectedSupport("select", search); kind != "index" || value != "PK(transcript_sessions)" {
		t.Fatalf("select 지원 = %s/%s, 기대 index/PK(transcript_sessions)", kind, value)
	}
	if kind, value := expectedSupport("select", scan); kind != "fullscan" || value != "" {
		t.Fatalf("select 풀스캔 = %s/%s, 기대 fullscan/빈 값", kind, value)
	}
	if kind, value := expectedSupport("upsert", scan); kind != "none" || value != "—" {
		t.Fatalf("upsert = %s/%s, 기대 none/—", kind, value)
	}
	if kind, value := expectedSupport("insert", nil); kind != "none" || value != "—" {
		t.Fatalf("insert = %s/%s, 기대 none/—", kind, value)
	}
	join := []planAccess{
		{Table: "messages", Index: "idx_messages_session", Supported: true},
		{Table: "sessions", Index: "PK(sessions)", Supported: true},
	}
	if kind, value := expectedSupport("select", join); kind != "index" || value != "messages: idx_messages_session; sessions: PK(sessions)" {
		t.Fatalf("조인 지원 = %s/%s, 기대 index/messages: idx_messages_session; sessions: PK(sessions)", kind, value)
	}
}

func TestPlaceholderCount(t *testing.T) {
	cases := map[string]int{
		"SELECT s3_prefix FROM transcript_sessions WHERE session_id = ?": 1,
		"INSERT INTO t (a, b) VALUES (?, ?)":                             2,
		"SELECT * FROM t WHERE a = $2 AND b = $1":                        2,
		"SELECT * FROM t": 0,
	}
	for query, want := range cases {
		if got := placeholderCount(query); got != want {
			t.Fatalf("placeholderCount(%q) = %d, 기대 %d", query, got, want)
		}
	}
}
