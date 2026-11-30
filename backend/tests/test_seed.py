from sqlalchemy import func, select

from database import SessionLocal
from models import Place


def test_seeded_places_count_is_638():
    with SessionLocal() as db:
        count = db.scalar(select(func.count()).select_from(Place))
    assert count == 638
