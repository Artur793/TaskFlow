# Integrated Test Script for Windows PowerShell
# Starts database, runs integration tests, and cleans up

param(
    [switch]$Watch = $false,
    [switch]$NoCleanup = $false,
    [string]$Pattern = $null
)

# Get the workspace root (parent of scripts directory)
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Split-Path -Parent $scriptDir

Write-Host "=== Backend Integration Tests ===" -ForegroundColor Cyan
Write-Host "Workspace Root: $workspaceRoot" -ForegroundColor Gray
Write-Host "Watch Mode: $Watch" -ForegroundColor Gray
Write-Host "No Cleanup: $NoCleanup" -ForegroundColor Gray
if ($Pattern) { Write-Host "Test Pattern: $Pattern" -ForegroundColor Gray }
Write-Host ""

# Change to workspace root
Push-Location $workspaceRoot

# Check if docker-compose is available
if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: docker-compose is not installed" -ForegroundColor Red
    Pop-Location
    exit 1
}

# Step 1: Start database
Write-Host "1️⃣  Starting test database..." -ForegroundColor Cyan
docker-compose -f docker-compose.test.yml up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Failed to start database" -ForegroundColor Red
    Pop-Location
    exit 1
}

# Step 2: Wait for database
Write-Host "2️⃣  Waiting for database to be ready..." -ForegroundColor Cyan
$maxAttempts = 30
$attempt = 0

while ($attempt -lt $maxAttempts) {
    try {
        docker-compose -f docker-compose.test.yml exec -T test-db pg_isready -U taskflow_test_user -d taskflow_test 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Database is ready!" -ForegroundColor Green
            break
        }
    } catch {
        # Continue waiting
    }
    
    Write-Host "   Waiting... (attempt $($attempt + 1)/$maxAttempts)" -ForegroundColor Yellow
    Start-Sleep -Seconds 1
    $attempt++
}

if ($attempt -eq $maxAttempts) {
    Write-Host "ERROR: Database failed to start within timeout" -ForegroundColor Red
    if (-not $NoCleanup) {
        Write-Host "Cleaning up containers..." -ForegroundColor Yellow
        docker-compose -f docker-compose.test.yml down 2>&1 | Out-Null
    }
    Pop-Location
    exit 1
}

# Step 3: Run migrations
Write-Host "3️⃣  Running database migrations..." -ForegroundColor Cyan
$env:TEST_DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
cd server
npm run db:migrate

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Migrations failed" -ForegroundColor Red
    if (-not $NoCleanup) {
        Write-Host "Cleaning up containers..." -ForegroundColor Yellow
        cd ..
        docker-compose -f docker-compose.test.yml down 2>&1 | Out-Null
    }
    Pop-Location
    exit 1
}

# Step 4: Run tests
Write-Host "4️⃣  Running integration tests..." -ForegroundColor Cyan
Write-Host ""

$testArgs = @("run", "test:integration")
if ($Watch) { $testArgs += "--watch" }
if ($Pattern) { $testArgs += "--testNamePattern=$Pattern" }

& npm @testArgs
$testExitCode = $LASTEXITCODE

# Go back to workspace root for cleanup
cd ..

# Step 5: Cleanup
if (-not $NoCleanup) {
    Write-Host ""
    Write-Host "5️⃣  Cleaning up containers..." -ForegroundColor Cyan
    docker-compose -f docker-compose.test.yml down 2>&1 | Out-Null
    Write-Host "✅ Cleanup complete" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "⏭️  Skipping cleanup (containers still running)" -ForegroundColor Yellow
    Write-Host "To stop containers manually: docker-compose -f docker-compose.test.yml down" -ForegroundColor Gray
}

Write-Host ""
if ($testExitCode -eq 0) {
    Write-Host "✅ All integration tests passed!" -ForegroundColor Green
} else {
    Write-Host "❌ Some tests failed (exit code: $testExitCode)" -ForegroundColor Red
}

Pop-Location
exit $testExitCode
