# Run all tests with test database setup
Write-Host "Starting test database..." -ForegroundColor Cyan
$workspaceRoot = Split-Path -Parent $PSScriptRoot
docker-compose -f "$workspaceRoot\docker-compose.test.yml" up -d

Write-Host "Waiting for database to be ready..." -ForegroundColor Cyan
Start-Sleep -Seconds 15

$env:DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
$env:TEST_DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"

Write-Host "Running database migrations..." -ForegroundColor Cyan
Set-Location "$workspaceRoot\server"
npm run db:migrate

Write-Host "Running integration tests..." -ForegroundColor Green
npm run test:integration

Write-Host "Running unit tests..." -ForegroundColor Green
npm run test:unit

Set-Location $workspaceRoot

Write-Host "Running frontend tests..." -ForegroundColor Green
Set-Location "$workspaceRoot\client"
npm run test

Set-Location $workspaceRoot

Write-Host "Cleaning up test database..." -ForegroundColor Cyan
docker-compose -f "$workspaceRoot\docker-compose.test.yml" down -v --remove-orphans

Write-Host "Tests complete!" -ForegroundColor Green
