# 장소 상세

## 목표
장소 하나의 자세한 정보(사진 · 주소 · 소개 · 위치)를 보여 준다. 목록 · 지도(`spec/placelist.md`)에서 장소를 골라 들어온다.

## 1. 백엔드

- 파일: `routers/places.py`에 추가한다 (새 라우터 파일을 만들지 않는다)
- 주소: `GET /api/places/{contentid}` — 함수 이름은 `place_detail`, `def place_detail(contentid: str, db: SessionDep)`
- 응답: 장소 하나(객체). `schemas.py`에 이미 있는 `PlaceOut`을 쓴다
  - `contentid` · `contenttypeid` · `title` · `addr1` · `firstimage` · `cpyrhtDivCd` · `mapx` · `mapy` · `modifiedtime` · `overview`
  - 컬럼 이름 · 값은 TourAPI 그대로(문자열). `firstimage`와 `overview`는 비어 있을 수 있다(`""`) 그대로 내려 준다. 카테고리 이름 변환은 프론트에서 한다
- 없는 `contentid`는 404, `detail`은 한국어로: `"장소를 찾을 수 없습니다."`
- 목록과 달리 좌표가 `0`인 장소도 상세는 보여 준다(목록에서만 제외했다). 프론트는 좌표가 `0`이면 위치 지도를 그리지 않는다
- 스키마 추가 없음. 서버 파일은 `routers/places.py`와 `tests/test_places.py`만 바뀐다
- 테스트(`tests/test_places.py`, 실제 시드 DB 기준): 목록의 첫 장소로 상세 200 · 필드 10개 모두 있는지(`overview` 포함) · 없는 `contentid`는 404와 한국어 `detail` · 좌표 0인 장소도 200 · 테스트가 새로 만든 데이터 없음

## 2. 프론트

- 파일: `src/routes/PlaceDetail.jsx`를 만들고 `App.jsx`에 `/:slug/places/:contentid`로 연결한다. `/:slug`와 세그먼트 수가 달라 충돌하지 않는다. `slug`가 `regions.js`에 없으면 `Region.jsx`처럼 홈으로 돌려보낸다
- 서버 요청은 `api('/api/places/' + contentid)`로만 한다
- 로딩 중 · 실패(`detail` 메시지 표시)를 보인다. 404도 같은 방식으로 메시지를 보이고 목록으로 돌아가는 링크를 둔다. 글은 모두 한국어
- 목록 · 지도에서 들어오는 길
  - 마커 팝업과 리스트 항목에 "자세히 보기" 링크를 둔다 → `/{slug}/places/{contentid}` (기존 동작인 마커 ↔ 리스트 강조는 그대로)
  - 상세 위쪽에 "← 목록으로" 링크를 둔다 → `/{slug}`

### 화면 구성
- 맨 위: 카테고리 이모지 · 카테고리 이름(`contenttypeid`는 `placelist.md`의 표를 쓴다. 이름 · 이모지 · 색은 한 곳에서 공유하고 새로 만들지 않는다) · 제목
- 사진: `firstimage`가 있을 때만 크게 보인다
  - 비어 있으면(156곳) 사진 자리를 비우거나 카테고리 이모지로 대신한다. 깨진 이미지 아이콘이 보이면 안 된다
  - 사진 아래에 출처 "한국관광공사"를 `cpyrhtDivCd`에 맞게 함께 보인다
- 주소(`addr1`) · 소개(`overview`)
  - `overview`에는 줄바꿈이 있고(164곳), `<식객 허영만의 백반기행>`처럼 꺾쇠가 든 글이 6곳 있다. 데이터를 확인해 보니 HTML 태그가 아니라 프로그램·상호 이름이므로 글자 그대로 보인다. 줄바꿈은 `white-space: pre-line`으로 살리고, `dangerouslySetInnerHTML`은 쓰지 않는다
  - `overview`가 비어 있으면 "소개가 없습니다."를 보인다
- 위치: 경주 안 작은 지도에 이 장소만 표시한다. 좌표가 `0`이면 이 부분은 숨긴다
- 수정일(`modifiedtime`)은 보이지 않는다

## 3. 정한 것
1. 위치 지도: `PlaceMap`을 재사용해 `places={[place]}`로 마커 하나만 보인다. 지도 코드를 새로 만들지 않기 위함이다. 구현해 보고 `PlaceMap`이 목록 전체를 전제로 해서 맞지 않으면 그때 주소만 보이는 방식으로 바꾸고 알린다
2. "자세히 보기"는 마커 팝업과 리스트 항목 둘 다에 둔다. 지도에서 고른 사람도, 리스트에서 고른 사람도 바로 들어올 수 있어야 한다
3. `modifiedtime`은 보이지 않는다. 방문자에게 필요한 정보가 아니고, 화면이 단순해진다 (서버 응답에는 그대로 담긴다)

## 4. 확인하는 법
- 서버: `backend/`에서 `uv run pytest -q tests/test_places.py`, 이어서 전체 `uv run pytest -q`
- 프론트(테스트 없음): 서버(`uv run fastapi dev`)와 프론트(`npm run dev`)를 띄우고 `http://localhost:5173/gyeongju`에서 확인한다
  - 리스트 항목과 마커 팝업의 "자세히 보기"로 상세 화면이 열리는지
  - 제목 · 카테고리 이모지와 이름 · 주소 · 소개가 맞게 보이는지
  - 사진이 있는 장소에 출처 "한국관광공사"가 붙는지, 사진이 없는 장소에서 깨진 이미지가 없는지
  - `overview`에 태그나 이상한 글자가 그대로 보이지 않는지
  - 없는 주소(`/gyeongju/places/0`)로 가면 한국어 오류 메시지와 목록 링크가 보이는지
  - "← 목록으로"를 누르면 지도 · 리스트 화면으로 돌아오는지
  - 서버를 끄면 오류 메시지가 보이는지
