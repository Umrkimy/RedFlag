from fastapi import FastAPI

from app.api.routes import assessment, auth, health, leaderboard, sessions

TAGS = [
    {
        "name": "Account",
        "description": "Sign up, log in, password reset and research consent.",
    },
    {
        "name": "Research tests",
        "description": "Pre-test, post-test and SUS questionnaire for the study.",
    },
    {"name": "Case", "description": "Start a playthrough of a case."},
    {
        "name": "Evidence",
        "description": "Open the victim's phone, laptop and papers, and bag evidence.",
    },
    {
        "name": "Interview",
        "description": "Question the AI characters and show them evidence.",
    },
    {
        "name": "Board and report",
        "description": "Tag red flags, submit the report and get the score.",
    },
    {
        "name": "Debrief",
        "description": "Explanations of each red flag with citations from official sources (RAG).",
    },
    {"name": "Leaderboard", "description": "Best scores per player."},
    {"name": "System", "description": "Health check."},
]

app = FastAPI(
    title="RedFlag API",
    description="Backend for RedFlag, an interactive AI scam detective game. "
    "Endpoints are grouped in the order a player uses them.",
    version="1.0",
    openapi_tags=TAGS,
)

app.include_router(auth.router)
app.include_router(assessment.router)
app.include_router(sessions.router)
app.include_router(leaderboard.router)
app.include_router(health.router)
