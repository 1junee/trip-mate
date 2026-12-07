# trip-mate

경주 관광지를 탐색하고 여행 일정을 만드는 웹앱입니다. 로컬 개발 환경은 PostgreSQL, FastAPI 백엔드, React·Vite 프런트엔드로 구성됩니다.

## 1. PostgreSQL 실행

Docker 엔진(예: OrbStack)을 켜고 프로젝트 루트에서 실행합니다.

```bash
docker compose up -d db
docker compose ps
```

`db` 서비스는 pgvector가 포함된 PostgreSQL 18 이미지를 사용합니다. 맥에서는 `localhost:5433`으로 `tripmate` 데이터베이스에 연결합니다. `docker-test`가 이미 `5433` 포트를 사용 중이면 먼저 해당 프로젝트의 컨테이너를 중지합니다.

## 2. 백엔드 설정과 실행

Python 3.14 이상과 `uv`가 필요합니다. 프로젝트 루트에서 `backend`로 이동해 잠금 파일의 의존성을 설치하고 환경변수 파일을 준비합니다. `.env`가 이미 있으면 그대로 사용합니다.

```bash
cd backend
uv sync --locked
test -f .env || cp .env.example .env
```

`backend/.env`의 `DB_URL`을 아래 로컬 DB 주소로 맞추고 발급받은 Anthropic API 키와 Voyage API 키를 입력합니다. 프런트엔드 주소는 기본값인 `http://localhost:5173`을 사용합니다.

```dotenv
DB_URL=postgresql+psycopg://postgres:<로컬_DB_비밀번호>@localhost:5433/tripmate
ANTHROPIC_API_KEY=<발급받은_Anthropic_API_키>
VOYAGE_API_KEY=<발급받은_Voyage_API_키>
```

`<로컬_DB_비밀번호>`는 루트 `compose.yaml`의 `POSTGRES_PASSWORD` 값으로 바꿉니다.

`backend` 디렉터리에서 테이블을 만들고 관광지 데이터를 넣은 뒤 서버를 실행합니다.

```bash
uv run alembic upgrade head
uv run python seed.py
uv run fastapi dev
```

백엔드는 `http://localhost:8000`에서 실행됩니다. `http://localhost:8000/docs`에서 API 문서를 열 수 있습니다. 테스트는 DB가 실행 중이고 시드 데이터가 들어 있는 상태에서 `uv run pytest -q`로 실행합니다.

### Voyage AI와 pgvector 실습용 패키지 추가

Voyage AI 임베딩과 PostgreSQL 벡터 검색 실습을 진행할 때 `backend` 디렉터리에서 아래 명령을 실행합니다. `uv add`는 `pyproject.toml`과 `uv.lock`을 갱신합니다.

```bash
uv add voyageai pgvector langchain-postgres langchain-voyageai
```

`tripmate` DB에 `vector` 확장을 활성화하려면 **프로젝트 루트**에서 실행합니다.

```bash
docker compose exec db psql -U postgres -d tripmate -c 'CREATE EXTENSION IF NOT EXISTS vector;'
```

## 3. 프런트엔드 설정과 실행

Node.js 20.19 이상(20.x) 또는 22.12 이상과 npm이 필요합니다. 백엔드를 켜 둔 상태에서 새 터미널을 열고 프로젝트 루트에서 실행합니다.

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`에 접속합니다. 프런트엔드는 `http://localhost:8000`으로 API 요청을 보내므로 개발 서버를 실행할 때 이 포트 구성을 사용합니다.

`frontend` 디렉터리에서 린트와 빌드를 실행할 수 있습니다.

```bash
npm run lint
npm run build
```

## 4. 개발 서버 종료

백엔드와 프런트엔드 터미널에서 각각 `Ctrl+C`를 누른 뒤, 프로젝트 루트에서 DB 컨테이너를 중지합니다. DB 데이터는 `pgdata` 볼륨에 남습니다.

```bash
docker compose stop db
```
