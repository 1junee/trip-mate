from fastapi import APIRouter
from schemas import PlanIn, PlanOut
from sqlalchemy import select, or_
from deps import SessionDep, ClientDep
from models import Place


router = APIRouter(prefix='/api/plan')


SYSTEM = '경주 여행 일정을 짠다. 장소 이름은 search_place로 찾은 곳만 사용한다. 찾은 contentid를 그대로 사용한다'
TOOLS = TOOLS = [{
    'name': 'search_places',
    'description': '경주 장소 데이터에서 키워드가 이름이나 소개글에 들어간 곳을 최대 5개 찾는다. 장소마다 contentid, 이름, 주소를 돌려준다.',
    'input_schema': {
        'type': 'object',
        'property': {
            'keyword': {'type': 'string', 'description': '찾을 단어 하나. 예: 박물관'}
        },
        'required': ['keyword'],
    },
}]


# DB에서 keyword 기반 검색
def search_places(db, keyword):
    condition = or_(
        Place.title.contains(keyword),
        Place.overview.contains(keyword)
    )
    places = db.scalars(select(Place).where(condition).limit(5))

    results = []
    for place in places:
        result = {
            'contentid': place.contentid,
            'title': place.title,
            'addr1': place.addr1,
        }
        results.append(result)
    
    return results


@router.post('', response_model=PlanOut)
def plan(body: PlanIn, db: SessionDep, client: ClientDep):

    messages = [{'role': 'user', 'content': body.request}]

    stops = []

    # 우리의 DB에서 찾은 장소들
    for place in search_places(db, body.request):
        stops.append({
            'time': '',
            'contentid': place['contentid'],
            'title': place['title'],
            'reason': '검색 결과',
        })

    return {'title': 'test', 'days': [{'day': 1, 'stops': stops}]}