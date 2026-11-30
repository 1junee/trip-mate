from fastapi import APIRouter

router = APIRouter(prefix="/api")


@router.get("/about")
def about():
    return {
        "name": "trip-mate",
        "description": "경주 여행 도우미 웹앱",
    }
