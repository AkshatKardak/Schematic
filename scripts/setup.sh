#!/usr/bin/env bash
# scripts/setup.sh — Automated Unix Setup for Schematic
set -e

echo "──────────────────────────────────────────────────────"
echo "   Schematic — Unix Backend Setup & Initialization"
echo "──────────────────────────────────────────────────────"

# 1. Verify Python Version (>= 3.11)
echo -e "\n[1/6] Verifying Python installation..."
PYTHON_CMD="python3"
if ! command -v python3 &> /dev/null; then
    if command -v python &> /dev/null; then
        PYTHON_CMD="python"
    else
        echo "Error: Python 3 was not found. Please install Python 3.11 or higher."
        exit 1
    fi
fi

PYTHON_VERSION=$($PYTHON_CMD -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
MAJOR=$($PYTHON_CMD -c 'import sys; print(sys.version_info.major)')
MINOR=$($PYTHON_CMD -c 'import sys; print(sys.version_info.minor)')

if [ "$MAJOR" -lt 3 ] || ([ "$MAJOR" -eq 3 ] && [ "$MINOR" -lt 11 ]); then
    echo "Error: Python 3.11+ is required. Detected version: $PYTHON_VERSION"
    exit 1
fi
echo "Found Python $PYTHON_VERSION"

# 2. Target backend directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
cd "$REPO_ROOT/backend"
echo "[2/6] Working directory set to $(pwd)"

# 3. Create virtual environment
echo -e "\n[3/6] Configuring virtual environment (venv)..."
if [ ! -d "venv" ]; then
    $PYTHON_CMD -m venv venv
    echo "Created virtual environment in $(pwd)/venv"
else
    echo "Existing virtual environment found in $(pwd)/venv"
fi

# 4. Activate virtual environment
echo -e "\n[4/6] Activating virtual environment..."
source venv/bin/activate
echo "Virtual environment activated."

# 5. Install dependencies
echo -e "\n[5/6] Upgrading pip and installing requirements..."
python -m pip install --upgrade pip --quiet
python -m pip install -r requirements.txt
echo "Dependencies successfully installed."

# 6. Environment & Database Migrations
echo -e "\n[6/6] Checking environment and running database migrations..."
if [ ! -f ".env" ]; then
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "Created .env from .env.example"
    fi
fi

if alembic upgrade head; then
    echo "Database migrations applied successfully."
else
    echo "Notice: Alembic migrations failed to connect to PostgreSQL. Ensure Postgres is running on port 5432."
    echo "Re-run after starting Postgres: alembic upgrade head"
fi

echo -e "\n──────────────────────────────────────────────────────"
echo " Setup complete! To start the Schematic API server:"
echo "   cd backend"
echo "   source venv/bin/activate"
echo "   python -m uvicorn app.main:app --port 8000 --reload"
echo " Note: Redis is OPTIONAL — Schematic automatically falls back to in-process memory."
echo -e "──────────────────────────────────────────────────────\n"
