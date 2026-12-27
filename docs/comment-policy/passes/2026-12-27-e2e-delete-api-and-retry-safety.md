# 2026-12-27 · e2e 삭제 API·재시도 안전성 spec 주석 판정

범위(줄머리 주석 59줄 → 21줄): `e2e/tests/transcript-delete-api.spec.ts`(38줄 → 13줄)·`e2e/tests/transcript-delete-retry-safety.spec.ts`(21줄 → 8줄).

덩어리 선택은 정의 「판정 슬라이스」를 따른다 — `e2e/tests/` 덩어리는 11개 파일 13행 358줄(L 355 + E 3)로 400줄 예산 안이다. 직전 시도(PR #115)가 이 덩어리 가운데 9개 파일 11행 299줄을 이미 준비했고, 이 2개 파일 2행 59줄이 그 덩어리의 남은 몫이다. 직전 시도가 이 둘을 뺀 사유는 「열린 PR #113 이 `e2e/tests/transcript-delete-api.spec.ts` 를 갖고 있다」였는데 **#113 은 2026-12-24 에 main 에 머지됐다**(e56f680 — 1-B 전용 스펙 분할). 좁히는 사유가 사라졌으므로 정의 「좁히는 사유가 아닌 것」의 "파일이 실제로 겹치는 열린 PR이 있을 때만 그 덩어리를 뺀다" 에 따라 이번 시도가 그 덩어리 전체를 가져간다 — 현재 열린 PR(#115·#116·#117·#118·#98) 중 이 두 파일을 건드리는 것은 없다.

수동 승인 케이스 경로(MA1~MA3)에 당지 않는다 — `e2e/tests/**` 는 어느 케이스에도 없다. 기계가 읽는 주석(`mock-exception:`)은 이 두 파일에 0건이다.

고친 주석(정의 「판정 규칙」의 "사유가 있으면 고치고, 없으면 지운다"): `transcript-delete-api.spec.ts` 머리 블록은 AC 태그·시나리오 귀속·분할 경위·빈 줄을 지우고 「404 해석」과 「임시 세션 규칙」 두 문단만 남겼고(4줄 → 2줄 + 3줄), 목록 응답 주석은 앞 문장의 "..." 연결을 끊기 위해 다시 감았다(2줄). `transcript-delete-retry-safety.spec.ts` 머리 블록은 AC 태그·시나리오 귀속·빈 줄을 지우고 「실제 스토리지 실패 재현 근거」 문단만 남겼으며(7줄), 삭제 순서 계약 주석은 "Assert - " 표지를 떼고 다시 적었다(1줄). 코드 줄은 한 줄도 바뀌지 않았다.

## 제거 목록

| 불필요 유형 | 대상 |
|---|---|
| 코드 재진술 | 두 파일의 `// Arrange`·`// Act`·`// Assert`·`// Sanity` 표지와 그 뒤 단언 풀이(전 파일), `transcript-delete-api.spec.ts`의 "The seeded fixture session is untouched and still served"(시드 픽스처 id 는 `e2e/tests/support/session-list.ts` 의 SEEDED_IDS 가 말한다) |
| 저장소 문서 재진술 | 두 파일 머리 블록의 AC 태그(`(LC-AC5)`)와 제목, `transcript-delete-api.spec.ts`의 "Owns `docs/transcript-viewer-test-lifecycle.md#시나리오 1` — the delete API as a whole …"(5줄), 같은 파일의 "The 404 contract for a session that has no mapping is LC-AC4's job (`transcript-not-found.spec.ts`)"(LC-AC4 귀속은 파일 이름이 말한다), `transcript-delete-retry-safety.spec.ts`의 "Owns `docs/transcript-viewer-test-lifecycle.md#시나리오 1-B` …"(3줄), 두 파일의 "The S3-storage test talks to the bucket directly to prove objects are deleted from storage, not merely hidden by the dropped session mapping."(같은 사실을 아래 단정 옆 주석이 말한다) |
| 작업 흔적 | `transcript-delete-retry-safety.spec.ts` 머리의 "The delete *ordering* (objects → mapping) and retry safety live in `transcript-delete-retry-safety.spec.ts` (시나리오 1-B): one spec file verifies exactly one scenario, so the two are split."(분할 경위 — 파일 이름이 말한다) |
| 소감·추측 | 없음 |
| 장식·구분 | 두 파일 머리 블록의 빈 줄(` *`)과 `Notes:` 표지 |

## 유지 목록

| 대상 | 줄 | 필요 사유 |
|---|---|---|
| `transcript-delete-api.spec.ts` 머리 블록의 404 해석(`/**`·구분 줄 포함) | 4 | 지우면 이 spec 의 404 단정이 「매핑이 없는 세션의 not-found 계약」(LC-AC4)을 시험하는 것으로 오해해 단정을 지우거나 `transcript-not-found.spec.ts` 에 중복하고, 삭제 순서(객체 → 매핑) 계약을 잃는다. |
| `transcript-delete-api.spec.ts` 머리 블록의 임시 세션 규칙 | 3 | 지우면 이 spec 이 `delete-e2e-${Date.now()}` 로 매 시도마다 다른 세션을 만드는 이유를 몰라, 시드 픽스처 `session-abc123` 을 지우도록 바꿔 다른 spec 이 읽는 픽스처가 사라지고 CI 재시도 때 고정 id 가 충돌한다. |
| `transcript-delete-api.spec.ts` 목록 응답 형태 | 2 | 지우면 목록이 `{session_id, created_at}` 요약 객체임을 몰라, 전체 객체를 비교하거나 첫 항목으로 집어 단정이 흔들린다. |
| `transcript-delete-api.spec.ts` Hive 디렉터리 공유 | 1 | 지우면 두 키가 세션의 Hive 디렉터리를 공유한다는 계약을 몰라, 키를 개별 경로로 바꿔 `subKey.startsWith(sessionPrefix)` 단정이 거짓이 된다. |
| `transcript-delete-api.spec.ts` 저장소 수준 삭제 단정 | 3 | 지우면 버킷이 비었다는 단정이 왜 있는지 몰라, 매핑이 사라졌다는 것만 확인하도록 줄여 LC-AC5 의 「S3 객체가 실제로 지워진다」 보장을 놓친다. |
| `transcript-delete-retry-safety.spec.ts` 머리 블록의 실제 스토리지 실패 재현 근거(`/**` 포함) | 7 | 지우면 `DELETE_DENIED_ACCESS_KEY_ID`·`DELETE_DENIED_SECRET_ACCESS_KEY` 를 누가 어디서 준비하는지, 왜 LocalStack 에서는 정책 강제가 불가능해 스킵되는지 몰라, env 변수를 지워 spec 이 조용히 항상 스킵되거나 MinIO 전용 자격증명을 LocalStack 에도 요구해 CI job 이 깨진다. |
| `transcript-delete-retry-safety.spec.ts` 매핑 생존 단정(삭제 순서 계약) | 1 | 지우면 매핑이 살아남았다는 단정이 왜 «객체가 먼저 지워진다»는 순서 계약인지 몰라, 그 단정을 지우거나 순서를 뒤집어 재시도 안전성 보장이 사라진다. |

유지 21줄(줄머리)은 위 유지 목록의 7개 항목이 1:1로 덮는다. 직전 패스(`2026-11-27-e2e-specs-and-support`)의 유지 66줄과 합치면 이 PR 전체의 유지 87줄(줄머리 85 + 줄 끝 2)·유지 목록 35개 항목이 된다.
