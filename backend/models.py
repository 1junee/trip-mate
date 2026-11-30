from sqlalchemy import String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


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
