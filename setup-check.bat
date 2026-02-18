@echo off
REM =============================================================================
REM National Land Registry - Quick Start Script (Windows)
REM =============================================================================
REM This script helps check prerequisites and start all services.
REM You'll still need to run each service in a separate terminal.
REM =============================================================================

echo.
echo =========================================================================
echo  NATIONAL LAND REGISTRY - Setup Check
echo =========================================================================
echo.

REM Check Node.js
echo [1/5] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install from https://nodejs.org/
    pause
    exit /b 1
)
node --version
echo [OK] Node.js installed
echo.

REM Check Python
echo [2/5] Checking Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Please install from https://www.python.org/
    pause
    exit /b 1
)
python --version
echo [OK] Python installed
echo.

REM Check MongoDB (optional - can use Atlas)
echo [3/5] Checking MongoDB...
mongod --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] MongoDB not found locally. You can use MongoDB Atlas instead.
    echo           Update MONGO_URI in .env file.
) else (
    mongod --version
    echo [OK] MongoDB installed
)
echo.

REM Check .env file
echo [4/5] Checking .env file...
if not exist ".env" (
    echo [WARNING] .env file not found. Copying from .env.example...
    copy .env.example .env >nul
    echo [ACTION REQUIRED] Please edit .env and set your MONGO_URI if needed.
    echo.
    pause
) else (
    echo [OK] .env file exists
)
echo.

REM Check if dependencies are installed
echo [5/5] Checking dependencies...
if not exist "node_modules" (
    echo [WARNING] Root dependencies not installed.
    echo           Run: npm install
)
if not exist "backend\node_modules" (
    echo [WARNING] Backend dependencies not installed.
    echo           Run: cd backend ^&^& npm install ^&^& cd ..
)
if not exist "frontend\node_modules" (
    echo [WARNING] Frontend dependencies not installed.
    echo           Run: cd frontend ^&^& npm install ^&^& cd ..
)
echo.

echo =========================================================================
echo  NEXT STEPS - Run these commands in SEPARATE terminals:
echo =========================================================================
echo.
echo Terminal 1: npx hardhat node
echo Terminal 2: npx hardhat run scripts/deploy.js --network localhost
echo Terminal 3: cd python-service ^&^& uvicorn app:app --reload --port 8001
echo Terminal 4: cd backend ^&^& npm run dev
echo Terminal 5: cd backend ^&^& node scripts/seedAdmin.js
echo Terminal 6: cd frontend ^&^& npm run dev
echo.
echo Then open: http://localhost:3000
echo.
echo Demo Credentials:
echo   Super Admin: superadmin@gov.in / SuperAdmin@123
echo   Registrar:   registrar@gov.in / Registrar@123
echo   Citizen:     citizen@example.com / Citizen@123
echo.
echo =========================================================================
pause
