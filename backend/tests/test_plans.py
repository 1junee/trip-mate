# /api/plans — spec/plan_manual.md 1절 기준 테스트
# 실제 시드 DB를 쓴다. 테스트가 만든 일정은 끝날 때 지운다(created 목록 + autouse fixture).

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from database import SessionLocal
from main import app
from models import Plan, PlanStop

client = TestClient(app)

created = []


def two_places():
    ids = [p['contentid'] for p in client.get('/api/places').json()[:2]]
    assert len(ids) == 2
    return ids


def body(a, b, title='경주 1박2일'):
    return {
        'title': title,
        'days': [
            {'day': 1, 'stops': [
                {'time': '09:00', 'contentid': a, 'memo': '아침'},
                {'time': '', 'contentid': b},
            ]},
            {'day': 2, 'stops': [{'contentid': a}]},
        ],
    }


def make(payload):
    res = client.post('/api/plans', json=payload)
    if res.status_code == 201:
        created.append(res.json()['id'])
    return res


def counts():
    with SessionLocal() as db:
        return (
            db.scalar(select(func.count()).select_from(Plan)),
            db.scalar(select(func.count()).select_from(PlanStop)),
        )


@pytest.fixture(autouse=True)
def cleanup():
    before = counts()
    yield
    for plan_id in created:
        client.delete(f'/api/plans/{plan_id}')
    created.clear()
    assert counts() == before  # 테스트가 새로 만든 데이터 없음


def test_create():
    a, b = two_places()
    res = make(body(a, b))
    assert res.status_code == 201
    data = res.json()
    assert data['title'] == '경주 1박2일'
    stop = data['days'][0]['stops'][0]
    assert stop['contentid'] == a
    assert stop['title']  # places에서 조인해 채워진다
    assert stop['memo'] == '아침'


def test_list_has_new_plan_and_stop_count():
    a, b = two_places()
    plan_id = make(body(a, b)).json()['id']
    items = client.get('/api/plans').json()
    mine = next(i for i in items if i['id'] == plan_id)
    assert mine['stop_count'] == 3
    assert set(mine) == {'id', 'title', 'start_date', 'created_at', 'stop_count'}


def test_detail_keeps_order():
    a, b = two_places()
    plan_id = make(body(a, b)).json()['id']
    data = client.get(f'/api/plans/{plan_id}').json()
    assert [d['day'] for d in data['days']] == [1, 2]
    assert [s['contentid'] for s in data['days'][0]['stops']] == [a, b]


def test_update_reorder_and_remove():
    a, b = two_places()
    plan_id = make(body(a, b)).json()['id']
    new = {
        'title': '바뀐 제목',
        'days': [{'day': 1, 'stops': [{'contentid': b}, {'contentid': a}]}],
    }
    res = client.put(f'/api/plans/{plan_id}', json=new)
    assert res.status_code == 200
    data = client.get(f'/api/plans/{plan_id}').json()
    assert data['title'] == '바뀐 제목'
    assert len(data['days']) == 1
    assert [s['contentid'] for s in data['days'][0]['stops']] == [b, a]


def test_update_failure_keeps_original():
    a, b = two_places()
    plan_id = make(body(a, b)).json()['id']
    bad = {'title': '실패', 'days': [{'day': 1, 'stops': [{'contentid': 'nope'}]}]}
    assert client.put(f'/api/plans/{plan_id}', json=bad).status_code == 400
    data = client.get(f'/api/plans/{plan_id}').json()
    assert data['title'] == '경주 1박2일'
    assert len(data['days'][0]['stops']) == 2


def test_empty_title_422():
    a, b = two_places()
    res = make(body(a, b, title='   '))
    assert res.status_code == 422
    assert res.json()['detail'] == '일정 제목을 입력해 주세요.'


def test_unknown_contentid_400():
    res = make({'title': 'x', 'days': [{'day': 1, 'stops': [{'contentid': 'nope'}]}]})
    assert res.status_code == 400
    assert res.json()['detail'] == '없는 장소가 포함되어 있습니다.'


def test_duplicate_day_400():
    a, _ = two_places()
    res = make({'title': 'x', 'days': [
        {'day': 1, 'stops': [{'contentid': a}]},
        {'day': 1, 'stops': [{'contentid': a}]},
    ]})
    assert res.status_code == 400
    assert res.json()['detail'] == '같은 날이 중복되었습니다.'


def test_not_found_404():
    for res in (
        client.get('/api/plans/99999999'),
        client.put('/api/plans/99999999', json={'title': 'x', 'days': []}),
        client.delete('/api/plans/99999999'),
    ):
        assert res.status_code == 404
        assert res.json()['detail'] == '일정을 찾을 수 없습니다.'


def test_delete_removes_stops():
    a, b = two_places()
    plan_id = make(body(a, b)).json()['id']
    assert client.delete(f'/api/plans/{plan_id}').status_code == 204
    assert client.get(f'/api/plans/{plan_id}').status_code == 404
    with SessionLocal() as db:
        left = db.scalar(
            select(func.count()).select_from(PlanStop).where(PlanStop.plan_id == plan_id)
        )
    assert left == 0


def test_start_date_saved_updated_and_optional():
    a, b = two_places()
    payload = body(a, b)
    assert make(payload).json()['start_date'] is None  # 안 보내면 비어 있다

    payload['start_date'] = '2026-12-24'
    data = make(payload).json()
    assert data['start_date'] == '2026-12-24'
    plan_id = data['id']

    payload['start_date'] = '2027-01-02'
    client.put(f'/api/plans/{plan_id}', json=payload)
    assert client.get(f'/api/plans/{plan_id}').json()['start_date'] == '2027-01-02'
    mine = next(i for i in client.get('/api/plans').json() if i['id'] == plan_id)
    assert mine['start_date'] == '2027-01-02'


def test_bad_start_date_422():
    a, b = two_places()
    payload = body(a, b)
    payload['start_date'] = '내일'
    assert make(payload).status_code == 422
