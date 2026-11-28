from starlette.requests import Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.config import settings


def get_limiter_key(request: Request) -> str:
    """
    Derives client key for rate limiting.
    Trusts the first hop of X-Forwarded-For only when TRUST_PROXY_HEADERS is explicitly enabled.
    Otherwise falls back strictly to the direct connection remote address.
    """
    if getattr(settings, "TRUST_PROXY_HEADERS", False):
        forwarded = request.headers.get("x-forwarded-for") or request.headers.get("X-Forwarded-For")
        if forwarded:
            first_hop = forwarded.split(",")[0].strip()
            if first_hop:
                return first_hop
    return get_remote_address(request)


limiter = Limiter(key_func=get_limiter_key)
