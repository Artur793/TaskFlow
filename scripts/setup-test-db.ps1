# Test Database Setup Script for Windows PowerShell

Write-Host "=== Starting Test Database Setup ===" -ForegroundColor Cyan

# Check if docker-compose is available
if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue)) {
    Write-Host "docker-compose is not installed" -ForegroundColor Red
    exit 1
}

# Start test database
Write-Host "Starting test database..." -ForegroundColor Cyan
docker-compose -f docker-compose.test.yml up -d

# Wait for database to be healthy
Write-Host "Waiting for database to be ready..." -ForegroundColor Cyan
$maxAttempts = 30
$attempt = 0

while ($attempt -lt $maxAttempts) {
    try {
        $output = docker-compose -f docker-compose.test.yml exec -T test-db pg_isready -U taskflow_test_user -d taskflow_test 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Database is ready!" -ForegroundColor Green
            break
        }
    } catch {
        # Continue waiting
    }
    
    Write-Host "Waiting... (attempt $($attempt + 1)/$maxAttempts)" -ForegroundColor Yellow
    Start-Sleep -Seconds 2
    $attempt++
}

if ($attempt -eq $maxAttempts) {
    Write-Host "Database failed to start within timeout" -ForegroundColor Red
    exit 1
}

# Run migrations
Write-Host "Running database migrations..." -ForegroundColor Cyan
$env:DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
Push-Location server
npm run db:migrate
$migrationExitCode = $LASTEXITCODE
Pop-Location

if ($migrationExitCode -ne 0) {
    Write-Host "Migrations failed" -ForegroundColor Red
    exit 1
}

Write-Host "=== Test Database Setup Complete ===" -ForegroundColor Green
Write-Host "Test database is running on localhost:5434" -ForegroundColor Green
Write-Host "Database: taskflow_test" -ForegroundColor Green
Write-Host "User: taskflow_test_user" -ForegroundColor Green
