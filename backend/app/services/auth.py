import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from pwdlib import PasswordHash
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import AuthToken, User

MAX_ATTEMPTS = 5
LOCK_TIME = timedelta(minutes=5)
TOKEN_LIFETIME = timedelta(hours=12)

password_hash = PasswordHash.recommended()
DUMMY_HASH = password_hash.hash("not-a-real-password")


class InvalidLoginError(Exception):
    pass


class UsernameTakenError(Exception):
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
) -> User:
    user = User(
        username=username,
        password_hash=password_hash.hash(password),
        role=role,
        self_registered=self_registered,
    )
    db.add(user)
    db.commit()
    return user


def register(db: Session, username: str, password: str) -> User:
    taken = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if taken:
        raise UsernameTakenError
    return create_user(db, username, password, self_registered=True)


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
