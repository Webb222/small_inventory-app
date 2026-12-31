# PowerShell Script to Fix Port 8000 Issue
# Checks if port 8000 is blocked and tries to free it

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "Port 8000 Diagnostic & Fix Tool" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""

# Check if port 8000 is in use
Write-Host "1. Checking if port 8000 is in use..." -ForegroundColor Yellow
$port8000 = netstat -ano | Select-String ":8000"

if ($port8000) {
    Write-Host "   Port 8000 IS IN USE:" -ForegroundColor Red
    Write-Host $port8000
    Write-Host ""
    
    # Extract PIDs
    $pids = $port8000 | ForEach-Object {
        if ($_ -match '\s+(\d+)\s*$') {
            $matches[1]
        }
    } | Select-Object -Unique
    
    Write-Host "   Process IDs using port 8000:" -ForegroundColor Yellow
    foreach ($pid in $pids) {
        $process = Get-Process -Id $pid -ErrorAction SilentlyContinue
        if ($process) {
            Write-Host "   - PID: $pid | Name: $($process.Name) | Path: $($process.Path)" -ForegroundColor White
        } else {
            Write-Host "   - PID: $pid | (System process)" -ForegroundColor White
        }
    }
    
    Write-Host ""
    $response = Read-Host "Do you want to kill these processes? (y/n)"
    
    if ($response -eq "y" -or $response -eq "Y") {
        foreach ($pid in $pids) {
            try {
                Stop-Process -Id $pid -Force -ErrorAction Stop
                Write-Host "   Killed process $pid" -ForegroundColor Green
            } catch {
                Write-Host "   Failed to kill process $pid (may need admin rights)" -ForegroundColor Red
            }
        }
        Write-Host ""
        Write-Host "Port 8000 should now be free!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "Starting server on alternative port 8001..." -ForegroundColor Yellow
        Write-Host ""
        Write-Host "IMPORTANT: Update your frontend to use http://127.0.0.1:8001" -ForegroundColor Red
        Write-Host ""
        Start-Sleep -Seconds 2
        uvicorn main:app --reload --port 8001
        exit
    }
} else {
    Write-Host "   Port 8000 is FREE" -ForegroundColor Green
}

Write-Host ""
Write-Host "2. Starting backend server..." -ForegroundColor Yellow
Write-Host ""

# Start the server
uvicorn main:app --reload --port 8000
