from fastapi import APIRouter, HTTPException, Response

from app.api.deps import COOKIE_NAME, CurrentUser, DbSession, SessionCookie
from app.core.config import settings
from app.schemas.auth import LoginRequest, UserOut
from app.services import auth

router = APIRouter(prefix="/auth")


@router.post("/login", response_model=UserOut)
def login(req: LoginRequest, response: Response, db: DbSession):
    try:
        user = auth.authenticate(db, req.username, req.password)
    except auth.AccountLockedError:
        raise HTTPException(
            status_code=429,
            detail="Too many failed attempts. Try again in 5 minutes.",
        ) from None
    except auth.InvalidLoginError:
        raise HTTPException(
            status_code=401, detail="Invalid username or password"
        ) from None

    response.set_cookie(
        COOKIE_NAME,
        auth.create_token(db, user),
        max_age=int(auth.TOKEN_LIFETIME.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )
    return user


@router.post("/logout", status_code=204)
def logout(response: Response, db: DbSession, token: SessionCookie = None) -> None:
    if token:
        auth.revoke_token(db, token)
    response.delete_cookie(COOKIE_NAME)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user


@router.post("/consent", response_model=UserOut)
def consent(user: CurrentUser, db: DbSession):
    auth.give_consent(db, user)
    return user
