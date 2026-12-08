from typing import Annotated

from fastapi import Cookie, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.models import User
from app.services.auth import user_from_token

COOKIE_NAME = "redflag_session"

DbSession = Annotated[Session, Depends(get_db)]
SessionCookie = Annotated[str | None, Cookie(alias=COOKIE_NAME)]


def get_current_user(db: DbSession, token: SessionCookie = None) -> User:
    user = user_from_token(db, token) if token else None
    if user is None:
        raise HTTPException(status_code=401, detail="Not logged in")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
