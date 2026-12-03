from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import about, places, ask, chat, plan, plans

app = FastAPI(title="trip-mate")
app.include_router(about.router)
app.include_router(places.router)
app.include_router(ask.router)
app.include_router(chat.router)
app.include_router(plan.router)
app.include_router(plans.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}
