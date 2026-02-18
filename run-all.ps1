# =============================================================================
# Run All Services Script
# National Land Registry Demo
# =============================================================================
# This script starts all services in background jobs
# =============================================================================

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "Starting National Land Registry" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

$ErrorActionPreference = "Continue"

# Check if setup was run
if (-not (Test-Path "node_modules")) {
    Write-Host "Please run setup.ps1 first!`n" -ForegroundColor Red
    exit 1
}

# Kill existing processes on ports (if any)
Write-Host "Cleaning up existing processes..." -ForegroundColor Yellow
Get-NetTCPConnection -LocalPort 8545,4000,8001,3000 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Seconds 2

# Start Hardhat node
Write-Host "`n[1/5] Starting Hardhat node on port 8545..." -ForegroundColor Yellow
$hardhat = Start-Job -ScriptBlock { 
    cd $using:PWD
    npx hardhat node 
}
Start-Sleep -Seconds 5
Write-Host "✓ Hardhat node started (Job ID: $($hardhat.Id))`n" -ForegroundColor Green

# Deploy contracts
Write-Host "[2/5] Deploying smart contracts..." -ForegroundColor Yellow
npx hardhat run scripts/deploy.js --network localhost
if ($LASTEXITCODE -ne 0) { 
    Write-Host "ERROR: Contract deployment failed!`n" -ForegroundColor Red
    Stop-Job -Job $hardhat
    exit 1
}
Write-Host "✓ Contracts deployed`n" -ForegroundColor Green

# Seed database
Write-Host "[3/5] Seeding database..." -ForegroundColor Yellow
cd backend
node scripts/seedAdmin.js
if ($LASTEXITCODE -ne 0) { 
    Write-Host "ERROR: Database seeding failed!`n" -ForegroundColor Red
    cd ..
    Stop-Job -Job $hardhat
    exit 1
}
cd ..
Write-Host "✓ Database seeded`n" -ForegroundColor Green

# Start Python service
Write-Host "[4/5] Starting Python service on port 8001..." -ForegroundColor Yellow
$python = Start-Job -ScriptBlock {
    cd $using:PWD/python-service
    uvicorn app:app --host 127.0.0.1 --port 8001
}
Start-Sleep -Seconds 3
Write-Host "✓ Python service started (Job ID: $($python.Id))`n" -ForegroundColor Green

# Start backend
Write-Host "[5/5] Starting backend on port 4000..." -ForegroundColor Yellow
$backend = Start-Job -ScriptBlock {
    cd $using:PWD/backend
    npm run dev
}
Start-Sleep -Seconds 5
Write-Host "✓ Backend started (Job ID: $($backend.Id))`n" -ForegroundColor Green

# Start frontend
Write-Host "[6/6] Starting frontend on port 3000..." -ForegroundColor Yellow
$frontend = Start-Job -ScriptBlock {
    cd $using:PWD/frontend
    npm run dev
}
Start-Sleep -Seconds 3
Write-Host "✓ Frontend started (Job ID: $($frontend.Id))`n" -ForegroundColor Green

Write-Host "`n================================" -ForegroundColor Green
Write-Host "🚀 All Services Running!" -ForegroundColor Green
Write-Host "================================`n" -ForegroundColor Green

Write-Host "Access the application:" -ForegroundColor Yellow
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Backend:  http://localhost:4000/health" -ForegroundColor Cyan
Write-Host "  Python:   http://127.0.0.1:8001/health" -ForegroundColor Cyan
Write-Host "  Hardhat:  http://127.0.0.1:8545`n" -ForegroundColor Cyan

Write-Host "Demo Credentials:" -ForegroundColor Yellow
Write-Host "  Super Admin: superadmin@gov.in / SuperAdmin@123" -ForegroundColor White
Write-Host "  Registrar:   registrar@gov.in / Registrar@123" -ForegroundColor White
Write-Host "  Citizen:     citizen@example.com / Citizen@123`n" -ForegroundColor White

Write-Host "Job IDs for monitoring:" -ForegroundColor Yellow
Write-Host "  Hardhat:  $($hardhat.Id)" -ForegroundColor White
Write-Host "  Python:   $($python.Id)" -ForegroundColor White
Write-Host "  Backend:  $($backend.Id)" -ForegroundColor White
Write-Host "  Frontend: $($frontend.Id)`n" -ForegroundColor White

Write-Host "Commands:" -ForegroundColor Yellow
Write-Host "  View job output:  Receive-Job -Id <JobID> -Keep" -ForegroundColor White
Write-Host "  Stop all:         Get-Job | Stop-Job; Get-Job | Remove-Job" -ForegroundColor White
Write-Host "  Or run:           .\stop-all.ps1`n" -ForegroundColor White

# Keep script running
Write-Host "Press Ctrl+C to view logs, or close window to keep services running.`n" -ForegroundColor Yellow
Write-Host "Monitoring services... (press Ctrl+C twice to exit)`n" -ForegroundColor Gray

try {
    while ($true) {
        Start-Sleep -Seconds 10
        $jobs = Get-Job
        $running = ($jobs | Where-Object { $_.State -eq 'Running' }).Count
        $failed = ($jobs | Where-Object { $_.State -eq 'Failed' }).Count
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Services: $running running, $failed failed" -ForegroundColor Gray
    }
} finally {
    Write-Host "`nServices are still running in background. Run .\stop-all.ps1 to stop them.`n" -ForegroundColor Yellow
}
