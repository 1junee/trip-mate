"""data/places.json을 places 테이블에 넣는다. 여러 번 돌려도 같은 결과(contentid 기준 덮어쓰기)."""

import json
from pathlib import Path

from database import SessionLocal
from models import Place

PLACES_JSON = Path(__file__).resolve().parent.parent / "data" / "places.json"


def seed() -> int:
    items = json.loads(PLACES_JSON.read_text(encoding="utf-8"))
    with SessionLocal() as db:
        for item in items:
            db.merge(Place(**item))
        db.commit()
    return len(items)


if __name__ == "__main__":
    print(f"{seed()}곳을 넣었습니다.")
