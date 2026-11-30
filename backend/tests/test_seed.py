from sqlalchemy import func, select

from database import SessionLocal
from models import Place


def test_시드한_장소는_638곳이다():
    with SessionLocal() as db:
        count = db.scalar(select(func.count()).select_from(Place))
    assert count == 638
