from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import func, select

from deps import SessionDep
from models import Place, Plan, PlanStop
from schemas import PlanDetailOut, PlanListOut, PlanSaveIn

# AI용 routers/plan.py(/api/plan)와 다른 파일 · 다른 주소다.
router = APIRouter(prefix='/api/plans')


def find_plan(db, plan_id):
    plan = db.get(Plan, plan_id)
    if plan is None:
        raise HTTPException(404, '일정을 찾을 수 없습니다.')
    return plan


# 요청을 검사하고 (day, position, stop) 목록으로 펼친다
def check_body(db, body):
    if not body.title.strip():
        raise HTTPException(422, '일정 제목을 입력해 주세요.')

    days = [d.day for d in body.days]
    if any(day < 1 for day in days):
        raise HTTPException(400, '날은 1 이상이어야 합니다.')
    if len(days) != len(set(days)):
        raise HTTPException(400, '같은 날이 중복되었습니다.')

    contentids = {s.contentid for d in body.days for s in d.stops}
    found = set(db.scalars(select(Place.contentid).where(Place.contentid.in_(contentids))))
    if contentids - found:
        raise HTTPException(400, '없는 장소가 포함되어 있습니다.')


def add_stops(db, plan_id, body):
    for d in body.days:
        for position, stop in enumerate(d.stops):
            db.add(PlanStop(
                plan_id=plan_id,
                day=d.day,
                position=position,
                time=stop.time,
                contentid=stop.contentid,
                memo=stop.memo,
            ))


# 일정 + 장소 정보(places 조인)를 응답 모양으로 만든다
def to_detail(db, plan):
    rows = db.execute(
        select(PlanStop, Place)
        .join(Place, Place.contentid == PlanStop.contentid)
        .where(PlanStop.plan_id == plan.id)
        .order_by(PlanStop.day, PlanStop.position)
    ).all()

    days = []
    for stop, place in rows:
        if not days or days[-1]['day'] != stop.day:
            days.append({'day': stop.day, 'stops': []})
        days[-1]['stops'].append({
            'id': stop.id,
            'time': stop.time,
            'contentid': place.contentid,
            'title': place.title,
            'addr1': place.addr1,
            'contenttypeid': place.contenttypeid,
            'firstimage': place.firstimage,
            'cpyrhtDivCd': place.cpyrhtDivCd,
            'memo': stop.memo,
        })

    return {
        'id': plan.id,
        'title': plan.title,
        'start_date': plan.start_date,
        'created_at': plan.created_at,
        'days': days,
    }


@router.post('', response_model=PlanDetailOut, status_code=201)
def plan_create(body: PlanSaveIn, db: SessionDep):
    check_body(db, body)

    plan = Plan(title=body.title.strip(), start_date=body.start_date)
    db.add(plan)
    db.flush()  # plan.id를 얻는다
    add_stops(db, plan.id, body)
    db.commit()
    db.refresh(plan)
    return to_detail(db, plan)


@router.get('', response_model=list[PlanListOut])
def plan_list(db: SessionDep):
    count = func.count(PlanStop.id)
    rows = db.execute(
        select(Plan, count)
        .outerjoin(PlanStop, PlanStop.plan_id == Plan.id)
        .group_by(Plan.id)
        .order_by(Plan.created_at.desc(), Plan.id.desc())
    ).all()
    return [
        {'id': p.id, 'title': p.title, 'start_date': p.start_date,
         'created_at': p.created_at, 'stop_count': n}
        for p, n in rows
    ]


@router.get('/{plan_id}', response_model=PlanDetailOut)
def plan_detail(plan_id: int, db: SessionDep):
    return to_detail(db, find_plan(db, plan_id))


@router.put('/{plan_id}', response_model=PlanDetailOut)
def plan_update(plan_id: int, body: PlanSaveIn, db: SessionDep):
    plan = find_plan(db, plan_id)
    check_body(db, body)

    # 한 트랜잭션: 실패하면 commit 전이라 원래 일정이 그대로 남는다
    plan.title = body.title.strip()
    plan.start_date = body.start_date
    db.query(PlanStop).filter(PlanStop.plan_id == plan.id).delete()
    add_stops(db, plan.id, body)
    db.commit()
    db.refresh(plan)
    return to_detail(db, plan)


@router.delete('/{plan_id}', status_code=204)
def plan_delete(plan_id: int, db: SessionDep):
    plan = find_plan(db, plan_id)
    db.delete(plan)  # plan_stops는 DB의 ON DELETE CASCADE가 지운다
    db.commit()
    return Response(status_code=204)
