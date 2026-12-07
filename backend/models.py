from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from pgvector.sqlalchemy import VECTOR

class Base(DeclarativeBase):
    pass


class Place(Base):
    """경주 TourAPI 장소. 컬럼 이름 · 값은 places.json 그대로(모두 문자열)."""

    __tablename__ = "places"

    contentid: Mapped[str] = mapped_column(String(20), primary_key=True)
    contenttypeid: Mapped[str] = mapped_column(String(10))
    title: Mapped[str] = mapped_column(String(200))
    addr1: Mapped[str] = mapped_column(String(300))
    firstimage: Mapped[str] = mapped_column(String(500))  # 비어 있을 수 있다
    cpyrhtDivCd: Mapped[str] = mapped_column(String(20))  # 비어 있을 수 있다
    mapx: Mapped[str] = mapped_column(String(30))
    mapy: Mapped[str] = mapped_column(String(30))
    modifiedtime: Mapped[str] = mapped_column(String(20))
    overview: Mapped[str] = mapped_column(Text)
    embedding: Mapped[list[float] | None] = mapped_column(VECTOR(1024))


class Plan(Base):
    """직접 짠 여행 일정."""

    __tablename__ = "plans"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    start_date: Mapped[date | None] = mapped_column(Date, default=None)  # 비어 있을 수 있다
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class PlanStop(Base):
    """일정 안의 장소 하나. day는 1부터, position은 같은 day 안의 순서(0부터)."""

    __tablename__ = "plan_stops"

    id: Mapped[int] = mapped_column(primary_key=True)
    plan_id: Mapped[int] = mapped_column(ForeignKey("plans.id", ondelete="CASCADE"))
    day: Mapped[int]
    position: Mapped[int]
    time: Mapped[str] = mapped_column(String(10), default="")
    contentid: Mapped[str] = mapped_column(ForeignKey("places.contentid"))
    memo: Mapped[str] = mapped_column(Text, default="")


class Document(Base):
    """검색할 때 근거로 쓸 글"""

    __tablename__ = 'documents'

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    source: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(100))
    text: Mapped[str] = mapped_column(Text)
