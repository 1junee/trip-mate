from fastapi import APIRouter
from schemas import AskIn, AskOut
from deps import SessionDep, ClientDep
from models import Place


router = APIRouter(prefix='/api/ask')


@router.post('', response_model=AskOut)
def ask(body: AskIn, db: SessionDep, client: ClientDep):
    place = db.get(Place, body.contentid)

    return {'answer': place.title}