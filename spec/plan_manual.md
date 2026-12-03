# 직접 일정 짜기

## 목표
사용자가 경주 장소를 골라 날짜(Day)별로 담고 순서·시간·메모를 직접 정해 일정을 저장한다. 나중에 AI 일정(`/api/plan`, `Plan.jsx`)이 만든 결과를 같은 모양으로 저장·수정할 수 있게 하는 것이 전제다(이번 범위 밖). 로그인이 없으므로 일정은 모두 공개 목록 하나에 쌓인다.

## 1. 백엔드

- 파일: `routers/plans.py`를 새로 만들고 `main.py`에서 `include_router`로 등록한다. AI용 `routers/plan.py`(주소 `/api/plan`)와 헷갈리지 않게 주소도 복수형 `/api/plans`로 둔다
- `models.py`에 테이블 둘을 추가한다. `places` 컬럼 규칙(TourAPI 그대로)은 `places`에만 해당하고, 새 테이블은 아래 컬럼만 쓴다
  - `Plan`(`plans`): `id`(정수 PK) · `title`(문자열 200) · `created_at`(생성 시각, 서버가 채움)
  - `PlanStop`(`plan_stops`): `id`(정수 PK) · `plan_id`(`plans.id` FK, 일정 삭제 시 같이 삭제) · `day`(정수, 1부터) · `position`(정수, 같은 day 안의 순서, 0부터) · `time`(문자열 10, 예 `"09:00"`, 비어도 됨 `""`) · `contentid`(`places.contentid` FK) · `memo`(Text, 비어도 됨 `""`)
  - AI 일정의 `reason`은 나중에 `memo`로 넣는다. AI 응답 모양 `{title, days:[{day, stops:[{time, title, reason, contentid}]}]}`과 1:1로 바꿀 수 있어야 한다
- 마이그레이션: `alembic/versions/0002_create_plans.py` (0001 다음). `uv run alembic upgrade head`는 내가 돌린다
- 주소 · 응답

| 메서드 · 주소 | 하는 일 | 응답 |
|---|---|---|
| `POST /api/plans` | 일정 만들기 | 201, 일정 상세 |
| `GET /api/plans` | 일정 목록 | 배열 `{id, title, created_at, stop_count}`, `created_at` 내림차순 |
| `GET /api/plans/{id}` | 일정 상세 | 일정 상세 |
| `PUT /api/plans/{id}` | 일정 통째로 저장(제목 · 장소 목록 교체) | 일정 상세 |
| `DELETE /api/plans/{id}` | 일정 삭제 | 204 |

- 요청 본문(`POST` · `PUT` 공통, `PlanSaveIn`): `{title, days:[{day, stops:[{time, contentid, memo}]}]}` — AI 응답 `PlanOut`과 같은 모양이다. `position`은 서버가 `stops` 배열 순서대로 0부터 매긴다(클라이언트가 보내지 않는다)
- 응답(일정 상세, `PlanDetailOut`): `{id, title, created_at, days:[{day, stops:[{id, time, contentid, title, addr1, contenttypeid, firstimage, cpyrhtDivCd, memo}]}]}`
  - 장소 정보(`title` · `addr1` · `contenttypeid` · `firstimage` · `cpyrhtDivCd`)는 `places`에서 조인해 채운다. 값은 TourAPI 그대로(문자열)
  - `days`는 `day` 오름차순, `stops`는 `position` 오름차순. 장소가 하나도 없는 일정은 `days: []`
- 검증과 오류(`detail`은 한국어)
  - `title`이 비어 있거나 공백뿐이면 422 → `"일정 제목을 입력해 주세요."`
  - 없는 `contentid`가 들어 있으면 400 → `"없는 장소가 포함되어 있습니다."`
  - 없는 일정 `id`는 404 → `"일정을 찾을 수 없습니다."`
  - `day`는 1 이상. 같은 `day`가 두 번 오면 하나로 합치지 않고 400 → `"같은 날이 중복되었습니다."`
  - 같은 장소를 다른 날(또는 같은 날)에 두 번 넣는 것은 허용한다
- `PUT`은 기존 `plan_stops`를 모두 지우고 새로 넣는 방식이다(순서 바꾸기·삭제·추가가 모두 이 하나로 처리됨). 트랜잭션 하나로 처리해 중간에 실패하면 원래 일정이 그대로 남아야 한다
- `deps.py`의 `SessionDep`을 쓴다. 스키마는 `schemas.py`에 `PlanSaveIn` · `PlanDetailOut` · `PlanListOut`을 추가한다(기존 AI용 `PlanIn` · `PlanOut`은 건드리지 않는다)
- 테스트(`tests/test_plans.py`, 실제 시드 DB 기준, 새로 만든 일정은 테스트가 끝날 때 지운다)
  - 만들기 201 · 응답에 장소 제목이 채워져 있는지
  - 목록에 방금 만든 일정이 보이는지 · `stop_count`가 맞는지
  - 상세 순서가 보낸 순서와 같은지
  - `PUT`으로 순서를 바꾸고 하나 지우면 그대로 반영되는지
  - 제목이 비면 422 · 없는 `contentid`는 400 · 없는 `id`는 404 · 같은 `day` 중복은 400 (모두 한국어 `detail`)
  - 삭제 204 후 상세가 404 · `plan_stops`도 같이 지워졌는지
  - 테스트가 끝난 뒤 `plans` · `plan_stops`에 새로 만든 데이터가 남지 않는지

## 2. 프론트

- 파일: `src/routes/PlanList.jsx` · `src/routes/PlanEdit.jsx`를 만들고 `App.jsx`에 연결한다. 기존 `PlaceList.jsx`와 이름이 겹치지 않는지 확인한다
  - `/:slug/plans` — 내 일정 목록
  - `/:slug/plans/new` — 새 일정 편집(저장 전에는 서버에 아무것도 만들지 않는다)
  - `/:slug/plans/:id` — 저장된 일정 편집
  - 기존 `/:slug/plan`(AI 일정)과 다르다. `NavBar`에는 "내 일정" 링크(`/gyeongju/plans`)를 추가한다. `slug`가 `regions.js`에 없으면 홈으로 돌려보낸다
- 서버 요청은 `api()`로만 한다. `POST`/`PUT`은 `body`를 JSON으로 보낸다(`api.js`가 이를 지원하는지 먼저 본다)
- 모든 화면에 로딩 중 · 실패(`detail` 메시지) 상태를 보인다. 글은 모두 한국어

### 일정 목록 (`/:slug/plans`)
- 일정 카드: 제목 · 장소 수 · 만든 날짜. 누르면 편집 화면으로
- 삭제 버튼. 누르면 `confirm`으로 한 번 확인한 뒤 삭제하고 목록을 다시 불러온다
- "새 일정 만들기" 버튼 → `/:slug/plans/new`
- 없으면 "아직 만든 일정이 없습니다."

### 일정 편집 (`/:slug/plans/new` · `/:slug/plans/:id`)
- 위: 제목 입력창 · 저장 버튼 · "← 내 일정" 링크
- 본문: Day 카드가 세로로 쌓인다(`Day 1`, `Day 2` …). 카드 안에 장소 항목이 순서대로 있다
  - 항목: 카테고리 이모지 · 장소 이름 · 주소 / 시간 입력(`<input type="time">`) / 메모 입력 / `↑` `↓` `삭제` 버튼
  - 순서 바꾸기는 `↑` `↓` 버튼이다. 맨 위 항목의 `↑`, 맨 아래 항목의 `↓`는 비활성. 드래그는 새 패키지가 필요하므로 쓰지 않는다
  - 시간은 비워 둘 수 있다. 시간을 넣어도 자동으로 정렬하지 않는다(순서는 사용자가 정한 대로)
- "Day 추가" 버튼. 마지막 Day 번호 + 1로 추가한다. Day 삭제 버튼은 안에 장소가 있으면 `confirm`을 거친다. Day를 지우면 번호를 1부터 다시 매긴다
- 장소 추가: 각 Day 카드의 "장소 추가" 버튼 → 오른쪽(좁은 화면에서는 아래)에 장소 고르는 패널이 열린다
  - 패널: 카테고리 필터 · 이름 검색 · 결과 리스트. 서버는 `GET /api/places` 한 번만 부르고 프론트에서 거른다(`PlaceList`의 방식 재사용)
  - 항목의 "추가"를 누르면 그 Day의 맨 뒤에 들어간다. 이미 들어 있어도 또 추가할 수 있다
  - 사진이 보이는 곳에는 출처 "한국관광공사"를 `cpyrhtDivCd`에 맞게 함께 보인다. 사진이 비면 이모지로 대신하고 깨진 이미지가 보이면 안 된다
- 저장
  - 새 일정: `POST` 성공하면 `/:slug/plans/{id}`로 이동하고 "저장했습니다."를 보인다
  - 기존 일정: `PUT` 성공하면 그 자리에서 "저장했습니다."를 보인다
  - 제목이 비면 서버에 보내기 전에 "일정 제목을 입력해 주세요."를 보인다
  - 저장하지 않고 나가면 변경이 사라진다는 경고는 이번 범위 밖
- 장소 상세로 가는 링크: 장소 이름을 누르면 `/{slug}/places/{contentid}`로 이동한다(새 탭)

### 장소 상세에서 담기 (선택, 다음 단계)
- 이번 범위에는 넣지 않는다. 편집 화면의 장소 패널만으로 일정을 짤 수 있어야 한다

## 3. 열린 질문 (구현 전에 정한다)
1. 장소가 없는 Day를 저장할 수 있는가: 서버는 `stops`가 빈 Day를 저장하지 않으므로(`days`에서 빠진다) 다시 열면 그 Day가 사라진다. 이대로 둘지, `plan_days` 테이블을 따로 둘지(복잡해짐)? 제안은 **이대로 둔다**
2. 일정 안 장소의 지도 보기(Day별 경로를 `PlaceMap`에 표시)는 이번 범위 밖으로 둔다. 필요하면 다음 단계에서 정한다
3. 일정에 날짜(2026-12-24 같은 실제 날짜)를 붙일지: 제안은 **붙이지 않는다**(`Day 1, 2…`만). 나중에 필요하면 `plans`에 `start_date`만 추가한다

## 4. 나중에 AI 일정과 연결할 때
- `/api/plan`의 `PlanOut`을 `PlanSaveIn`으로 바꿔 `POST /api/plans`로 저장한다: `reason → memo`, `title`은 장소 제목이라 버린다(서버가 `contentid`로 다시 채움). 서버 변경 없이 프론트에서 변환만 하면 되도록 이번 모양을 맞춰 두었다
- `Plan.jsx`에 "이 일정 저장하고 수정하기" 버튼을 두고, 저장 뒤 `/:slug/plans/{id}`로 보낸다

## 5. 확인하는 법
- 서버: `backend/`에서 `uv run alembic upgrade head`(내가 실행) → `uv run pytest -q tests/test_plans.py`, 이어서 전체 `uv run pytest -q`
- 프론트(테스트 없음): 서버(`uv run fastapi dev`)와 프론트(`npm run dev`)를 띄우고 `http://localhost:5173/gyeongju/plans`에서 확인한다
  - 처음에 "아직 만든 일정이 없습니다."가 보이는지
  - 새 일정에서 Day 추가 · 장소 추가가 되고 제목 없이 저장하면 메시지가 뜨는지
  - 저장하면 주소가 `/gyeongju/plans/{id}`로 바뀌고 새로고침해도 그대로인지
  - `↑` `↓`로 순서를 바꾼 뒤 저장 · 새로고침해도 순서가 유지되는지
  - 시간 · 메모가 저장되는지
  - 같은 장소를 두 번 담을 수 있는지
  - 항목 · Day를 지우고 저장하면 반영되는지
  - 목록에서 삭제하면 사라지는지
  - 사진 있는 장소에 출처 "한국관광공사"가 붙고 사진 없는 장소에서 깨진 이미지가 없는지
  - 서버를 끄면 오류 메시지가 보이는지
