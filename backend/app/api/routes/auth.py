from fastapi import APIRouter, HTTPException, Response

from app.api.deps import COOKIE_NAME, CurrentUser, DbSession, SessionCookie
from app.core.config import settings
from app.schemas.auth import (
    ForgotRequest,
    LoginRequest,
    RegisterRequest,
    ResetRequest,
    UserOut,
)
from app.services import auth

router = APIRouter(prefix="/auth")


@router.post(
    "/login",
    response_model=UserOut,
    tags=["Account"],
    summary="Log in",
    description="Checks username and password (Argon2) and sets a httpOnly login cookie. 401 wrong details, 429 after 5 failed tries (locked 5 minutes).",
)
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

    start_session(response, db, user)
    return user


@router.post(
    "/register",
    response_model=UserOut,
    status_code=201,
    tags=["Account"],
    summary="Sign up",
    description="Creates a player account and logs them in. 403 when sign-up is closed in settings, 409 if the username or email is taken.",
)
def register(req: RegisterRequest, response: Response, db: DbSession):
    if not settings.allow_registration:
        raise HTTPException(status_code=403, detail="Sign-up is closed")
    try:
        user = auth.register(db, req.username, req.email, req.password)
    except auth.UsernameTakenError:
        raise HTTPException(status_code=409, detail="That username is taken") from None
    except auth.EmailTakenError:
        raise HTTPException(
            status_code=409, detail="That email already has an account"
        ) from None
    start_session(response, db, user)
    return user


def start_session(response: Response, db, user) -> None:
    response.set_cookie(
        COOKIE_NAME,
        auth.create_token(db, user),
        max_age=int(auth.TOKEN_LIFETIME.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )


@router.post(
    "/forgot",
    status_code=202,
    tags=["Account"],
    summary="Ask for a password reset email",
    description="Emails a one-use reset link that works for 30 minutes. Always answers 202, so it never reveals which emails have accounts.",
)
def forgot(req: ForgotRequest, db: DbSession) -> None:
    auth.request_reset(db, req.email)


@router.post(
    "/reset",
    status_code=204,
    tags=["Account"],
    summary="Set a new password with a reset link",
    description="Checks the reset token (hashed, one use, 30 minutes), sets the new password and logs out other devices. 400 if the link expired or was used.",
)
def reset(req: ResetRequest, db: DbSession) -> None:
    try:
        auth.reset_password(db, req.token, req.password)
    except auth.InvalidResetError:
        raise HTTPException(
            status_code=400, detail="This reset link has expired or was already used"
        ) from None


@router.post(
    "/logout",
    status_code=204,
    tags=["Account"],
    summary="Log out",
    description="Deletes the login token on the server and clears the cookie.",
)
def logout(response: Response, db: DbSession, token: SessionCookie = None) -> None:
    if token:
        auth.revoke_token(db, token)
    response.delete_cookie(COOKIE_NAME)


@router.get(
    "/me",
    response_model=UserOut,
    tags=["Account"],
    summary="Who am I",
    description="The logged-in player: username, role and whether they gave consent. 401 if not logged in.",
)
def me(user: CurrentUser):
    return user


@router.post(
    "/consent",
    response_model=UserOut,
    tags=["Account"],
    summary="Give research consent",
    description="Records that the player agreed to take part in the study. Needed before the pre-test and playing.",
)
def consent(user: CurrentUser, db: DbSession):
    auth.give_consent(db, user)
    return user
