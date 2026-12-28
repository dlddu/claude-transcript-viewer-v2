# 2026-12-28 · datamodelcheck 카탈로그 파서(catalog.go) 주석 필요성 판정

범위(줄머리 주석 L 25줄 → 4줄): `backend/cmd/datamodelcheck/catalog.go` 1개 파일 1행. 이 파일은 대문자 top-level 식별자가 하나도 없는 `package main` 소스라 정책의 doc 주석 수준(Go: 대문자 top-level 식별자의 식별자 이름으로 시작하는 1줄 doc 주석) 요구에 해당하는 주석이 없다 — 파일의 25줄 전부 필요성 시험을 받았다.

이번 슬라이스가 25줄에 머문 이유는 정의 「판정 슬라이스」의 덩어리 규칙 때문이다 — 원장 판정 칸이 `—` 인 26행 715줄 가운데 열린 형제 task 3건이 맡은 25행 690줄(`rct_20261105-0002` PR #115 13행 358줄 · `rct_20261217-0001` PR #117 10행 305줄 · `rct_20261224-0001` PR #118 2행 27줄)을 제외하면 이 1행 25줄만 남고, 400줄 예산 안쪽이다.

다른 모델의 열린 PR `dlddu/claude-transcript-viewer-v2#116`(`tbm_claude-transcript-viewer-v2-data-model`)이 `backend/cmd/datamodelcheck/catalog.go` 를 변경 파일 목록에 갖지만 그 diff는 **주석 줄을 하나도 추가하지 않고** 원장에서도 이 행을 건드리지 않는다(그 PR 의 원장 변경은 새 파일 `backend/cmd/datamodelcheck/plan.go` 행 추가다) — 주석 판정과 같은 주석·같은 원장 행을 두고 경쟁하지 않으므로 이 덩어리를 뺄 이유가 되지 않는다. 게다가 `git merge-tree` 실측으로 이 브랜치와 #116 head 는 충돌 없이 합쳐진다.

수동 승인 케이스 경로(MA1 `docs/transcript-viewer-*.md` · MA2 `scripts/review-policy/`·`.github/workflows/review-policy.yml`·`docs/review-policy.md` · MA3 `backend/{store,s3,seed}.go`·`backend/migrations/`)에는 닿지 않는다 — `python3 scripts/review-policy/judge.py --policy docs/review-policy.md` 실측 결과 「수동 승인 케이스 미접촉 (3 경로)」 exit=0 이라 이 PR 은 사람 승인 대상이 아니다.

## 제거 목록

| 불필요 유형 | 대상 |
|---|---|
| 코드 재진술 | 다음 함수의 이름과 첫 줄 동작을 그대로 되풀이하는 1줄 doc 주석 10줄(`sectionBody`·`splitTableRow`·`tableRows`·`canonShape`·`execGit`·`collectSites`·`parseShape`·`ok is false …`·`eqCell / rangeCell / orderCell`·`judgeCatalog`) — 이 파일에는 대문자 top-level 식별자가 없어 doc 주석 수준 면제 대상이 아니고, 각 주석은 바로 아래 함수가 이미 말하는 내용이다 |
| 코드 재진술 | `extractCallSQL` doc 주석 3줄 — 함수가 무엇을 찾는지는 함수 본문이 말한다 |
| 코드 재진술(방향 표지) | `// 코드 → 카탈로그`·`// 카탈로그 → 코드`·`// 수동 형태 ↔ 코드의 추출 불가 지점 (양방향)` 3줄 — 각 반복문의 방향은 반복문 안의 코드가 말한다 |
| 장식·구분선 | `// ------ 문서 파싱`·`// ------ 코드 지점`·`// ------ 형태 계산`·`// ------ 불변식 2 판정` 4줄 |
| 장식 | 머리 블록의 빈 `//` 1줄 |

제거 21줄. 옮긴 주석은 없다.

고친 주석 1줄: 머리 블록 첫 줄 `// catalog.go — 불변식 2(카탈로그 ↔ 코드 쿼리 지점)의 양쪽 파싱.` 은 파일 이름 재진술만 걷어내고 정의 위치를 넣어 `// 불변식 2(카탈로그 ↔ 코드 쿼리 지점)의 양쪽 파싱 — 정의는 docs/data-model/README.md.` 로 고쳤다(정의 「틀린 주석은 사유가 있으면 고치고」).

## 유지 목록

| 대상 | 줄 | 필요 사유 |
|---|---|---|
| `catalog.go` 머리 — 이 파일이 판정하는 불변식과 그 정의 위치 | 1 | 지우면 이 파일이 어느 조항의 판정기 구현인지 알 수 없어, 카탈로그와 코드 지점을 양방향으로 대조해야 하는 이유와 그 정의를 찾으려면 데이터 모델 문서를 통째로 뒤져야 한다. |
| `catalog.go` 머리 — 입력 문서 `docs/data-model/query-patterns.md` | 1 | 지우면 코드가 읽는 문서가 저장소 어디의 어느 표인지 알 수 없다(`main.go` 가 넘기는 상대 경로에는 `docs/data-model/` 가 드러나지 않는다) — 다른 표를 넣으려는 사람은 데이터 모델 문서를 뒤져야 한다. |
| `catalog.go` 머리 — `scope − exclude` 와 추출 불가 사유 | 1 | 지우면 `scope`·`exclude` 가 `docs/data-model/README.md` 의 `data-model-scope` 블록에서 오는 규약이고 「추출 불가 사유」 가 문서 표의 열 이름이라는 사실을 몰라, 체커가 무엇을 「형태」 로 판정하고 왜 실패 지점을 사유로 남기는지 알 수 없다. |
| `catalog.go` `funcContexts` — 키 형식 `Type::Method`·`Func` | 1 | 지우면 이 함수가 만드는 키(`파일::타입::메서드`)가 `query-patterns.md` 표의 「호출 지점」 셀 값과 같아야 한다는 사실이 코드 밖에 없어, 구분자를 바꾸면 게이트가 모든 지점을 미등재로 오판한다. |

유지 4줄.
