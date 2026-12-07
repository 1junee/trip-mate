"""data/places.json의 음식점(contenttypeid 39)마다 TourAPI 소개 정보를 받아 documents 테이블에 넣는다.

장소 기본 정보(제목 · 개요)와 detailIntro2 응답(메뉴 · 영업시간 등)을 합쳐 글 하나로 만든다.
같은 id가 이미 있으면 새 내용으로 덮어쓰므로 여러 번 돌려도 된다.
"""

import json
from pathlib import Path
from urllib.parse import unquote

import httpx

from config import settings
from database import SessionLocal
from models import Document

BASE = 'https://apis.data.go.kr/B551011/KorService2'

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PLACES_JSON = DATA_DIR / "places.json"

# 음식점의 contenttypeid
RESTAURANT = "39"

# detailIntro2 응답 키 → 글에 붙일 한국어 이름
LABELS = {
    "firstmenu": "대표 메뉴",
    "treatmenu": "메뉴",
    "opentimefood": "영업시간",
    "restdatefood": "쉬는 날",
    "parkingfood": "주차",
}


def call(path: str, **params):
    """관광 API에 공통 옵션을 붙여 요청하고 첫 번째 item을 반환한다."""
    key = settings.DATA_GO_KR_KEY
    if not key:
        raise ValueError("backend/.env에 DATA_GO_KR_KEY를 설정해 주세요.")

    # 발급받은 키의 URL 인코딩을 풀어 httpx가 쿼리 문자열에서 한 번만 인코딩하게 한다.
    params['serviceKey'] = unquote(key)
    # 호출 환경과 앱 이름을 전달하고 JSON 형식으로 응답을 받는다.
    params['MobileOS'] = 'ETC'
    params['MobileApp'] = 'trip-mate'
    params['_type'] = 'json'

    response = httpx.get(BASE + path, params=params, timeout=10)
    return response.json()['response']['body']['items']['item'][0]


def clean_text(text):
    """<br> 태그를 줄바꿈으로 바꾸고 앞뒤 공백을 지운다. 값이 없으면 빈 문자열."""
    return (text or "").replace("<br>", "\n").strip()


def to_document(place, intro):
    """places.json의 장소 한 곳(dict)과 소개 정보(dict)를 합쳐 Document에 넣을 dict로 만든다."""
    lines = [place["title"], place["overview"]]
    for key, label in LABELS.items():
        # 음식점마다 비어 있거나 아예 없는 항목이 있어 get으로 꺼내고, 값이 있을 때만 붙인다.
        value = clean_text(intro.get(key))
        if value:
            lines.append(label + ": " + value)
    return {
        "id": "place-" + place["contentid"],
        "source": "tourapi",
        "title": place["title"],
        "text": "\n".join(lines),
    }


def load_restaurants():
    """places.json에서 음식점만 골라 반환한다."""
    places = json.loads(PLACES_JSON.read_text(encoding="utf-8"))
    return [p for p in places if p["contenttypeid"] == RESTAURANT]


def collect() -> tuple[int, list[str]]:
    """음식점 전체의 소개 정보를 받아 documents에 저장한다. (저장한 수, 실패한 contentid 목록)을 반환한다."""
    restaurants = load_restaurants()
    saved = 0
    failed = []

    with SessionLocal() as db:
        for i, place in enumerate(restaurants, start=1):
            try:
                # 장소마다 외부 API에 소개 정보를 요청한다.
                intro = call('/detailIntro2', contentId=place["contentid"], contentTypeId=RESTAURANT)
            except Exception as e:
                # 한 곳이 실패해도(네트워크 오류, 응답에 item 없음 등) 나머지는 계속 진행한다.
                print(f"[{i}/{len(restaurants)}] 실패 {place['contentid']} {place['title']}: {e!r}")
                failed.append(place["contentid"])
                continue

            # merge: 같은 id가 있으면 UPDATE, 없으면 INSERT → 다시 돌려도 중복 오류가 나지 않는다.
            db.merge(Document(**to_document(place, intro)))
            saved += 1
            print(f"[{i}/{len(restaurants)}] {place['title']}")

        # 모두 모은 뒤 한 번에 커밋한다.
        db.commit()

    return saved, failed


if __name__ == '__main__':
    saved, failed = collect()
    print(f"{saved}곳을 documents에 저장했습니다.")
    if failed:
        print(f"실패한 {len(failed)}곳: {', '.join(failed)}")
