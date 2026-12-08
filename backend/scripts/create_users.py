import argparse
import secrets

from app.core.db import SessionLocal
from app.services.auth import create_user


def main() -> None:
    parser = argparse.ArgumentParser(description="Create RedFlag accounts.")
    parser.add_argument("usernames", nargs="+")
    parser.add_argument("--admin", action="store_true")
    args = parser.parse_args()

    role = "admin" if args.admin else "player"
    print("username,password")
    with SessionLocal() as db:
        for username in args.usernames:
            password = secrets.token_urlsafe(8)
            create_user(db, username, password, role)
            print(f"{username},{password}")


if __name__ == "__main__":
    main()
