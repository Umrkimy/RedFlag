import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from pwdlib import PasswordHash
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import AuthToken, PasswordReset, User
from app.services import mailer

MAX_ATTEMPTS = 5
LOCK_TIME = timedelta(minutes=5)
TOKEN_LIFETIME = timedelta(hours=12)
RESET_LIFETIME = timedelta(minutes=30)
RESET_COOLDOWN = timedelta(minutes=1)

password_hash = PasswordHash.recommended()
DUMMY_HASH = password_hash.hash("not-a-real-password")


class InvalidLoginError(Exception):
    pass


class UsernameTakenError(Exception):
    pass


class EmailTakenError(Exception):
    pass


class InvalidResetError(Exception):
    pass


class AccountLockedError(Exception):
    pass


def now() -> datetime:
    return datetime.now(UTC)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_user(
    db: Session,
    username: str,
    password: str,
    role: str = "player",
    self_registered: bool = False,
    email: str | None = None,
) -> User:
    user = User(
        username=username,
        email=email,
        password_hash=password_hash.hash(password),
        role=role,
        self_registered=self_registered,
    )
    db.add(user)
    db.commit()
    return user


def register(db: Session, username: str, email: str, password: str) -> User:
    email = email.strip().lower()
    taken = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if taken:
        raise UsernameTakenError
    if db.scalar(select(User).where(User.email == email)):
        raise EmailTakenError
    return create_user(db, username, password, self_registered=True, email=email)


def request_reset(db: Session, email: str) -> None:
    user = db.scalar(select(User).where(User.email == email.strip().lower()))
    if user is None:
        return
    recent = db.scalar(
        select(PasswordReset).where(
            PasswordReset.user_id == user.id,
            PasswordReset.created_at > now() - RESET_COOLDOWN,
        )
    )
    if recent:
        return
    token = secrets.token_urlsafe(32)
    db.add(
        PasswordReset(
            token_hash=hash_token(token),
            user_id=user.id,
            expires_at=now() + RESET_LIFETIME,
        )
    )
    db.commit()
    link = f"{settings.app_url}/reset?token={token}"
    mailer.send(
        user.email,
        "Reset your RedFlag password",
        f"Hi {user.username},\n\nUse this link to set a new password. It works for 30 minutes:\n{link}\n\n"
        "If you didn't ask for this, you can ignore this email.",
    )


def reset_password(db: Session, token: str, new_password: str) -> None:
    reset = db.get(PasswordReset, hash_token(token))
    if reset is None or reset.used_at is not None or reset.expires_at <= now():
        raise InvalidResetError
    user = db.get(User, reset.user_id)
    user.password_hash = password_hash.hash(new_password)
    user.failed_attempts = 0
    user.locked_until = None
    reset.used_at = now()
    db.execute(delete(AuthToken).where(AuthToken.user_id == user.id))
    db.commit()


def authenticate(db: Session, username: str, password: str) -> User:
    user = db.scalar(select(User).where(User.username == username))
    if user is None:
        password_hash.verify(password, DUMMY_HASH)
        raise InvalidLoginError

    if user.locked_until is not None and user.locked_until > now():
        raise AccountLockedError

    if not password_hash.verify(password, user.password_hash):
        user.failed_attempts += 1
        if user.failed_attempts >= MAX_ATTEMPTS:
            user.failed_attempts = 0
            user.locked_until = now() + LOCK_TIME
            db.commit()
            raise AccountLockedError
        db.commit()
        raise InvalidLoginError

    user.failed_attempts = 0
    user.locked_until = None
    db.commit()
    return user


def create_token(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        AuthToken(
            token_hash=hash_token(token),
            user_id=user.id,
            expires_at=now() + TOKEN_LIFETIME,
        )
    )
    db.commit()
    return token


def user_from_token(db: Session, token: str) -> User | None:
    row = db.get(AuthToken, hash_token(token))
    if row is None or row.expires_at <= now():
        return None
    return db.get(User, row.user_id)


def revoke_token(db: Session, token: str) -> None:
    row = db.get(AuthToken, hash_token(token))
    if row is not None:
        db.delete(row)
        db.commit()


def give_consent(db: Session, user: User) -> None:
    if user.consent_at is None:
        user.consent_at = now()
        db.commit()
