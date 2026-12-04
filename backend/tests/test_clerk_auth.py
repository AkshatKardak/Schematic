import pytest
import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.models.user import User
from app.core.security import create_access_token


def _generate_rsa_pair() -> tuple[str, str]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    priv_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    ).decode("utf-8")
    pub_pem = private_key.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")
    return priv_pem, pub_pem


@pytest.mark.asyncio
async def test_clerk_token_provisions_and_mirrors_user(client: AsyncClient, db: AsyncSession, monkeypatch):
    priv_pem, pub_pem = _generate_rsa_pair()
    monkeypatch.setattr(settings, "CLERK_JWT_KEY", pub_pem)

    clerk_token = jwt.encode(
        {
            "sub": "user_2testclerk12345",
            "email": "clerk_architect@schematic.dev",
            "name": "Clerk Architect",
            "iss": "https://clerk.schematic.dev",
        },
        priv_pem,
        algorithm="RS256",
        headers={"kid": "test-kid"},
    )

    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {clerk_token}"},
    )
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_forged_clerk_token_returns_401_without_keys(client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "CLERK_JWT_KEY", "")
    monkeypatch.setattr(settings, "CLERK_SECRET_KEY", "")

    forged_token = jwt.encode(
        {
            "sub": "user_forged",
            "email": "forged@example.com",
            "iss": "https://clerk.forged.dev",
        },
        "bogus-signature-secret",
        algorithm="HS256",
    )

    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {forged_token}"},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_forged_clerk_token_returns_401_with_key_mismatch(client: AsyncClient, monkeypatch):
    _, pub_pem = _generate_rsa_pair()
    other_priv_pem, _ = _generate_rsa_pair()
    monkeypatch.setattr(settings, "CLERK_JWT_KEY", pub_pem)
    monkeypatch.setattr(settings, "CLERK_SECRET_KEY", "")

    forged_token = jwt.encode(
        {"sub": "user_forged", "iss": "https://clerk.schematic.dev"},
        other_priv_pem,
        algorithm="RS256",
    )

    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {forged_token}"},
    )
    assert response.status_code == 401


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
