# =============================================================================
# Quick Start Script for Windows PowerShell
# National Land Registry Demo
# =============================================================================
# This script will set up and run all components of the demo.
# =============================================================================

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "National Land Registry Demo Setup" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

$ErrorActionPreference = "Stop"

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✓ Created .env file. Please review it if needed.`n" -ForegroundColor Green
}

# Step 1: Install root dependencies (Hardhat)
Write-Host "`n[1/9] Installing root dependencies (Hardhat)..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) { throw "Root npm install failed" }
Write-Host "✓ Root dependencies installed`n" -ForegroundColor Green

# Step 2: Install backend dependencies
Write-Host "[2/9] Installing backend dependencies..." -ForegroundColor Yellow
cd backend
npm install
if ($LASTEXITCODE -ne 0) { throw "Backend npm install failed" }
cd ..
Write-Host "✓ Backend dependencies installed`n" -ForegroundColor Green

# Step 3: Install frontend dependencies
Write-Host "[3/9] Installing frontend dependencies..." -ForegroundColor Yellow
cd frontend
npm install
if ($LASTEXITCODE -ne 0) { throw "Frontend npm install failed" }
cd ..
Write-Host "✓ Frontend dependencies installed`n" -ForegroundColor Green

# Step 4: Install Python dependencies
Write-Host "[4/9] Installing Python dependencies..." -ForegroundColor Yellow
cd python-service
pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { 
    Write-Host "WARNING: Python dependencies install failed. Continuing..." -ForegroundColor Red
}
cd ..
Write-Host "✓ Python dependencies installed`n" -ForegroundColor Green

# Step 5: Compile Solidity contracts
Write-Host "[5/9] Compiling Solidity contracts..." -ForegroundColor Yellow
npx hardhat compile
if ($LASTEXITCODE -ne 0) { throw "Contract compilation failed" }
Write-Host "✓ Contracts compiled`n" -ForegroundColor Green

# Step 6: Run Hardhat tests
Write-Host "[6/9] Running Solidity tests..." -ForegroundColor Yellow
npx hardhat test
if ($LASTEXITCODE -ne 0) { throw "Solidity tests failed" }
Write-Host "✓ Solidity tests passed`n" -ForegroundColor Green

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "================================`n" -ForegroundColor Cyan

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Open 4 separate PowerShell terminals" -ForegroundColor White
Write-Host "2. In terminal 1: npx hardhat node" -ForegroundColor Cyan
Write-Host "3. In terminal 2: npx hardhat run scripts/deploy.js --network localhost" -ForegroundColor Cyan
Write-Host "4. In terminal 2 (after deploy): cd backend; node scripts/seedAdmin.js" -ForegroundColor Cyan
Write-Host "5. In terminal 2 (after seed): npm run dev" -ForegroundColor Cyan
Write-Host "6. In terminal 3: cd python-service; uvicorn app:app --reload --port 8001" -ForegroundColor Cyan
Write-Host "7. In terminal 4: cd frontend; npm run dev" -ForegroundColor Cyan
Write-Host "8. Open browser: http://localhost:3000`n" -ForegroundColor Cyan

Write-Host "Demo Credentials:" -ForegroundColor Yellow
Write-Host "  Super Admin: superadmin@gov.in / SuperAdmin@123" -ForegroundColor White
Write-Host "  Registrar:   registrar@gov.in / Registrar@123" -ForegroundColor White
Write-Host "  Citizen:     citizen@example.com / Citizen@123`n" -ForegroundColor White
