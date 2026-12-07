from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from database import SessionLocal
import anthropic
import voyageai

from config import settings


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


SessionDep = Annotated[Session, Depends(get_db)]


client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

def get_client():
    return client


ClientDep = Annotated[anthropic.Anthropic, Depends(get_client)]


vo = voyageai.Client(api_key=settings.VOYAGE_API_KEY)

def get_voyage():
    return vo

VoyageDep = Annotated[voyageai.Client, Depends(get_voyage)]