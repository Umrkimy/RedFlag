from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config

BACKEND_DIR = Path(__file__).parent.parent


@pytest.fixture(scope="session")
def migrated_db():
    command.upgrade(Config(str(BACKEND_DIR / "alembic.ini")), "head")
