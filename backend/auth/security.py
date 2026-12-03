import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from jose import jwt

SECRET_KEY = os.getenv("SECRET_KEY", "drishti-ai-secret-change-me")
ALGORITHM = "HS256"
ITERATIONS = 200_000


def hash_password(password: str) -> str:
    """PBKDF2-SHA256 (standard library only - no passlib/bcrypt version issues)."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), ITERATIONS
    ).hex()
    return f"pbkdf2_sha256${ITERATIONS}${salt}${digest}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        scheme, iters, salt, digest = hashed_password.split("$")
        if scheme != "pbkdf2_sha256":
            return False
        check = hashlib.pbkdf2_hmac(
            "sha256", plain_password.encode(), bytes.fromhex(salt), int(iters)
        ).hex()
        return hmac.compare_digest(check, digest)
    except Exception:
        return False


def create_token(username: str, role: str) -> str:
    payload = {
        "sub": username,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
