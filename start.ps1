Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting SNPSU CampusAI Fullstack (Backend + Frontend)..." -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev"

Write-Host "`nBoth servers started in separate windows!" -ForegroundColor Green
Write-Host "• Backend API:  http://127.0.0.1:8000" -ForegroundColor White
Write-Host "• Frontend Web: http://localhost:5173" -ForegroundColor White
