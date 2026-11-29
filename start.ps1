# VaxVerify Launch Script for Windows PowerShell
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "   VaxVerify - Cryptographic Certificate Platform  " -ForegroundColor White
Write-Host "===================================================" -ForegroundColor Cyan

# 1. Seed database & start backend
Write-Host "`n[*] Starting Flask Backend API on http://127.0.0.1:5000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; python seed_data.py; python app.py"

Start-Sleep -Seconds 2

# 2. Start frontend
Write-Host "[*] Starting Vite React Frontend on http://localhost:5173..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"

Write-Host "`n[✔] Both services started in new windows!" -ForegroundColor Green
Write-Host "Open http://localhost:5173 in your browser." -ForegroundColor Yellow
Write-Host "Admin Login: admin / AdminPassword123!" -ForegroundColor Cyan

