# 2026-12-25 · GitHub Actions 워크플로(CI) 주석 필요성 판정

범위(줄머리 주석 L 27줄 → 27줄, 줄 끝 E 0줄): `.github/workflows/docker-publish.yml`(2줄)·`.github/workflows/test.yml`(25줄).

이번 판정 범위의 주석 27줄은 **전부 유지**했고 제거한 주석은 없다 — 워크플로 파일 두 개는 한 줄도 고치지 않았다(원장 행 2개만 `완료` 로 바꾸고 유지 사유를 이 파일에 남긴다). 판정은 정의 「필요성 시험」("이 주석을 지우면, 이 코드를 고치러 온 사람이 틀린 판단을 하거나 그 판단에 필요한 사실을 확인하는 데 상당한 비용을 치르는가?")을 27줄 각각에 건 것이고, 유지 사유는 아래 유지 목록에 묶음마다 한 문장씩 적었다(정의 「유지는 기록으로 끝난다」).

이 슬라이스가 27줄에 머문 이유는 정의 「판정 슬라이스」가 정한 덩어리 규칙 때문이다 — 원장 판정 칸이 `—` 인 25행 706줄 가운데 열린 형제 task가 맡는 21행 604줄(`rct_20261105-0002` PR #115 11행 299줄·`rct_20261217-0001` PR #117 10행 305줄)을 제외한 4행 102줄이 남았고, 그중 `backend/cmd/datamodelcheck/catalog.go` 1행 25줄과 `e2e/tests/transcript-delete-api.spec.ts` 1행 50줄은 열린 PR(#116 data-model·#113 scenario-e2e)이 파일을 실제로 건드려 그 덩어리를 뺐다(정의 「좁히는 사유가 아닌 것」 "파일이 실제로 겹치는 열린 PR이 있을 때만 그 덩어리를 뺀다"). 남은 이 27줄은 예산 400줄 안쪽이다.

수동 승인 케이스 경로(MA2: `scripts/review-policy/`·`.github/workflows/review-policy.yml`, MA3: `backend/{store,s3,seed}.go`·`backend/migrations/`)에는 닿지 않는다 — `python3 scripts/review-policy/judge.py --policy docs/review-policy.md` 실측 결과 「수동 승인 케이스 미접촉 (2 경로)」 exit=0 이라 이 PR 은 사람 승인 대상이 아니다.

## 제거 목록

없음 — 이번 판정 범위의 줄머리 주석 27줄은 전부 유지다(제거 0줄). 옮긴 주석도 없다.

## 유지 목록

| 대상 | 줄 | 필요 사유 |
|---|---|---|
| `docker-publish.yml` 단일 이미지 구성 (41–42줄) | 2 | 프런트엔드는 정적 파일로 빌드돼 Go 백엔드가 함께 서빙하므로 이미지 하나면 충분하고 매트릭스가 필요 없다 — 매트릭스를 넣으려던 사람은 여기서 확인해야 한다. |
| `test.yml` MinIO 버킷이 비어 있어도 되는 이유 (80줄) | 1 | 통합 테스트가 픽스처를 런타임에 직접 올리므로 버킷이 비어 있어도 통과한다 — 빈 버킷을 실패로 보고 픽스처를 미리 심는 사람은 여기서 확인해야 한다. |
| `test.yml` 삭제 거부 storage user (152–154줄) | 3 | 읽기·쓰기는 허용하되 `s3:DeleteObject` 만 거부된 자격증명을 LC-AC5 재시도 안전 삭제 스펙이 두 번째 백엔드로 쓴다 — 중복 자격증명으로 보고 지우면 그 검증이 사라진다. |
| `test.yml` `VITE_API_URL` 부재 (173–174줄) | 2 | `VITE_API_URL` 이 없으면 번들이 API 를 같은 오리진으로 호출하고 Go 서버가 API 와 정적 파일을 함께 서빙한다 — 변수를 넣으면 번들이 다른 API 주소로 호출해 브라우저 요청이 깨진다. |
| `test.yml` seed 의 Hive 키·세션→prefix 매핑 (182–183줄) | 2 | seed 가 Hive 파티션 키와 세션→prefix 매핑을 서버가 읽는 같은 SQLite DB 에 함께 기록한다 — 매핑만 다른 DB 로 옮기면 세션 조회가 깨지는지 여기서 확인해야 한다. |
| `test.yml` 호스트 MinIO 직접 확인 (210줄) | 1 | 버킷 내용을 직접 확인하는 스펙은 러너 안쪽이 아니라 호스트 MinIO 를 봐야 하므로 이 잡의 endpoint 와 다르다 — 두 endpoint 를 같게 만들면 그 스펙이 실패한다. |
| `test.yml` 삭제 거부 자격증명 연결 (215줄) | 1 | `DELETE_DENIED_*` 는 위에서 만든 `s3:DeleteObject` 거부 자격증명이라 LC-AC5 실패 삭제 스펙에 쓰인다 — 쓰이지 않는 잔여 환경변수로 보고 지우면 그 스펙이 통과를 못 한다. |
| `test.yml` 추가 백엔드용 빌드 산출물 (218줄) | 1 | `SERVER_BIN`·`STATIC_DIR` 은 SL-AC6 빈 상태·LC-AC5 실패 삭제가 띄우는 추가 백엔드 인스턴스가 읽는 산출물 경로다 — 불필요한 환경변수로 보고 지우면 그 스펙들이 서버를 못 찾는다. |
| `test.yml` kind 잡의 서버·프런트엔드 빌드 (336–337줄) | 2 | SL-AC6 빈 상태 스펙이 러너 안에서 빈 DB 백엔드를 직접 띄우므로 이 잡도 서버 바이너리와 빌드된 프런트엔드를 함께 준비해야 한다 — 중복으로 보고 빌드 단계를 지우면 그 스펙이 서버를 못 찾는다. |
| `test.yml` Secret 은 자격증명만 (383–384줄) | 2 | Secret 은 자격증명만 담고 설정은 위 ConfigMap 에서 오며 Deployment 가 `envFrom` 으로 둘 다 읽는다 — 설정을 Secret 에 더 넣으려다 겹치는 값을 만드는 사람은 여기서 확인해야 한다. |
| `test.yml` `AWS_PUBLIC_ENDPOINT_URL` (399–400줄) | 2 | presigned URL 은 Host 헤더에 서명되므로 브라우저가 닿는 포트포트 LocalStack 주소로 서명해야 한다 — 다른 주소로 바꾸면 서명이 깨져 presigned 조회가 실패한다. |
| `test.yml` pod 안 seed 와 재시작 (412–416줄) | 5 | 앱의 `seed` 서브커맨드가 클러스터 안 LocalStack 키와 PVC 의 SQLite DB 에 세션→prefix 매핑을 함께 쓰므로 서빙 pod 가 새 DB 를 읽게 하려면 재시작이 필요하다 — 재시작을 빼면 pod 가 옛 DB 를 읽어 세션이 보이지 않는다. |
| `test.yml` `API_URL` = `BASE_URL` (450줄) | 1 | 단일 워크로드가 API 와 프런트엔드를 같은 오리진에서 함께 서빙하므로 `API_URL` 이 `BASE_URL` 과 같다 — 별도 API 주소로 고치면 브라우저 요청이 다른 포트로 나간다. |
| `test.yml` LocalStack 직접 확인 (452–453줄) | 2 | 버킷을 직접 확인하는 스펙은 위 포트포트 경유 LocalStack 를 쓰고 그쪽은 어떤 자격증명도 받아 준다 — 자격증명을 비우거나 endpoint 를 바꾸면 그 스펙이 실패한다. |
