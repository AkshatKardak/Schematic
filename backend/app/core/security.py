import uuid
import logging
import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from jose import jwt, JWTError
from app.core.config import settings

logger = logging.getLogger(__name__)

# In-memory fallback set for testing/development environments when Redis is unavailable
_in_memory_revoked_jtis: set[str] = set()


def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')


def verify_password(plain: str, hashed: str) -> bool:
    pwd_bytes = plain.encode('utf-8')[:72]
    try:
        return bcrypt.checkpw(pwd_bytes, hashed.encode('utf-8'))
    except Exception:
        return False


def create_access_token(data: dict[str, Any]) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token_jti = str(uuid.uuid4())
    return jwt.encode({**data, "type": "access", "exp": expire, "jti": token_jti}, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(data: dict[str, Any], jti: Optional[str] = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    token_jti = jti or str(uuid.uuid4())
    return jwt.encode({**data, "type": "refresh", "jti": token_jti, "exp": expire}, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError as exc:
        raise ValueError("Invalid token") from exc


def decode_access_token(token: str) -> dict[str, Any]:
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise ValueError("Invalid token type: expected access token")
    return payload


def decode_refresh_token(token: str) -> dict[str, Any]:
    payload = decode_token(token)
    if payload.get("type") != "refresh":
        raise ValueError("Invalid token type: expected refresh token")
    return payload


async def is_refresh_token_revoked(jti: str) -> bool:
    """Checks whether a refresh token's jti has been marked as revoked in Redis or in-memory fallback."""
    if not jti:
        return True
    if jti in _in_memory_revoked_jtis:
        return True

    redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
    try:
        import redis.asyncio as aioredis
        client = aioredis.from_url(redis_url, socket_connect_timeout=0.5)
        try:
            val = await client.get(f"refresh:revoked:{jti}")
            return val is not None
        finally:
            await client.aclose()
    except Exception as exc:
        logger.debug("Redis unavailable for revoke check (%s); using in-memory set", exc)
        return False


async def revoke_refresh_token(jti: str) -> None:
    """Marks a refresh token's jti as revoked in Redis (with TTL) and in-memory set."""
    if not jti:
        return
    _in_memory_revoked_jtis.add(jti)

    redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
    try:
        import redis.asyncio as aioredis
        client = aioredis.from_url(redis_url, socket_connect_timeout=0.5)
        try:
            ttl_seconds = settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
            await client.set(f"refresh:revoked:{jti}", "1", ex=ttl_seconds)
        finally:
            await client.aclose()
    except Exception as exc:
        logger.debug("Redis unavailable to record token revocation (%s); recorded in-memory", exc)
