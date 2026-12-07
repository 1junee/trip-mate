# 2026-12-07 오후 정리 — documents 테이블과 음식점 소개 글

## 한 줄 요약

음식점 214곳의 TourAPI 소개 정보(메뉴 · 영업시간 · 쉬는 날 · 주차)를 받아 `documents` 테이블에 글로 저장하고, `/api/ask`가 답할 때 그 글을 근거로 함께 넘기게 했다.

## 왜 했나

- `places`에는 `overview`(소개)만 있어서 "몇 시에 열어?" 같은 질문에 AI가 답할 근거가 없었다.
- 장소의 기본 정보와는 따로 **AI가 근거로 쓸 글**을 모아 두는 테이블을 만들었다. 나중에 다른 출처의 글도 같은 테이블에 넣을 수 있게 `source` 컬럼을 두었다.

## 바꾼 파일

| 파일 | 내용 |
|---|---|
| `backend/config.py` | `DATA_GO_KR_KEY: str = ""` 추가 (공공데이터포털 키, `.env`에서 읽음) |
| `backend/models.py` | `Document` 모델 추가 |
| `backend/alembic/versions/0005_create_documents.py` | `documents` 테이블 생성 마이그레이션 |
| `backend/collect_intro.py` | TourAPI에서 음식점 소개 정보를 받아 `documents`에 저장하는 스크립트 (새 파일) |
| `backend/routers/ask.py` | 질문한 장소의 글이 `documents`에 있으면 프롬프트에 붙이도록 수정 |

## documents 테이블

| 컬럼 | 타입 | 값 |
|---|---|---|
| `id` | `String(50)`, 기본키 | `"place-" + contentid` (예: `place-2838895`) |
| `source` | `String(20)` | 지금은 항상 `"tourapi"` |
| `title` | `String(100)` | 장소 `title` 그대로 |
| `text` | `Text` | 이름 · 개요 · 소개 정보를 줄바꿈으로 합친 글 |

- `id`는 모델이 정하지 않고 `collect_intro.py`의 `to_document()`가 만든다 (`"id": "place-" + place["contentid"]`).
- `place-`를 붙인 이유: 다른 `source`의 글이 들어와도 `id`가 겹치지 않게 하려는 것.
- 그 대신 `places.contentid`와 외래키로 연결되어 있지는 않다.

`text` 모양:

```
(장소 이름)
(places.json의 overview)
대표 메뉴: ...
메뉴: ...
영업시간: ...
쉬는 날: ...
주차: ...
```

- 이름과 개요는 항상 들어간다.
- 나머지 다섯 줄은 **값이 있을 때만** 붙인다. 음식점마다 비어 있는 항목이 다르기 때문이다.
- 응답 속 `<br>`은 줄바꿈으로 바꾸고 앞뒤 공백을 지운다 (`clean_text`).

## collect_intro.py 흐름

1. `load_restaurants()` — `data/places.json`에서 `contenttypeid == "39"`(음식점)만 고른다. 214곳.
2. `call('/detailIntro2', contentId=..., contentTypeId="39")` — 음식점마다 TourAPI(`KorService2`)에 소개 정보를 요청하고 첫 번째 `item`을 쓴다.
   - 키는 `unquote()`로 URL 인코딩을 풀어서 넘긴다. httpx가 쿼리 문자열을 만들 때 한 번 더 인코딩하기 때문이다.
3. `to_document(place, intro)` — 장소 정보와 소개 정보를 합쳐 dict 하나로 만든다.
4. `db.merge(Document(**...))` — 같은 `id`가 있으면 UPDATE, 없으면 INSERT. 그래서 여러 번 돌려도 중복 오류가 나지 않는다.
5. 한 곳이 실패해도(네트워크 오류, `item` 없음 등) `failed`에 넣고 다음으로 넘어간다.
6. 다 돌고 나서 `db.commit()`을 **한 번**만 한다.

실행: `backend/`에서 `uv run python collect_intro.py`

### 짚어 둘 문법: `**`

```python
Document(**to_document(place, intro))
```

`**`는 dict를 풀어서 키워드 인자로 넘긴다. 위 줄은 아래와 같다.

```python
Document(id="place-...", source="tourapi", title="...", text="...")
```

그래서 dict의 키가 모델의 컬럼 이름과 정확히 같아야 한다. 하나라도 다르면 `TypeError`가 난다.
(`*` 하나는 리스트를 위치 인자로 푼다: `f(*[1, 2])` == `f(1, 2)`)

## ask.py 수정

처음에는 `db.get(Document)`처럼 기본키 없이 불러서 `/api/ask`가 호출될 때마다 오류가 날 상태였다. `db.get()`은 `(모델, 기본키 값)` 두 개를 받아야 한다.

```python
place = db.get(Place, body.contentid)

if place is None:
    raise HTTPException(status_code=404, detail='장소가 존재하지 않습니다.')

# 음식점이면 collect_intro.py가 모아 둔 메뉴 · 영업시간 글이 있다. 없으면 None
document = db.get(Document, 'place-' + body.contentid)
extra = document.text if document else ''
```

- 404 확인 뒤로 옮겼다. 장소가 없으면 글을 꺼낼 필요가 없다.
- `documents`에는 음식점만 있으므로 다른 장소에서는 `None` → 빈 문자열.
- 시스템 프롬프트 맨 아래에 `{extra}`를 붙였다.

## 확인한 것

- `uv run pytest -q` → 28개 모두 통과. 단, `/api/ask`를 부르는 테스트는 없다.
- DB의 `documents`에 214개가 저장되어 있다 (음식점 214곳 전부, 실패 0).
- 화면에서 **구릉**(`place-2838895`)에 "오픈 시간?"이라고 물었더니 "11:00~20:00이며, 마지막 주문은 19:30까지"라고 답했다.
  - 화면의 소개(`overview`)에는 영업시간이 없다.
  - `documents.text`에 `영업시간: 11:00~20:00 (마지막 주문 19:30)`이 있다.
  - 그러니 이 답은 `documents`에서 가져온 글을 근거로 한 것이다.

## 남은 것 · 주의할 점

- 커밋이 맨 끝에 한 번뿐이라 `collect_intro.py`를 중간에 멈추면 그때까지 받은 것도 저장되지 않는다.
- `document.text`에 이름 · 개요가 이미 들어 있어서 프롬프트의 이름 · 소개 줄과 일부 겹친다. 답이 틀리지는 않는다.
- `/api/ask` 테스트가 없다.
- `/spec`에는 아직 이 기능에 해당하는 파일이 없다.
- 더 확인해 볼 질문: 음식점에서 "쉬는 날?"을 물으면 `documents`에만 있는 "매주 수요일, 목요일"이 나와야 하고, 음식점이 아닌 곳에서 "영업시간?"을 물으면 모른다고 답해야 한다.
