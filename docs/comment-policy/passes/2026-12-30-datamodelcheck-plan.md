# 2026-12-30 · datamodelcheck 플랜 판정(plan.go) 주석 필요성 판정

범위(줄머리 주석 L 29줄 → 3줄): `backend/cmd/datamodelcheck/plan.go` 1개 파일 1행. 이 파일은 대문자 top-level 식별자가 하나도 없는 `package main` 소스라 정책의 doc 주석 수준(Go: 대문자 top-level 식별자의 식별자 이름으로 시작하는 1줄 doc 주석) 요구에 해당하는 주석이 없다 — 파일의 29줄 전부 필요성 시험을 받았다. 29줄 가운데 기계가 읽는 주석(도구 공통 지시자 `//go:build`·`nolint` 등과 이 레포 고유 `mock-exception:`)은 0줄이라 시험 면제 대상도 없다.

이번 슬라이스가 29줄에 머문 이유는 정의 「판정 슬라이스」의 덩어리 규칙 때문이다 — 원장 판정 칸이 `—`인 27행 744줄 가운데 열린 형제 task 4건이 맡은 26행 715줄(`rct_20261105-0002` PR #115 13행 358줄 · `rct_20261217-0001` PR #117 10행 305줄 · `rct_20261224-0001` PR #118 2행 27줄 · `rct_20261227-0001` PR #120 1행 25줄)을 제외하면 이 1행 29줄만 남고, 400줄 예산 안쪽이다.

다른 모델의 PR `dlddu/claude-transcript-viewer-v2#116`(`tbm_claude-transcript-viewer-v2-data-model`)이 이 파일을 신설했다 — 그 PR 은 이미 main 에 머지되었고(`main` 2da204e), 이 파일을 건드리는 열린 PR 은 없다. `#116` 의 원장 변경은 이 행 추가(29줄·`60184cf64552`)였고 그 행은 이번에 `완료`로 바뀐다.

수동 승인 케이스 경로(MA1 `docs/transcript-viewer-*.md` · MA2 `scripts/review-policy/`·`.github/workflows/review-policy.yml`·`docs/review-policy.md` · MA3 `backend/{store,s3,seed}.go`·`backend/migrations/`)에는 닿지 않는다 — `python3 scripts/review-policy/judge.py --policy docs/review-policy.md` 실측 결과 「수동 승인 케이스 미접촉 (3 경로)」 exit=0 이라 이 PR 은 사람 승인 대상이 아니다.

## 제거 목록

| 불필요 유형 | 대상 |
|---|---|
| 코드 재진술 | 다음 함수의 이름과 첫 줄 동작을 그대로 되풀이하는 1줄 doc 주석 16줄(`openEmptyDB`·`schemaIndexes`·`indexColumns`·`explainQueryPlan`·`bindArgs`·`placeholderCount`·`classifyAccess`·`indexLabel`·`shapeOp`·`expectedSupport`(+ `kind` vocab 1줄)·`parseCriteria`·`judgePlans`·`accessSignature`·`expectedCell`·`expectedRow`) — 이 파일에는 대문자 top-level 식별자가 없어 doc 주석 수준 면제 대상이 아니고, 각 주석은 바로 아래 함수가 이미 말하는 내용이다 |
| 코드 재진술 | 다음 타입의 이름이 이미 말하는 1줄 doc 주석 4줄(`planAccess`·`patternPlan`·`criterionRow`·`schemaIndex`) |
| 저장소 문서 재진술 | 머리 블록의 「실재: 마이그레이션을 전부 적용한 빈 DB 의 쿼리 플랜(EXPLAIN QUERY PLAN, ANALYZE 없음)」 1줄 — `docs/data-model/README.md` 「체커」 절이 「빈 DB에 `backend/migrations`를 `migrations.Apply`(`Store.migrate`가 부르는 같은 적용기)로 전부 적용한 뒤…」와 「불변식 3(… SQLite `EXPLAIN QUERY PLAN`, `ANALYZE` 없음 …)」을 이미 적는다 |
| 저장소 문서 재진술 | 머리 블록의 「지원 = 인덱스 조건이 붙은 접근(SEARCH … USING [COVERING] INDEX · USING INTEGER/PRIMARY KEY)」·「그 밖의 접근(SCAN …, SCAN … USING INDEX, 정렬 전용 TEMP B-TREE 단계)은 풀스캔이다」·「정렬 단계는 판정하지 않고 표시만 한다」 3줄 — 같은 규칙이 `docs/data-model/README.md` 「체커」 절과 `docs/data-model/query-patterns.md` 「패턴」 절에 이미 있다(인덱스 조건이 붙은 접근은 지원 · 그 밖의 접근은 풀스캔 · 정렬 단계는 표시만 하고 판정하지 않는다) |
| 저장소 문서 재진술 | `openEmptyDB` doc 주석의 「체커와 `Store.migrate` 가 같은 적용기를 쓴다」 — `docs/data-model/README.md` 「체커」 절이 「`migrations.Apply`(`Store.migrate`가 부르는 같은 적용기)」로 이미 말한다 |
| 저장소 문서 재진술 | `parseCriteria` doc 주석의 「사람이 소유하는」 — `docs/data-model/fullscan-criteria.md` 첫 줄이 「> 사람이 소유한다.」로 이미 말한다 |
| 장식 | 머리 블록의 빈 `//` 2줄 |

제거 26줄. 옮긴 주석은 없다.

고친 주석 1줄: 머리 블록 첫 줄 `// plan.go — 불변식 3(패턴 ↔ 인덱스 지원)의 엔진 판정.` 은 파일 이름 재진술만 걷어내고 정의 위치를 넣어 `// 불변식 3(패턴 ↔ 인덱스 지원)의 엔진 판정 — 정의는 docs/data-model/README.md.` 로 고쳤다(정의 「판정 규칙」 “**틀린 주석**은 사유가 있으면 고치고, 없으면 지운다”).

## 유지 목록

| 대상 | 줄 | 필요 사유 |
|---|---|---|
| `plan.go` 머리 — 이 파일이 판정하는 불변식과 그 정의 위치 | 1 | 지우면 이 파일이 어느 조항의 판정기 구현인지 알 수 없어, 패턴 ↔ 인덱스 지원을 대조해야 하는 이유와 그 정의를 찾으려면 데이터 모델 문서를 통째로 뒤져야 한다. |
| `plan.go` 머리 — 입력 문서 두 개(`docs/data-model/query-patterns.md` 의 지원 칸 · 미사용 인덱스 표 / `docs/data-model/fullscan-criteria.md` 의 풀스캔 허용 기준) | 2 | 지우면 이 파일이 대조하는 문서가 저장소 어디의 어느 표인지 알 수 없다(`main.go` 가 넘기는 상대 경로에는 `docs/data-model/` 가 드러나지 않는다) — 다른 표를 넣으려는 사람은 데이터 모델 문서를 통째로 뒤져야 한다. |

유지 3줄.
