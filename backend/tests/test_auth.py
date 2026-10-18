"""Basic auth endpoint smoke tests."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient):
    # Register
    resp = await client.post("/api/v1/auth/register", json={
        "email": "akshat@example.com",
        "password": "strongpass123",
        "name": "Akshat",
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_duplicate_email_rejected(client: AsyncClient):
    payload = {"email": "dup@example.com", "password": "password123", "name": "Dup"}
    await client.post("/api/v1/auth/register", json=payload)
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    await client.post("/api/v1/auth/register", json={
        "email": "wrong@example.com",
        "password": "correct",
        "name": "User",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": "wrong@example.com",
        "password": "incorrect",
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_me_requires_auth(client: AsyncClient):
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_refresh_token_rejected_on_protected_route(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "refreshtest1@example.com",
        "password": "password123",
        "name": "Refresh Tester",
    })
    assert resp.status_code == 201
    refresh_token = resp.json()["refresh_token"]

    # Attempt to access protected route with refresh token -> must be 401
    me_resp = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {refresh_token}"},
    )
    assert me_resp.status_code == 401
    assert "detail" in me_resp.json()


@pytest.mark.asyncio
async def test_access_token_rejected_on_refresh_route(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "refreshtest2@example.com",
        "password": "password123",
        "name": "Refresh Tester 2",
    })
    assert resp.status_code == 201
    access_token = resp.json()["access_token"]

    # Attempt to call /auth/refresh with access token -> must be 401
    refresh_resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": access_token})
    assert refresh_resp.status_code == 401


@pytest.mark.asyncio
async def test_successful_refresh_rotates_token(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "rotatetest@example.com",
        "password": "password123",
        "name": "Rotation Tester",
    })
    assert resp.status_code == 201
    orig_access = resp.json()["access_token"]
    orig_refresh = resp.json()["refresh_token"]

    # Refresh token rotation
    rotate_resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": orig_refresh})
    assert rotate_resp.status_code == 200
    new_data = rotate_resp.json()
    new_access = new_data["access_token"]
    new_refresh = new_data["refresh_token"]

    assert new_access != orig_access
    assert new_refresh != orig_refresh

    # New access token works
    me_resp = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {new_access}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "rotatetest@example.com"


@pytest.mark.asyncio
async def test_revoked_refresh_token_rejected(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "revoketest@example.com",
        "password": "password123",
        "name": "Revoke Tester",
    })
    assert resp.status_code == 201
    orig_refresh = resp.json()["refresh_token"]

    # First rotation succeeds
    r1 = await client.post("/api/v1/auth/refresh", json={"refresh_token": orig_refresh})
    assert r1.status_code == 200

    # Second use of the same refresh token must fail (it was revoked)
    r2 = await client.post("/api/v1/auth/refresh", json={"refresh_token": orig_refresh})
    assert r2.status_code == 401
    assert "revoked" in r2.json()["detail"].lower() or "invalid" in r2.json()["detail"].lower()


@pytest.mark.asyncio
async def test_refresh_token_missing_jti_rejected(client: AsyncClient):
    from jose import jwt
    from app.core.config import settings

    # Manually craft a refresh token without a jti claim
    token_without_jti = jwt.encode(
        {"sub": "1", "type": "refresh"},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": token_without_jti})
    assert resp.status_code == 401
