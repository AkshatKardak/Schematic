import os
import re
from pathlib import Path
import pytest
from app.services.ai.providers import GroqProvider, GeminiProvider


def get_repo_root() -> Path:
    # backend/tests -> backend -> product root
    return Path(__file__).resolve().parent.parent.parent


def test_groq_provider_docstring_and_types():
    """Verify GroqProvider docstring does not use 'OpenAI-compatible' and uses native terminology."""
    doc = GroqProvider.__doc__ or ""
    assert "OpenAI-compatible" not in doc, "GroqProvider docstring should not reference 'OpenAI-compatible'"
    assert "native chat-completions" in doc.lower() or "groq" in doc.lower()


def test_no_openai_in_dependencies_and_config():
    repo_root = get_repo_root()

    # 1. Check requirements.txt
    req_path = repo_root / "backend" / "requirements.txt"
    if req_path.exists():
        content = req_path.read_text(encoding="utf-8")
        assert not re.search(r"^\s*openai\b", content, re.IGNORECASE | re.MULTILINE), (
            "Found 'openai' dependency in backend/requirements.txt"
        )

    # 2. Check package.json
    pkg_path = repo_root / "frontend" / "package.json"
    if pkg_path.exists():
        content = pkg_path.read_text(encoding="utf-8")
        assert '"openai"' not in content.lower(), "Found 'openai' dependency in frontend/package.json"

    # 3. Check .env.example (allow open-weights Groq/OpenRouter model IDs like openai/gpt-oss-120b, ban OPENAI_* keys)
    env_path = repo_root / "backend" / ".env.example"
    if env_path.exists():
        content = env_path.read_text(encoding="utf-8")
        filtered = "\n".join(
            line for line in content.splitlines()
            if "openai/gpt-oss-120b" not in line.lower()
        )
        assert "openai" not in filtered.lower(), "Found 'openai' reference in backend/.env.example"

    # 4. Check config.py
    from app.core import config
    config_source = Path(config.__file__).read_text(encoding="utf-8")
    assert not re.search(r"\bOPENAI_API_KEY\b", config_source, re.IGNORECASE), (
        "Found OPENAI_API_KEY in app/core/config.py"
    )


def test_repo_has_no_openai_references():
    """Grep repository for 'openai' (case-insensitive, excluding the groq.com URL and module policy comment)."""
    repo_root = get_repo_root()
    allowed_extensions = {".py", ".ts", ".tsx", ".js", ".jsx", ".json", ".md", ".yml", ".yaml", ".env"}
    excluded_dirs = {".git", "node_modules", ".venv", "venv", "__pycache__", "dist", "build", ".pytest_cache"}

    violations = []

    for root, dirs, files in os.walk(repo_root):
        dirs[:] = [d for d in dirs if d not in excluded_dirs]
        for f in files:
            file_path = Path(root) / f
            if file_path.suffix.lower() not in allowed_extensions:
                continue

            rel_path = file_path.relative_to(repo_root).as_posix()

            # Ignore this test file itself
            if "test_no_openai_guard.py" in rel_path:
                continue

            try:
                text = file_path.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue

            for line_idx, line in enumerate(text.splitlines(), start=1):
                if "openai" in line.lower():
                    # Permitted exceptions:
                    # 1. Groq's public REST URL: https://api.groq.com/openai/v1/...
                    if "api.groq.com/openai" in line:
                        continue
                    # 2. Module policy statement in providers.py stating no OpenAI SDK/keys are used
                    if rel_path == "backend/app/services/ai/providers.py" and (
                        "no openai" in line.lower()
                    ):
                        continue
                    # 3. Groq open-weights model identifier (openai/gpt-oss-120b)
                    if "openai/gpt-oss-" in line.lower():
                        continue

                    violations.append(f"{rel_path}:{line_idx} -> {line.strip()}")

    assert not violations, f"Forbidden 'openai' references detected:\n" + "\n".join(violations)
