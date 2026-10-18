# scripts/setup.ps1 — Automated Windows PowerShell Setup for Schematic
[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

Write-Host "──────────────────────────────────────────────────────" -ForegroundColor Cyan
Write-Host "   Schematic — Windows Backend Setup & Initialization" -ForegroundColor Cyan
Write-Host "──────────────────────────────────────────────────────" -ForegroundColor Cyan

# 1. Verify Python Version (Python >= 3.11 required)
Write-Host "`n[1/6] Verifying Python installation..." -ForegroundColor Yellow
try {
    $pythonVersionOutput = & python --version 2>&1
    Write-Host "Found: $pythonVersionOutput" -ForegroundColor DarkGray
    $versionMatch = [regex]::Match($pythonVersionOutput, 'Python (\d+)\.(\d+)')
    if ($versionMatch.Success) {
        $major = [int]$versionMatch.Groups[1].Value
        $minor = [int]$versionMatch.Groups[2].Value
        if ($major -lt 3 -or ($major -eq 3 -and $minor -lt 11)) {
            Write-Error "Python 3.11+ is required. Detected version: $major.$minor"
            exit 1
        }
    }
} catch {
    Write-Error "Python was not found on PATH. Please install Python 3.11 or higher and add it to your system PATH."
    exit 1
}

# 2. Navigate to backend directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$backendDir = Join-Path $repoRoot "backend"
Set-Location $backendDir
Write-Host "[2/6] Working directory set to: $backendDir" -ForegroundColor DarkGray

# 3. Create Virtual Environment
Write-Host "`n[3/6] Configuring virtual environment (venv)..." -ForegroundColor Yellow
if (-not (Test-Path "venv")) {
    & python -m venv venv
    Write-Host "Created virtual environment in $backendDir\venv" -ForegroundColor Green
} else {
    Write-Host "Existing virtual environment found in $backendDir\venv" -ForegroundColor DarkGray
}

# 4. Activate Virtual Environment
Write-Host "`n[4/6] Activating virtual environment..." -ForegroundColor Yellow
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
$activateScript = Join-Path $backendDir "venv\Scripts\Activate.ps1"
if (Test-Path $activateScript) {
    . $activateScript
    Write-Host "Virtual environment activated." -ForegroundColor Green
} else {
    Write-Error "Could not find $activateScript."
    exit 1
}

# 5. Install Dependencies
Write-Host "`n[5/6] Upgrading pip and installing requirements..." -ForegroundColor Yellow
& python -m pip install --upgrade pip --quiet
& python -m pip install -r requirements.txt
Write-Host "Dependencies successfully installed." -ForegroundColor Green

# 6. Environment & Database Migrations
Write-Host "`n[6/6] Checking environment and running database migrations..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "Created .env from .env.example (defaults to localhost:5432)" -ForegroundColor DarkGray
    }
}

try {
    & alembic upgrade head
    Write-Host "Database migrations applied successfully." -ForegroundColor Green
} catch {
    Write-Warning "Alembic migrations could not connect to PostgreSQL. Ensure your local Postgres is running on port 5432."
    Write-Warning "Command to re-run after starting Postgres: alembic upgrade head"
}

Write-Host "`n──────────────────────────────────────────────────────" -ForegroundColor Cyan
Write-Host " Setup complete! To start the Schematic API server:" -ForegroundColor Green
Write-Host "   cd backend" -ForegroundColor White
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor White
Write-Host "   python -m uvicorn app.main:app --port 8000 --reload" -ForegroundColor White
Write-Host " Note: Redis is OPTIONAL — Schematic automatically falls back to in-process memory." -ForegroundColor DarkGray
Write-Host "──────────────────────────────────────────────────────`n" -ForegroundColor Cyan
