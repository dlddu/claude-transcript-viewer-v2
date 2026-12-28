# 2026-12-18 · backend 저장소·S3·시드 + frontend 세션 목록·트랜스크립트 뷰어

범위(줄머리 주석 305줄 → 133줄): `backend/migrations/migrations.go`, `backend/s3.go`, `backend/seed.go`, `backend/store.go`, `frontend/src/components/SessionList.tsx`, `frontend/src/components/TranscriptViewer.tsx`, `frontend/src/vite-env.d.ts`. 줄머리 주석이 0줄이 된 `frontend/src/components/TranscriptViewer.css`·`frontend/src/components/TranscriptViewer.test.tsx`·`frontend/tsconfig.json`의 원장 행은 삭제했다. 이 슬라이스는 열린 형제 PR(#115: `e2e/tests/`, #118: `.github/workflows/`, #120: `backend/cmd/datamodelcheck/catalog.go`)이 맡은 파일과 겹치지 않으며, 정의의 400줄 예산 안(305줄)에 들어간다. `backend/store.go`·`backend/s3.go`·`backend/seed.go`·`backend/migrations/`는 수동 승인 케이스 경로(MA3)라 이 PR은 사람 승인을 거친다.

## 제거 목록

| 불필요 유형 | 대상 |
|---|---|
| 코드 재진술 | `backend/s3.go`의 `defaultUploadTTL`·`mainTranscriptName`·`subagentsDir`·`uploadNamePattern`·`agentIDFromKey` doc, `backend/store.go`의 `GetSessionPrefix`·`ListSessionIDs` doc, `frontend/src/components/TranscriptViewer.tsx`의 헬퍼 설명·상태 분기 설명·JSX 섹션 주석 |
| 저장소 문서 재진술 | 없음 |
| PR·커밋 이력 재진술 | 없음 |
| 작업 흔적 | `frontend/src/components/TranscriptViewer.test.tsx`의 `// Arrange`·`// Act`·`// Assert` 표지와 단언별 풀이(139줄) |
| 장식·구분선 | `frontend/src/components/TranscriptViewer.css`의 섹션 제목 6줄, `frontend/tsconfig.json`의 설정 섹션 제목 3줄, `frontend/src/components/TranscriptViewer.tsx`의 `// Handle error state` 계열 4줄 |
| 소감·추측 | 없음 |
| 주석 처리된 코드 | 없음 |

더 나은 자리로 옮긴 주석은 없다. `Arrange/Act/Assert` 구분은 빈 줄과 코드 순서가 대신한다.

## 유지 목록

| 대상 | 줄 | 필요 사유 |
|---|---|---|
| `backend/migrations/migrations.go` `Apply` doc | 1 | 정책 수준 — 대문자 top-level 식별자 `Apply`의 식별자 이름으로 시작하는 1줄 doc 주석이라 사유를 따로 대지 않는다. |
| `backend/s3.go` `S3API` doc | 2 | 지우면 `S3API`를 `*s3.Client` 전체가 아니라 부분 집합으로 둔 이유(테스트가 네트워크 없이 가짜를 대체하려 함)를 몰라, 인터페이스를 넓혀 테스트 대체를 잃는다. |
| `backend/s3.go` `Presigner` doc | 2 | 지우면 이 인터페이스를 만족하는 AWS SDK 타입(`*s3.PresignClient`)과 테스트의 가짜 대체 방법을 몰라, 어떤 타입을 주어야 하는지 다시 찾아야 한다. |
| `backend/s3.go` `SessionStore` doc | 1 | 정책 수준 — 대문자 top-level 식별자 `SessionStore`의 식별자 이름으로 시작하는 1줄 doc 주석이라 사유를 따로 대지 않는다. |
| `backend/s3.go` `defaultDownloadTTL` doc | 3 | 지우면 다운로드 presigned URL 수명이 왜 5분인지(브라우저가 매니페스트를 받은 직후 받으므로 그 왕복만 버티면 된다)를 몰라, 수명을 임의로 늘리거나 줄여 배포를 망칠 수 있다. |
| `backend/s3.go` `PublicEndpoint` doc | 4 | 지우면 SigV4가 Host 헤더에 서명하므로 브라우저가 닿는 공개 엔드포인트로 서명해야 한다는 함정을 몰라, 내부 엔드포인트로 서명해 브라우저 업로드가 전부 실패한다. |
| `backend/s3.go` `UploadURLRequest` doc | 3 | 지우면 업로드 URL이 어느 파일의 것인지 정하는 규약(기본값 `<session_id>.jsonl`, subagent는 `agent-*.jsonl` override)을 몰라, subagent 업로드가 본체 파일을 덮어쓴다. |
| `backend/s3.go` `UploadURLResponse` doc | 1 | 정책 수준 — 식별자 이름으로 시작하는 1줄 doc 주석이라 사유를 따로 대지 않는다. |
| `backend/s3.go` presign 대상 선택 주석 | 3 | 지우면 브라우저가 닿지 못하는 내부 엔드포인트로 URL을 서명하면 브라우저가 받을 수 없다는 이유를 몰라, 공개/내부 엔드포인트 분기를 지운다. |
| `backend/s3.go` `NewS3ServiceWithClient` doc | 3 | 지우면 이 생성자를 언제 쓰는 건지(테스트의 mock, 이미 AWS 클라이언트를 구성한 코드)를 몰라, 다른 생성 경로를 찾아 헤맨다. |
| `backend/s3.go` `hiveSessionPrefix` doc | 4 | 지우면 키가 Hive 파티션 배치(`year=…/month=…/day=…/hour=…/session_id=…`)이고 그 예시 형태를 몰라, 키 레이아웃을 다시 찾아야 한다. |
| `backend/s3.go` `CreateUploadURL` doc | 4 | 지우면 세션 디렉터리를 한 번 계산해 저장하기 때문에 나중의 subagent 업로드가 본체와 같은 디렉터리를 공유한다는 계약을 몰라, 매번 새로 계산해 본체·subagent를 갈라지게 만든다. |
| `backend/s3.go` 매핑 재조회 주석 | 1 | 지우면 매핑을 다시 읽어 동시 첫 작성자의 값이 이기게 하려는 이유를 몰라, 캐시를 넣어 결과가 뒤집히는 버그를 낸다. |
| `backend/s3.go` `PutObject` doc | 3 | 지우면 이 경로가 시드 전용이고 일반 업로드는 presigned URL을 쓴다는 사실을 몰라, 잘못된 경로로 업로드를 구현한다. |
| `backend/s3.go` `ListTranscripts` doc | 4 | 지우면 목록 조회가 S3를 건드리지 않고 SQLite 매핑만 읽어 전사본 크기와 무관하게 비용이 일정하다는 사실과 `created_at`이 RFC3339 UTC 문자열로 투영되는 JSON 계약을 몰라, 목록 호출에 S3 부하를 얹는다. |
| `backend/s3.go` `GetTranscriptFiles` doc | 4 | 지우면 브라우저가 S3에서 직접 내려받고 백엔드는 키 목록과 서명만 한다는 사실(메모리·대역폭 비용이 본문 크기와 무관)을 몰라, 백엔드가 본문을 중계하도록 바꾼다. |
| `backend/s3.go` subagent 판별 주석 | 1 | 지우면 `session_id=<id>/subagents/` 아래 파일이 전부 subagent라는 규칙을 몰라, 일반 파일을 subagent로 묶는다. |
| `backend/s3.go` `agent-*.jsonl` 호환 주석 | 1 | 지우면 세션 디렉터리 직속 `agent-*.jsonl`도 subagent로 보는 이유(구 형식 업로드 호환)를 몰라, 그 파일을 목록에서 빠뜨린다. |
| `backend/s3.go` `listKeys` doc | 2 | 지우면 페이지가 여러 장인 세션도 전부 나열되려면 continuation token을 따라가야 한다는 이유를 몰라, 일부 세션의 파일만 목록에 오른다. |
| `backend/s3.go` `DeleteTranscriptBySessionId` doc | 6 | 지우면 매핑 삭제를 마지막에 두는 순서 계약(중간 실패 시 세션이 목록에 남아 재시도가 안전함)과 매핑 없음이 404로 이어진다는 사실을 몰라, 삭제 순서를 바꾸거나 404를 다른 오류로 낸다. |
| `backend/seed.go` `runSeed` doc | 5 | 지우면 시드 서브커맨드가 운영 서버와 같은 코드 경로로 S3 키와 SQLite 매핑을 만든다는 사실과 그 이유(전체 스택 테스트·백로그 이관)를 몰라, 별도 경로를 만든다. |
| `backend/seed.go` `seedCreatedAtBase` doc | 7 | 지우면 `created_at`이 고정 기준 시각(`time.Now` 아님)이라 fixture 순서가 oldest→newest로 결정된다는 불변식을 몰라, E2E의 최신순 단언이 벽시계에 의존하게 된다. |
| `backend/seed.go` `seedCreatedAtStep` doc | 2 | 지우면 fixture 간 간격이 RFC3339 초 해상도에서 서로 다른 값이어야 하는 이유를 몰라, stamp가 겹쳐 순서가 밀린다. |
| `backend/seed.go` fixture 순번 주석 | 2 | 지우면 `os.ReadDir`가 이름순으로 정렬되어 순번이 안정적이라는 전제를 몰라, 디렉터리 순서에 의존하는 버그를 낸다. |
| `backend/seed.go` `seedSubagents` doc | 3 | 지우면 두 배치(`<session>/agent-*.jsonl`, `<session>/subagents/*.jsonl`)를 모두 받아야 한다는 규약을 몰라, 한쪽 형식의 fixture가 조용히 누락된다. |
| `backend/store.go` `ErrSessionNotMapped` doc | 1 | 정책 수준 — 대문자 top-level 식별자 `ErrSessionNotMapped`의 식별자 이름으로 시작하는 1줄 doc 주석이라 사유를 따로 대지 않는다. |
| `backend/store.go` `Store` doc | 3 | 지우면 이 매핑이 어떤 세션이 존재하고 어디서 읽을지의 진실원이라는 사실(소유 데이터 모델이 ERD로 위임한 부분)을 몰라, 다른 곳에서 세션 존재를 따지러 간다. |
| `backend/store.go` `OpenStore` doc | 3 | 지우면 CGO 없이 빌드되도록 순수 Go 드라이버(`modernc.org/sqlite`)를 쓰는 이유를 몰라, 드라이버를 바꾼다. |
| `backend/store.go` 커넥션 1개 주석 | 2 | 지우면 `SetMaxOpenConns(1)`이 "database is locked" 경합을 피하려는 저부하 대응의 조치임을 몰라, 풀을 늘려 lock 오류를 다시 낸다. |
| `backend/store.go` WAL·synchronous 주석 | 8 | 지우면 EFS(네트워크 파일시스템)에서 WAL의 `-shm` 공유 매핑을 보장할 수 없어 롤백 저널을 유지하고 `synchronous=FULL`을 고정하는 이유를 몰라, WAL로 바꾸거나 NORMAL로 완화해 데이터 손실을 허용한다. |
| `backend/store.go` `PutSession` doc | 3 | 지우면 `PutSession`이 현재 시각을 찍는 운영 진입점이고 테스트·시드는 `PutSessionAt`으로 결정적 `created_at`을 넣는다는 분기를 몰라, 테스트가 비결정적이 된다. |
| `backend/store.go` `PutSessionAt` doc | 5 | 지우면 첫 매핑이 이긴다(세션이 원래 prefix와 시각을 유지해 본체와 이후 subagent 업로드가 한 디렉터리를 공유)라는 계약을 몰라, 매핑을 덮어써 subagent 업로드가 갈라진다. |
| `backend/store.go` `DeleteSession` doc | 3 | 지우면 매핑이 없는 세션 삭제는 에러가 아니라 no-op이라는 사실을 몰라, 존재 확인을 먼저 하는 방어 코드를 중복해 넣는다. |
| `backend/store.go` `SessionRecord` doc | 3 | 지우면 이 타입이 저장소의 최소 형태이고 API 응답 타입은 상위 계층이 투영한다는 사실을 몰라, 저장소 레코드를 곧바로 API 응답으로 쓴다. |
| `backend/store.go` `ListSessions` doc | 6 | 지우면 RFC3339 UTC 문자열의 사전순이 시간순과 같아서 SQL `ORDER BY`가 성립한다는 사실과 동일 시각 tie-break 규칙을 몰라, 정렬 버그를 낸다. |
| `frontend/src/components/SessionList.tsx` 세션 열기 경로 doc | 2 | 지우면 세션 열기가 manifest에서 직접 S3 다운로드로 이어지는 경로를 재사용해 본문이 백엔드를 지나지 않는다는 사실을 몰라, 백엔드를 경유하도록 바꾼다. |
| `frontend/src/components/SessionList.tsx` `formatCreatedAt` doc | 3 | 지우면 UTC 고정 포맷(`toLocaleString` 대신)이 타임존에 의존하지 않고 테스트에서 결정적이 되도록 한 이유를 몰라, 로케일 포맷으로 바꾸어 스냅샷이 흔들린다. |
| `frontend/src/components/SessionList.tsx` `errorMessage` doc | 2 | 지우면 백엔드 오류 본문(`{error}`)을 읽고 상태 텍스트로 폴백한다는 계약을 몰라, 오류 메시지 형태가 달라진다. |
| `frontend/src/components/SessionList.tsx` catch 폴백 설명 | 1 | 지우면 `catch {}` 가 빈 블록으로 남아 ESLint `no-empty` 가 실패하고, 본문이 JSON 이 아닐 때 조용히 폴백으로 넘어가는 경로라는 사실을 몰라, 오류를 잡으려고 catch 안에 임의 처리를 넣는다. |
| `frontend/src/components/SessionList.tsx` `SessionList` doc | 4 | 지우면 목록 API(`GET /api/transcripts`)가 이미 최신순으로 준다는 사실을 몰라, 클라이언트에 정렬을 또 넣는다. |
| `frontend/src/components/SessionList.tsx` React 배칭 doc | 2 | 지우면 데이터와 로딩 플래그가 한 번에 settle해 목록이 빈 화면으로 깜빡이지 않는다는 이유를 몰라, 로딩 표시를 따로 토글해 깜빡임을 만든다. |
| `frontend/src/components/SessionList.tsx` 필터 doc | 2 | 지우면 검색이 클라이언트 부분 일치(대소문자 무시)이고 운영 규모가 작아 이미 받은 목록을 브라우저에서 거른다는 전제를 몰라, 서버 검색 API를 새로 만든다. |
| `frontend/src/components/SessionList.tsx` 삭제 1건 doc | 1 | 지우면 삭제를 한 번에 하나만 허용하는 이유(확인·행 제거 흐름의 모호함 방지)를 몰라, 병렬 삭제를 넣는다. |
| `frontend/src/components/SessionList.tsx` 삭제 결과 doc | 2 | 지우면 실패 시 행을 남기는 이유(백엔드 삭제가 객체에서 매핑 순서라 재시도가 안전함)를 몰라, 실패를 성공으로 처리해 목록과 서버가 어긋난다. |
| `frontend/src/components/TranscriptViewer.tsx` subagent 토글 doc | 2 | 지우면 subagent 트랜스크립트가 본체와 함께 파싱되어 도착하기 때문에 펼침이 순수 UI 토글(추가 fetch 없음)이라는 사실을 몰라, 펼칠 때마다 네트워크를 추가한다. |
| `frontend/src/vite-env.d.ts` `VITE_API_URL` doc | 3 | 지우면 값을 비워 두면 같은 origin(프로덕션) 또는 Vite dev proxy를 쓴다는 기본 동작을 몰라, API 오리진을 잘못 설정한다. 같은 파일의 `/// <reference types="vite/client" />`는 도구 공통 지시자라 시험 면제다. |
