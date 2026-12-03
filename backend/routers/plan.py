from fastapi import APIRouter
from schemas import PlanIn, PlanOut
from sqlalchemy import select, or_
from deps import SessionDep, ClientDep
from models import Place
import json
from routers.chat import sse
from fastapi.responses import StreamingResponse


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
            'overview': place.overview,
        }
        results.append(result)
    
    return results


# haiku 5.5 단가 (입력 0.10, 출력 0.50) / 100만 토큰)
def won(usage):
    dollars = usage.input_tokens*0.10 + usage.output_tokens*0.50

    return dollars / 1000000


# tool_use 블록들을 반복해서 tool_result 목록으로 출력
def run_tools(db, response):
    results = []

    for block in response.content:
        if block.type == 'tool_use':
            keyword = block.input['keyword']
            output = search_places(db, keyword)
            print('검색 결과: ', keyword, len(output))

            result = {
                'type': 'tool_result',
                'tool_use_id': block.id,
                'content': json.dumps(output, ensure_ascii=False)
            }
            results.append(result)

    return results


# @router.post('', response_model=PlanOut)
@router.post('')
def plan(body: PlanIn, db: SessionDep, client: ClientDep):
    # stops = []

    # # 우리의 DB에서 찾은 장소들
    # for place in search_places(db, body.request):
    #     stops.append({
    #         'time': '',
    #         'contentid': place['contentid'],
    #         'title': place['title'],
    #         'reason': '검색 결과',
    #     })

    # return {'title': 'test', 'days': [{'day': 1, 'stops': stops}]}
    
    def events():
        messages = [{'role': 'user', 'content': body.request}]
        total_won = 0

        for turn in range(10):
            response = client.messages.parse(
                model='claude-haiku-5-5',
                max_tokens=4000,
                system=SYSTEM,
                tools=TOOLS,
                messages=messages,
                output_format=PlanOut
            )
            usage = response.usage
            total_won += won(usage)
            print('plan', turn, '입력', usage.input_tokens, '출력', usage.output_tokens)

            if response.stop_reason != 'tool_use':
                break

            # 1. 찾는 키워드를 화면에 하나씩 먼저 보내기
            for block in response.content:
                if block.type == 'tool_use':
                    yield sse({'keyword': block.input['keyword']})

            messages.append({'role': 'assistant', 'content': response.content})
            messages.append({'role': 'user', 'content': run_tools(db, response)})

        # 2. 검색 이후 전체 일정 한번에 보내기
        yield sse({'plan': response.parsed_output.model_dump()})
    
    return StreamingResponse(events(), media_type='text/event-stream')

    # print('plan 합계 비용: ', total_won)
    # return response.parsed_output
