from datetime import date, datetime
from pydantic import BaseModel, ConfigDict
from typing import Literal


class PlaceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    contentid: str
    contenttypeid: str
    title: str
    addr1: str
    firstimage: str
    cpyrhtDivCd: str
    mapx: str
    mapy: str
    modifiedtime: str
    overview: str


class PlaceListOut(BaseModel):
    """목록 · 지도용. overview는 무거워서 뺀다(상세에서 쓴다)."""

    model_config = ConfigDict(from_attributes=True)

    contentid: str
    contenttypeid: str
    title: str
    addr1: str
    mapx: str
    mapy: str
    firstimage: str
    cpyrhtDivCd: str


class AskIn(BaseModel):
    contentid: str
    question: str


class AskOut(BaseModel):
    answer: str


class ChatMessage(BaseModel):
    role: Literal['user', 'assistant']
    content: str


class ChatIn(BaseModel):
    messages: list[ChatMessage]


class PlanIn(BaseModel):
    request: str


class PlanStop(BaseModel):
    time: str
    title: str
    reason: str
    contentid: str


class PlanDay(BaseModel):
    day: int
    stops: list[PlanStop]


class PlanOut(BaseModel):
    title: str
    days: list[PlanDay]

# ---- 직접 일정 (spec/plan_manual.md) ----

class PlanStopIn(BaseModel):
    time: str = ''
    contentid: str
    memo: str = ''


class PlanDayIn(BaseModel):
    day: int
    stops: list[PlanStopIn]


class PlanSaveIn(BaseModel):
    title: str
    start_date: date | None = None
    days: list[PlanDayIn]


class PlanStopOut(BaseModel):
    id: int
    time: str
    contentid: str
    title: str
    addr1: str
    contenttypeid: str
    firstimage: str
    cpyrhtDivCd: str
    memo: str


class PlanDayOut(BaseModel):
    day: int
    stops: list[PlanStopOut]


class PlanDetailOut(BaseModel):
    id: int
    title: str
    start_date: date | None
    created_at: datetime
    days: list[PlanDayOut]


class PlanListOut(BaseModel):
    id: int
    title: str
    start_date: date | None
    created_at: datetime
    stop_count: int
