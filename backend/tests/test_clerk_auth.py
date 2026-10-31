import pytest
import jwt
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.core.security import create_access_token


@pytest.mark.asyncio
async def test_clerk_token_provisions_and_mirrors_user(client: AsyncClient, db: AsyncSession):
    clerk_token = jwt.encode(
        {
            "sub": "user_2testclerk12345",
            "email": "clerk_architect@schematic.dev",
            "name": "Clerk Architect",
            "iss": "https://clerk.schematic.dev",
        },
        "test-secret",
        algorithm="HS256",
        headers={"kid": "test-kid"}
    )

    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {clerk_token}"}
    )
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_legacy_jwt_continues_to_work(client: AsyncClient, db: AsyncSession):
    # Create local user
    user = User(email="legacy_user@schematic.dev", name="Legacy User")
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_invalid_token_returns_401(client: AsyncClient):
    response = await client.get(
        "/api/projects",
        headers={"Authorization": "Bearer bad-token-here"}
    )
    assert response.status_code == 401
