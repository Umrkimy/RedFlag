from fastapi import FastAPI

from app.api.routes import assessment, auth, health, leaderboard, sessions

app = FastAPI()

app.include_router(health.router)
app.include_router(sessions.router)
app.include_router(auth.router)
app.include_router(assessment.router)
app.include_router(leaderboard.router)
