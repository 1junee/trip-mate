# GET /api/places — spec/placelist.md 1절 기준 테스트
# 읽기 전용 API라 테스트가 데이터를 만들지 않는다. 시드한 638곳 DB를 그대로 쓴다.

from fastapi.testclient import TestClient
from sqlalchemy import select

from database import SessionLocal
from main import app
from models import Place

client = TestClient(app)

FIELDS = {
    'contentid',
    'contenttypeid',
    'title',
    'addr1',
    'mapx',
    'mapy',
    'firstimage',
    'cpyrhtDivCd',
}


def get_places(**params):
    res = client.get('/api/places', params=params)
    assert res.status_code == 200
    return res.json()


def test_place_list_returns_200_and_array():
    assert isinstance(get_places(), list)


def test_places_without_coordinates_are_excluded_so_637():
    with SessionLocal() as db:
        no_coord = db.scalars(
            select(Place.contentid).where((Place.mapx == '0') | (Place.mapy == '0'))
        ).all()
    assert len(no_coord) == 1  # 해파랑길

    places = get_places()
    ids = {p['contentid'] for p in places}
    assert len(places) == 637
    assert not ids & set(no_coord)


def test_response_has_only_8_fields_without_overview():
    for p in get_places():
        assert set(p) == FIELDS


def test_coordinates_are_strings_as_given_by_tourapi():
    for p in get_places():
        assert isinstance(p['mapx'], str)
        assert isinstance(p['mapy'], str)


def test_empty_image_is_returned_as_empty_string():
    places = get_places()
    assert any(p['firstimage'] == '' for p in places)


def test_places_are_sorted_by_title_ascending():
    # DB 정렬 규칙이 파이썬 sorted와 다를 수 있어 DB의 ORDER BY 결과와 비교한다
    with SessionLocal() as db:
        expected = db.scalars(
            select(Place.contentid)
            .where(Place.mapx != '0', Place.mapy != '0')
            .order_by(Place.title)
        ).all()
    assert [p['contentid'] for p in get_places()] == expected


def test_can_filter_by_contenttypeid():
    places = get_places(contenttypeid='39')
    assert len(places) == 214
    assert all(p['contenttypeid'] == '39' for p in places)


def test_unknown_contenttypeid_returns_empty_list():
    assert get_places(contenttypeid='99') == []


# GET /api/places/{contentid} — spec/placedetail.md 1절 기준 (읽기 전용이라 데이터를 만들지 않는다)
DETAIL_FIELDS = FIELDS | {'modifiedtime', 'overview'}


def test_place_detail_returns_200_with_10_fields_including_overview():
    contentid = get_places()[0]['contentid']
    res = client.get(f'/api/places/{contentid}')
    assert res.status_code == 200
    body = res.json()
    assert set(body) == DETAIL_FIELDS
    assert body['contentid'] == contentid


def test_place_detail_unknown_id_returns_404_with_korean_detail():
    res = client.get('/api/places/0')
    assert res.status_code == 404
    assert res.json()['detail'] == '장소를 찾을 수 없습니다.'


def test_place_detail_works_for_place_without_coordinates():
    with SessionLocal() as db:
        contentid = db.scalars(
            select(Place.contentid).where((Place.mapx == '0') | (Place.mapy == '0'))
        ).first()
    res = client.get(f'/api/places/{contentid}')
    assert res.status_code == 200
    assert res.json()['mapx'] == '0' or res.json()['mapy'] == '0'
