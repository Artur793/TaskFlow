#!/bin/bash
# Integrated Test Script for Linux/macOS
# Starts database, runs integration tests, and cleans up

WATCH=false
NO_CLEANUP=false
PATTERN=""

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --watch)
            WATCH=true
            shift
            ;;
        --no-cleanup)
            NO_CLEANUP=true
            shift
            ;;
        --pattern)
            PATTERN="$2"
            shift 2
            ;;
        *)
            shift
            ;;
    esac
done

# Get the workspace root (parent of scripts directory)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$WORKSPACE_ROOT"

echo "=== Backend Integration Tests ==="
echo "Workspace Root: $WORKSPACE_ROOT"
echo "Watch Mode: $WATCH"
echo "No Cleanup: $NO_CLEANUP"
[ -n "$PATTERN" ] && echo "Test Pattern: $PATTERN"
echo ""

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "ERROR: docker-compose is not installed"
    exit 1
fi

# Step 1: Start database
echo "1️⃣  Starting test database..."
docker-compose -f docker-compose.test.yml up -d
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to start database"
    exit 1
fi

# Step 2: Wait for database
echo "2️⃣  Waiting for database to be ready..."
maxAttempts=30
attempt=0

while [ $attempt -lt $maxAttempts ]; do
    if docker-compose -f docker-compose.test.yml exec -T test-db pg_isready -U taskflow_test_user -d taskflow_test &> /dev/null; then
        echo "✅ Database is ready!"
        break
    fi
    
    echo "   Waiting... (attempt $((attempt + 1))/$maxAttempts)"
    sleep 1
    ((attempt++))
done

if [ $attempt -eq $maxAttempts ]; then
    echo "ERROR: Database failed to start within timeout"
    if [ "$NO_CLEANUP" = false ]; then
        echo "Cleaning up containers..."
        docker-compose -f docker-compose.test.yml down &> /dev/null
    fi
    exit 1
fi

# Step 3: Run migrations
echo "3️⃣  Running database migrations..."
export TEST_DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
export DATABASE_URL=$TEST_DATABASE_URL
cd server
npm run db:migrate

if [ $? -ne 0 ]; then
    echo "ERROR: Migrations failed"
    if [ "$NO_CLEANUP" = false ]; then
        echo "Cleaning up containers..."
        cd ..
        docker-compose -f docker-compose.test.yml down &> /dev/null
    fi
    exit 1
fi

# Step 4: Run tests
echo "4️⃣  Running integration tests..."
echo ""

testArgs=("run" "test:integration")
[ "$WATCH" = true ] && testArgs+=("--" "--watch")
[ -n "$PATTERN" ] && testArgs+=("--" "--testNamePattern=$PATTERN")

npm "${testArgs[@]}"
testExitCode=$?

# Go back to workspace root for cleanup
cd ..

# Step 5: Cleanup
if [ "$NO_CLEANUP" = false ]; then
    echo ""
    echo "5️⃣  Cleaning up containers..."
    docker-compose -f docker-compose.test.yml down &> /dev/null
    echo "✅ Cleanup complete"
else
    echo ""
    echo "⏭️  Skipping cleanup (containers still running)"
    echo "To stop containers manually: docker-compose -f docker-compose.test.yml down"
fi

echo ""
if [ $testExitCode -eq 0 ]; then
    echo "✅ All integration tests passed!"
else
    echo "❌ Some tests failed (exit code: $testExitCode)"
fi

exit $testExitCode
