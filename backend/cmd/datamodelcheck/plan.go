package main

// plan.go — 불변식 3(패턴 ↔ 인덱스 지원)의 엔진 판정.
//
// 대상: docs/data-model/query-patterns.md 의 지원 칸 · 미사용 인덱스 표,
//       docs/data-model/fullscan-criteria.md 의 풀스캔 허용 기준
// 실재: 마이그레이션을 전부 적용한 빈 DB 의 쿼리 플랜(EXPLAIN QUERY PLAN, ANALYZE 없음)
//
// 지원 = 인덱스 조건이 붙은 접근(SEARCH … USING [COVERING] INDEX · USING INTEGER/PRIMARY KEY).
// 그 밖의 접근(SCAN …, SCAN … USING INDEX, 정렬 전용 TEMP B-TREE 단계)은 풀스캔이다.
// 정렬 단계는 판정하지 않고 표시만 한다.

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"

	"github.com/dlddu/claude-transcript-viewer-v2/backend/migrations"
)

// planAccess 는 엔진 플랜의 테이블 접근 하나다.
type planAccess struct {
	Table     string `json:"table"`
	Index     string `json:"index,omitempty"`
	Supported bool   `json:"supported"`
	Detail    string `json:"detail"`
}

// patternPlan 은 패턴 행 하나의 엔진 판정 결과다.
type patternPlan struct {
	PatternID string       `json:"pattern_id"`
	Site      string       `json:"site"`
	SQL       string       `json:"sql"`
	Lines     []string     `json:"plan"`
	Accesses  []planAccess `json:"accesses"`
	Support   string       `json:"expected_support"`
}

// criterionRow 는 풀스캔 허용 기준 한 줄이다.
type criterionRow struct {
	ID       string
	Text     string
	Evidence string
}

// schemaIndex 는 엔진 카탈로그의 인덱스 하나다.
type schemaIndex struct {
	Table  string
	Name   string
	Origin string
	Cols   []string
	Label  string
}

var (
	reAccessSearch = regexp.MustCompile(`^SEARCH\s+([^\s]+)\s+USING\s+(?:COVERING\s+)?(?:INTEGER\s+PRIMARY\s+KEY|PRIMARY\s+KEY|INDEX\s+([^\s(]+))`)
	reAccessScan   = regexp.MustCompile(`^SCAN\s+([^\s]+)(?:\s+USING\s+(?:COVERING\s+)?INDEX\s+([^\s(]+))?`)
	reSupportCell  = regexp.MustCompile(`^풀스캔 허용\((F[0-9]+)\):\s*(\S.*)$`)
	reDollarParam  = regexp.MustCompile(`\$\d+`)
)

// openEmptyDB 는 마이그레이션을 전부 적용한 빈 DB를 연다(C3). 체커와 Store.migrate 가 같은 적용기를 쓴다.
func openEmptyDB() (*sql.DB, error) {
	ctx := context.Background()
	db, err := sql.Open("sqlite", filepath.Join(mustTempDir(), "check.db"))
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.ExecContext(ctx, "PRAGMA foreign_keys=ON"); err != nil {
		db.Close()
		return nil, err
	}
	if err := migrations.Apply(ctx, db); err != nil {
		db.Close()
		return nil, fmt.Errorf("apply migrations: %w", err)
	}
	return db, nil
}

// schemaIndexes 는 빈 DB의 모든 테이블 인덱스를 엔진 카탈로그로 읽는다(PK 포함).
func schemaIndexes(ctx context.Context, db *sql.DB) ([]schemaIndex, error) {
	rows, err := db.QueryContext(ctx, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name")
	if err != nil {
		return nil, err
	}
	var tables []string
	for rows.Next() {
		var n string
		if err := rows.Scan(&n); err != nil {
			rows.Close()
			return nil, err
		}
		tables = append(tables, n)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	var out []schemaIndex
	for _, t := range tables {
		r, err := db.QueryContext(ctx, fmt.Sprintf("PRAGMA index_list(%q)", t))
		if err != nil {
			return nil, err
		}
		type listRow struct {
			name, origin string
		}
		var listed []listRow
		for r.Next() {
			var seq, unique, partial int
			var name, origin string
			if err := r.Scan(&seq, &name, &unique, &origin, &partial); err != nil {
				r.Close()
				return nil, err
			}
			listed = append(listed, listRow{name, origin})
		}
		r.Close()
		if err := r.Err(); err != nil {
			return nil, err
		}
		for _, ix := range listed {
			icols, err := indexColumns(ctx, db, ix.name)
			if err != nil {
				return nil, err
			}
			label := ix.name
			switch ix.origin {
			case "pk":
				label = fmt.Sprintf("PK(%s)", t)
			case "u":
				label = fmt.Sprintf("UNIQUE(%s.%s)", t, strings.Join(icols, ","))
			}
			out = append(out, schemaIndex{Table: t, Name: ix.name, Origin: ix.origin, Cols: icols, Label: label})
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Table != out[j].Table {
			return out[i].Table < out[j].Table
		}
		return out[i].Name < out[j].Name
	})
	return out, nil
}

// indexColumns 는 인덱스의 컬럼 목록을 순서대로 읽는다.
func indexColumns(ctx context.Context, db *sql.DB, name string) ([]string, error) {
	rows, err := db.QueryContext(ctx, fmt.Sprintf("PRAGMA index_info(%q)", name))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var cols []string
	for rows.Next() {
		var seqno, cid int
		var cname sql.NullString
		if err := rows.Scan(&seqno, &cid, &cname); err != nil {
			return nil, err
		}
		cols = append(cols, cname.String)
	}
	return cols, rows.Err()
}

// explainQueryPlan 은 지점 SQL을 빈 DB에서 플랜한다(C5 — SQLite 는 ANALYZE 없이 EXPLAIN QUERY PLAN).
func explainQueryPlan(ctx context.Context, db *sql.DB, query string) ([]string, error) {
	rows, err := db.QueryContext(ctx, "EXPLAIN QUERY PLAN "+query, bindArgs(query)...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []string
	for rows.Next() {
		var id, parent, notused int
		var detail string
		if err := rows.Scan(&id, &parent, &notused, &detail); err != nil {
			return nil, err
		}
		out = append(out, detail)
	}
	return out, rows.Err()
}

// bindArgs 는 지점 SQL의 자리표시자 수만큼 대표값을 묶는다 — 빈 DB 플랜은 값이 아니라 형태만 묻는다.
func bindArgs(query string) []any {
	n := placeholderCount(query)
	args := make([]any, n)
	for i := range args {
		args[i] = "x"
	}
	return args
}

// placeholderCount 는 자리표시자 수를 센다(? 와 $N).
func placeholderCount(query string) int {
	count := strings.Count(query, "?")
	for _, m := range reDollarParam.FindAllString(query, -1) {
		if v, err := strconv.Atoi(strings.TrimPrefix(m, "$")); err == nil && v > count {
			count = v
		}
	}
	return count
}

// classifyAccess 는 플랜 한 줄을 테이블 접근으로 읽는다. 두 번째 값이 false면 접근이 아니다.
func classifyAccess(detail string, byName map[string]schemaIndex) (planAccess, bool) {
	if m := reAccessSearch.FindStringSubmatch(detail); m != nil {
		a := planAccess{Table: m[1], Supported: true, Detail: detail}
		if m[2] != "" {
			a.Index = indexLabel(m[2], byName)
		} else {
			a.Index = fmt.Sprintf("PK(%s)", m[1])
		}
		return a, true
	}
	if m := reAccessScan.FindStringSubmatch(detail); m != nil {
		a := planAccess{Table: m[1], Detail: detail}
		if m[2] != "" {
			a.Index = indexLabel(m[2], byName)
		}
		return a, true
	}
	return planAccess{}, false
}

// indexLabel 은 엔진 인덱스 이름을 「인덱스 라벨」로 바꾼다(PK → PK(테이블), 제약 UNIQUE → UNIQUE(테이블.컬럼)).
func indexLabel(name string, byName map[string]schemaIndex) string {
	if ix, ok := byName[name]; ok {
		return ix.Label
	}
	return name
}

// shapeOp 는 형태의 연산 토큰을 읽는다.
func shapeOp(shape string) string {
	op, _, _ := strings.Cut(shape, " ")
	return op
}

// expectedSupport 은 엔진 판정에서 기대하는 지원 칸 값을 만든다.
// kind 는 "none"(접근 조건 없는 쓰기 · 접근 없음), "index"(인덱스 지목), "fullscan"(풀스캔 허용)이다.
func expectedSupport(op string, accesses []planAccess) (kind, value string) {
	if op == "insert" || op == "upsert" {
		return "none", "—"
	}
	if len(accesses) == 0 {
		return "none", "—"
	}
	labels := map[string]string{}
	for _, a := range accesses {
		if !a.Supported {
			return "fullscan", ""
		}
		labels[a.Table] = a.Index
	}
	tables := make([]string, 0, len(labels))
	for t := range labels {
		tables = append(tables, t)
	}
	sort.Strings(tables)
	if len(tables) == 1 {
		return "index", labels[tables[0]]
	}
	parts := make([]string, 0, len(tables))
	for _, t := range tables {
		parts = append(parts, fmt.Sprintf("%s: %s", t, labels[t]))
	}
	return "index", strings.Join(parts, "; ")
}

// parseCriteria 는 사람이 소유하는 풀스캔 허용 기준 표를 읽는다.
func parseCriteria(path string) (map[string]criterionRow, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("fullscan-criteria.md: %w", err)
	}
	rows, err := tableRows(string(raw))
	if err != nil {
		return nil, fmt.Errorf("fullscan-criteria.md 표: %w", err)
	}
	out := map[string]criterionRow{}
	for _, r := range rows {
		if len(r) < 3 {
			return nil, fmt.Errorf("fullscan-criteria.md 행의 칸이 3개보다 적다: %v", r)
		}
		id := cell(r[0])
		if id == "" {
			continue
		}
		out[id] = criterionRow{ID: id, Text: cell(r[1]), Evidence: cell(r[2])}
	}
	return out, nil
}

// judgePlans 는 카탈로그의 패턴 행마다 빈 DB 플랜을 돌려 지원 칸 · 미사용 인덱스 표를 대조한다.
func judgePlans(db *sql.DB, cat *catalog, sites []codeSite, crits map[string]criterionRow) ([]patternPlan, []schemaIndex, []violation) {
	ctx := context.Background()
	var vs []violation
	var plans []patternPlan

	siteSQL := map[string]string{}
	for _, s := range sites {
		if s.SQL != "" && siteSQL[s.Call] == "" {
			siteSQL[s.Call] = s.SQL
		}
	}
	manualSQL := map[string]string{}
	for _, m := range cat.Manual {
		if m.SQL != "" && m.PatternID != "—" && m.PatternID != "" {
			manualSQL[m.Site] = m.SQL
		}
	}

	all, err := schemaIndexes(ctx, db)
	if err != nil {
		return nil, nil, []violation{{3, "schema-catalog-failed", "index_list", err.Error()}}
	}
	byName := map[string]schemaIndex{}
	for _, ix := range all {
		byName[ix.Name] = ix
	}

	used := map[string]bool{}

	for _, p := range cat.Patterns {
		type query struct {
			site, sql string
		}
		var queries []query
		for _, call := range p.Sites {
			if s, ok := siteSQL[call]; ok {
				queries = append(queries, query{call, s})
				continue
			}
			if s, ok := manualSQL[call]; ok {
				queries = append(queries, query{call, s})
			}
		}
		if len(queries) == 0 {
			vs = append(vs, violation{3, "no-plannable-sql", p.ID,
				fmt.Sprintf("%s: 지점 SQL을 읽을 수 없다 — 카탈로그 행에 호출 지점을 적거나 수동 형태의 대표 SQL을 적는다", p.ID)})
			continue
		}

		var allAccesses []planAccess
		var baseline string
		divergent := false
		for _, q := range queries {
			lines, err := explainQueryPlan(ctx, db, q.sql)
			if err != nil {
				vs = append(vs, violation{3, "plan-failed", fmt.Sprintf("%s %s", p.ID, q.site), err.Error()})
				continue
			}
			pp := patternPlan{PatternID: p.ID, Site: q.site, SQL: q.sql, Lines: lines}
			var accesses []planAccess
			for _, l := range lines {
				a, ok := classifyAccess(l, byName)
				if !ok {
					continue
				}
				accesses = append(accesses, a)
				if a.Index != "" {
					used[a.Index] = true
				}
			}
			pp.Accesses = accesses
			kind, value := expectedSupport(shapeOp(p.Shape), accesses)
			pp.Support = expectedCell(kind, value)
			plans = append(plans, pp)
			allAccesses = append(allAccesses, accesses...)
			sig := strings.Join(accessSignature(accesses), "|")
			if baseline == "" {
				baseline = sig
			} else if baseline != sig {
				divergent = true
			}
		}
		if divergent {
			vs = append(vs, violation{3, "divergent-plans", p.ID,
				fmt.Sprintf("%s: 같은 형태의 지점들이 서로 다른 플랜을 받는다 — 지점을 고치거나 형태 정의를 정밀화한다", p.ID)})
			continue
		}

		kind, value := expectedSupport(shapeOp(p.Shape), allAccesses)
		switch kind {
		case "none":
			if p.Support != "—" {
				vs = append(vs, violation{3, "support-mismatch", p.ID, expectedRow(p, "—")})
			}
		case "index":
			if p.Support != value {
				vs = append(vs, violation{3, "support-mismatch", p.ID, expectedRow(p, value)})
			}
		case "fullscan":
			m := reSupportCell.FindStringSubmatch(p.Support)
			if m == nil {
				vs = append(vs, violation{3, "support-mismatch", p.ID,
					expectedRow(p, "풀스캔 허용(F<n>): <근거>")})
				continue
			}
			crit, ok := crits[m[1]]
			if !ok {
				vs = append(vs, violation{3, "unknown-fullscan-criterion", m[1],
					fmt.Sprintf("%s: 풀스캔 허용 기준 %s 가 fullscan-criteria.md 에 없다", p.ID, m[1])})
				continue
			}
			if !strings.Contains(crit.Evidence, p.ID) {
				vs = append(vs, violation{3, "criterion-not-applicable", p.ID,
					fmt.Sprintf("%s: 기준 %s 의 「관측 가능한 근거」 에 %s 가 없다 — 근거 칸에 적용 패턴 ID를 적는다", p.ID, crit.ID, p.ID)})
			}
		}
	}

	unused := []schemaIndex{}
	for _, ix := range all {
		if ix.Origin == "pk" {
			continue
		}
		if !used[ix.Label] {
			unused = append(unused, ix)
		}
	}
	documented := map[string]bool{}
	for _, row := range cat.Unused {
		documented[row.Index+"|"+row.Table] = true
	}
	for _, ix := range unused {
		if !documented[ix.Label+"|"+ix.Table] {
			vs = append(vs, violation{3, "missing-unused-index", ix.Label,
				fmt.Sprintf("| %s | %s | - |", ix.Label, ix.Table)})
		}
	}
	for _, row := range cat.Unused {
		found := false
		for _, ix := range unused {
			if ix.Label == row.Index && ix.Table == row.Table {
				found = true
				break
			}
		}
		if !found {
			vs = append(vs, violation{3, "stale-unused-index", row.Index,
				"remove the row — 어떤 패턴의 플랜도 이 인덱스를 쓰지 않는다"})
		}
	}
	return plans, unused, vs
}

// accessSignature 는 접근 목록을 비교 가능한 문자열로 접는다.
func accessSignature(accesses []planAccess) []string {
	out := make([]string, 0, len(accesses))
	for _, a := range accesses {
		out = append(out, fmt.Sprintf("%s|%s|%t", a.Table, a.Index, a.Supported))
	}
	sort.Strings(out)
	return out
}

// expectedCell 은 판정 종류를 사람이 읽는 지원 칸 값으로 바꾼다.
func expectedCell(kind, value string) string {
	switch kind {
	case "none":
		return "—"
	case "index":
		return value
	default:
		return "풀스캔 허용(F<n>): <근거>"
	}
}

// expectedRow 는 위반마다 함께 낼 기대 카탈로그 행(C7)이다.
func expectedRow(p patternRow, support string) string {
	return fmt.Sprintf("| `%s` | `%s` | %s | %s |", p.ID, p.Shape, support, strings.Join(p.Sites, ", "))
}
