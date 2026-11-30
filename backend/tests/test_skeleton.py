# trip-mate 계약 테스트 — 뼈대

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from config import settings
from main import app

client = TestClient(app)

# 프론트 주소 — CLAUDE.md의 CORS 줄과 같다
FRONT = 'http://localhost:5173'


# 1. 서버 주소는 모두 /api/로 시작한다
def test_all_paths_start_with_api():
    res = client.get('/openapi.json')
    assert res.status_code == 200
    paths = list(res.json()['paths'])
    not_api = [p for p in paths if not p.startswith('/api/')]
    assert not_api == []


# 2. CORS — 프론트 주소를 허용한다
def test_cors_allows_frontend_origin():
    res = client.options(
        '/openapi.json',
        headers={'Origin': FRONT, 'Access-Control-Request-Method': 'GET'},
    )
    assert res.headers.get('access-control-allow-origin') == FRONT


# 3. 시드 뒤 places 표에 638행
def test_places_table_has_638_rows_after_seed():
    engine = create_engine(settings.DB_URL)
    try:
        with engine.connect() as conn:
            count = conn.execute(text('SELECT count(*) FROM places')).scalar_one()
    finally:
        engine.dispose()
    assert count == 638