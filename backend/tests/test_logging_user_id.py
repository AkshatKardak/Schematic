import pytest
import logging
import json
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.core.security import hash_password, create_access_token


@pytest.mark.asyncio
async def test_authenticated_request_logs_real_user_id(
    client: AsyncClient, db: AsyncSession, caplog: pytest.LogCaptureFixture
):
    """Asserts that authenticated requests populate request.state.user_id and log the real user id."""
    # 1. Create a user in the test database
    user = User(
        email="logger_test@schematic.io",
        password_hash=hash_password("securepass123"),
        name="Logger Test User",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(data={"sub": str(user.id)})
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Capture logs from 'schematic.api'
    caplog.set_level(logging.INFO, logger="schematic.api")

    # 3. Make an authenticated request that returns 404 (e.g. non-existent project scenes)
    res_404 = await client.get("/api/v1/projects/999999/scenes", headers=headers)
    assert res_404.status_code == 404

    # 4. Inspect captured logs
    matching_records = [
        rec for rec in caplog.records
        if rec.name == "schematic.api" and "/projects/999999/scenes" in rec.getMessage()
    ]
    assert len(matching_records) >= 1, "Expected at least one log entry for the 404 request"

    log_entry = json.loads(matching_records[-1].getMessage())
    assert log_entry["status"] == 404
    assert log_entry["user_id"] == str(user.id)
    assert log_entry["user_id"] != "anonymous"


@pytest.mark.asyncio
async def test_unauthenticated_request_logs_anonymous(
    client: AsyncClient, caplog: pytest.LogCaptureFixture
):
    """Asserts that unauthenticated requests retain the 'anonymous' user_id fallback."""
    caplog.set_level(logging.INFO, logger="schematic.api")

    # Request without credentials that fails with 401
    res = await client.get("/api/v1/projects/999999/scenes")
    assert res.status_code == 401

    matching_records = [
        rec for rec in caplog.records
        if rec.name == "schematic.api" and "/projects/999999/scenes" in rec.getMessage()
    ]
    assert len(matching_records) >= 1, "Expected log entry for unauthenticated request"

    log_entry = json.loads(matching_records[-1].getMessage())
    assert log_entry["status"] == 401
    assert log_entry["user_id"] == "anonymous"
