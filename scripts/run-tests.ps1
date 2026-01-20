# Detect OS
if ($IsWindows) {
    Write-Host "Running on Windows"

    docker-compose -f docker-compose.test.yml up -d
    $env:DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
    Start-Sleep -Seconds 10
    Set-Location server
    npm run db:migrate
    npm run test:integration
    npm run test:unit
    Set-Location ..
    docker-compose -f docker-compose.test.yml down -v --remove-orphans
} else {
    Write-Host "Running on Linux/Mac"

    docker-compose -f docker-compose.test.yml up -d
    $env:DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
    Start-Sleep -Seconds 10
    Set-Location server
    npm run db:migrate
    npm run test:integration
    npm run test:unit
    Set-Location ..
    docker-compose -f docker-compose.test.yml down -v --remove-orphans
}
