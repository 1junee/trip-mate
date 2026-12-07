"""data/places.json과 data/place_vectors.json을 places 테이블에 넣는다.

이미 있던 장소는 모두 지우고 새로 넣는다. embedding은 contentid로 place_vectors.json에서 찾아 붙인다.
"""

import json
from pathlib import Path

from sqlalchemy import delete

from database import SessionLocal
from models import Place

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PLACES_JSON = DATA_DIR / "places.json"
VECTORS_JSON = DATA_DIR / "place_vectors.json"


def seed() -> int:
    items = json.loads(PLACES_JSON.read_text(encoding="utf-8"))
    vectors = json.loads(VECTORS_JSON.read_text(encoding="utf-8"))
    embeddings = {v["contentid"]: v["embedding"] for v in vectors}

    with SessionLocal() as db:
        db.execute(delete(Place))
        for item in items:
            db.add(Place(**item, embedding=embeddings.get(item["contentid"])))
        db.commit()
    return len(items)


if __name__ == "__main__":
    print(f"{seed()}곳을 넣었습니다.")
