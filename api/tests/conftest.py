from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from pardonomics_api.app import create_app
from pardonomics_api.kernel.store import clear_cache


@pytest.fixture
def client() -> Iterator[TestClient]:
    """Serves the committed pipeline output from web/public/data."""
    clear_cache()
    with TestClient(create_app()) as c:
        yield c
