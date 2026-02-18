# =============================================================================
# Stop All Services Script
# National Land Registry Demo
# =============================================================================

Write-Host "`nStopping all services..." -ForegroundColor Yellow

# Stop all background jobs
Get-Job | Stop-Job
Get-Job | Remove-Job

# Kill processes on our ports
$ports = @(8545, 4000, 8001, 3000, 5173)
foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    foreach ($conn in $connections) {
        try {
            Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
            Write-Host "✓ Stopped process on port $port" -ForegroundColor Green
        } catch {
            # Ignore errors
        }
    }
}

Write-Host "`n✓ All services stopped`n" -ForegroundColor Green
