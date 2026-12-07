from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from deps import SessionDep, VoyageDep
from models import Place
from schemas import PlaceListOut, PlaceOut

router = APIRouter(prefix="/api")


@router.get("/places", response_model=list[PlaceListOut])
def place_list(db: SessionDep, contenttypeid: str | None = None):
    # 좌표가 "0"인 장소(해파랑길 1곳)는 지도에 찍을 수 없어 뺀다
    query = select(Place).where(Place.mapx != "0", Place.mapy != "0")
    if contenttypeid is not None:
        query = query.where(Place.contenttypeid == contenttypeid)
    return db.scalars(query.order_by(Place.title)).all()


@router.get("/places/{contentid}", response_model=PlaceOut)
def place_detail(contentid: str, db: SessionDep):
    # 목록과 달리 좌표가 "0"인 장소도 상세는 보여 준다
    place = db.get(Place, contentid)
    if place is None:
        raise HTTPException(status_code=404, detail="장소를 찾을 수 없습니다.")
    return place


@router.get('/similar', response_model=list[PlaceListOut])
def similar_place(q:str, voyage: VoyageDep, db: SessionDep):

    # q: 한적하게 산책하기 좋은 곳?, 오래된 건축물이 있는 장소
    result = voyage.embed([q], model='voyage-4-lite', input_type='query')
    query_vector = result.embeddings[0]

    stmt = select(Place).order_by(Place.embedding.cosine_distance(query_vector)).limit(5)

    print(stmt)

    return db.scalars(stmt).all()
