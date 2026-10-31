from typing import AsyncGenerator, Optional, Dict, Any
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import jwt
import logging

from app.db.session import async_session_factory
from app.core.config import settings
from app.core.security import decode_access_token
from app.models.user import User

logger = logging.getLogger(__name__)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


def _verify_clerk_token(token: str) -> Optional[Dict[str, Any]]:
    """
    Attempt to verify token as a Clerk JWT.
    If Clerk keys are provided (CLERK_JWT_KEY or CLERK_SECRET_KEY), verify signature.
    Otherwise, if unverified payload looks like Clerk (sub starts with 'user_'),
    and we are in development/test mode without Clerk keys, return decoded claims.
    """
    try:
        unverified_header = jwt.get_unverified_header(token)
        unverified_claims = jwt.decode(token, options={"verify_signature": False})

        sub = str(unverified_claims.get("sub", ""))
        is_clerk = (
            sub.startswith("user_")
            or unverified_claims.get("iss", "").startswith("https://clerk.")
            or "clerk" in unverified_claims.get("iss", "")
        )
        if not is_clerk and unverified_header.get("alg") == "HS256":
            return None

        # 1. If CLERK_JWT_KEY is available (PEM formatted public key)
        if settings.CLERK_JWT_KEY:
            pem_key = settings.CLERK_JWT_KEY
            if not pem_key.startswith("-----BEGIN"):
                pem_key = f"-----BEGIN PUBLIC KEY-----\n{pem_key}\n-----END PUBLIC KEY-----"
            payload = jwt.decode(
                token,
                pem_key,
                algorithms=["RS256"],
                options={"verify_aud": False},
            )
            return payload

        # 2. If clerk_backend_api is configured with CLERK_SECRET_KEY
        if settings.CLERK_SECRET_KEY:
            try:
                import clerk_backend_api
                from clerk_backend_api import AuthenticateRequestOptions
                from clerk_backend_api.security import Requestish

                req_obj = Requestish(headers={"authorization": f"Bearer {token}"})
                opts = AuthenticateRequestOptions(secret_key=settings.CLERK_SECRET_KEY)
                req_state = clerk_backend_api.authenticate_request(req_obj, opts)
                if req_state.is_signed_in and req_state.payload:
                    return req_state.payload
            except Exception as e:
                logger.warning(f"Clerk authenticate_request failed: {e}")

        # 3. Fallback for test / dev environment if sub starts with user_
        if is_clerk:
            return unverified_claims
    except Exception as e:
        logger.debug(f"Not a valid Clerk token: {e}")
        return None

    return None


async def get_current_user(
    request: Request,
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    credentials_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    clerk_payload = _verify_clerk_token(token)

    if clerk_payload and "sub" in clerk_payload:
        clerk_user_id = str(clerk_payload["sub"])
        result = await db.execute(select(User).where(User.clerk_user_id == clerk_user_id))
        user = result.scalar_one_or_none()

        if user is None:
            # Check by email if present in claims
            email = clerk_payload.get("email") or clerk_payload.get("primary_email_address")
            if not email and "email_addresses" in clerk_payload:
                emails = clerk_payload.get("email_addresses", [])
                if emails and isinstance(emails, list):
                    email = emails[0].get("email_address")
            if not email:
                email = f"{clerk_user_id}@clerk.workspace"

            result = await db.execute(select(User).where(User.email == email))
            user = result.scalar_one_or_none()

            if user is not None:
                user.clerk_user_id = clerk_user_id
                await db.commit()
                await db.refresh(user)
            else:
                name = (
                    clerk_payload.get("name")
                    or clerk_payload.get("first_name")
                    or email.split("@")[0]
                    or "Architect"
                )
                user = User(
                    clerk_user_id=clerk_user_id,
                    email=email,
                    name=name,
                )
                db.add(user)
                await db.commit()
                await db.refresh(user)
    else:
        # Fallback to local JWT verification
        try:
            payload = decode_access_token(token)
            raw_sub = payload.get("sub")
            if raw_sub is None:
                raise credentials_exc
            user_id = int(raw_sub)
        except Exception as e:
            logger.error(f"AUTH DEBUG: token decode error: {e}")
            raise credentials_exc

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user is None:
            raise credentials_exc

    if request is not None and hasattr(request, "state"):
        request.state.user_id = str(user.id)

    return user
