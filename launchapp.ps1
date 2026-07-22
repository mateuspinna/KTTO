Write-Host "Iniciando KTTO..." -ForegroundColor Cyan

# Inicia o backend
Write-Host "Iniciando Backend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\KTTO'; dotnet run --launch-profile https"

# Aguarda um pouco para o backend iniciar
Start-Sleep -Seconds 3

# Inicia o frontend
Write-Host "Iniciando Frontend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"

Write-Host "Backend: https://localhost:7076" -ForegroundColor Yellow
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Yellow