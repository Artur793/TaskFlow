# Test Database Teardown Script for Windows PowerShell

Write-Host "=== Stopping Test Database ===" -ForegroundColor Cyan

# Check if docker-compose is available
if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue)) {
    Write-Host "docker-compose is not installed" -ForegroundColor Red
    exit 1
}

# Check if containers are running
$containers = docker-compose -f docker-compose.test.yml ps 2>&1
if ($containers -match "taskflow-test-db") {
    Write-Host "Stopping test database..." -ForegroundColor Cyan
    docker-compose -f docker-compose.test.yml stop
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Test database stopped successfully" -ForegroundColor Green
    } else {
        Write-Host "Failed to stop test database" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Test database is not running" -ForegroundColor Yellow
}

Write-Host "Removing test database containers..." -ForegroundColor Cyan
docker-compose -f docker-compose.test.yml down

if ($LASTEXITCODE -eq 0) {
    Write-Host "Test database containers removed" -ForegroundColor Green
} else {
    Write-Host "Failed to remove test database containers" -ForegroundColor Red
    exit 1
}

Write-Host "=== Test Database Teardown Complete ===" -ForegroundColor Green
