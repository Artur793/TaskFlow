# Testing Guide

## Quick Start

### Windows PowerShell
```powershell
docker-compose -f docker-compose.test.yml up -d
$env:DATABASE_URL = "postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
Start-Sleep -Seconds 10
cd server
npm run db:migrate
npm run test:integration
cd ..
docker-compose -f docker-compose.test.yml down
```

### Linux/Mac/WSL
```bash
docker-compose -f docker-compose.test.yml up -d
export DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
sleep 10
cd server
npm run db:migrate
npm run test:integration
cd ..
docker-compose -f docker-compose.test.yml down
```

## NPM Commands (run from `server/` directory)

```bash
npm run test:integration          # Run integration tests
npm run test:integration:watch    # Run with file watch
npm run test:unit               # Run unit tests
npm run test:unit:watch         # Run with file watch
npm test                        # Run all tests
npm run test:watch              # All tests with watch
```

## Database

| Property | Value |
|----------|-------|
| **Host** | localhost |
| **Port** | 5434 |
| **Database** | taskflow_test |
| **User** | taskflow_test_user |
| **Password** | taskflow_test_pass |
| **Connection String** | postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test |

## Files Created

### Configuration
- `docker-compose.test.yml` - Test database container
- `server/.env.test` - Environment variables
- `server/package.json` - Updated with npm test scripts

### Scripts
- `scripts/setup-test-db.ps1` - Windows setup (starts DB & runs migrations)
- `scripts/setup-test-db.sh` - Linux/Mac setup
- `scripts/teardown-test-db.ps1` - Windows cleanup
- `scripts/teardown-test-db.sh` - Linux/Mac cleanup

### Tests
- `server/test/integration/project.repository.spec.ts` (850+ lines, 57+ test cases)
  - Tests 9 methods: getAllProjects, getProjectById, getProjectsByUserId, getProjectAuthor, getUsersForProject, isUserMemberOrOwner, create_Project, update_Project, delete_Project

## Using Scripts

### Windows
```powershell
# Setup
& .\scripts\setup-test-db.ps1

# Run tests
cd server
npm run test:integration
cd ..

# Cleanup
& .\scripts\teardown-test-db.ps1
```

### Linux/Mac
```bash
# Setup
chmod +x scripts/setup-test-db.sh
./scripts/setup-test-db.sh

# Run tests
cd server
npm run test:integration
cd ..

# Cleanup
./scripts/teardown-test-db.sh
```

## Verify Database

```bash
# Check if database is running
docker-compose -f docker-compose.test.yml ps

# View logs
docker-compose -f docker-compose.test.yml logs -f test-db

# Connect directly
docker-compose -f docker-compose.test.yml exec test-db psql -U taskflow_test_user -d taskflow_test
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | Ensure Docker is running, wait 10-15s for DB to start |
| Port 5434 in use | Change port in `docker-compose.test.yml` |
| Migrations failed | Verify DATABASE_URL env var is set correctly |
| Permission denied (scripts) | Run `chmod +x scripts/setup-test-db.sh` first |
| Cannot find module | Run `npm install` in server directory |

## Development vs Testing

| Aspect | Development | Testing |
|--------|-------------|---------|
| Port | 5433 | 5434 |
| Database | taskflow_dev | taskflow_test |
| User | taskflow_user | taskflow_test_user |
| Compose file | docker-compose.yml | docker-compose.test.yml |
| Container | taskflow-db | taskflow-test-db |
| Volume | pgdata | pgdata_test |

## Test Coverage

- **File**: `server/test/integration/project.repository.spec.ts`
- **Total Tests**: 57+
- **Methods Covered**: 9/9 (100%)
- **Test Suites**:
  - getAllProjects (6 tests)
  - getProjectById (3 tests)
  - getProjectsByUserId (9 tests)
  - getProjectAuthor (3 tests)
  - getUsersForProject (6 tests)
  - isUserMemberOrOwner (5 tests)
  - create_Project (5 tests)
  - update_Project (7 tests)
  - delete_Project (5 tests)
  - Edge Cases (11 tests)

## Test Workflow

```
1. Start Docker container (docker-compose.test.yml up -d)
   ↓
2. Wait for database health check (10-15 seconds)
   ↓
3. Set DATABASE_URL environment variable
   ↓
4. Run migrations (npm run db:migrate)
   ↓
5. Execute tests (npm run test:integration)
   ↓
6. Review results
   ↓
7. Cleanup (docker-compose.test.yml down)
```

## Key Features

✅ Separate isolated test database (no dev interference)
✅ Automatic migrations on database startup
✅ Cross-platform support (Windows PowerShell + Bash)
✅ Database health checks with automatic retries
✅ Environment variable management
✅ Simple setup/teardown automation
✅ Integration tests against real PostgreSQL

## Common Workflows

### Run tests once
```bash
docker-compose -f docker-compose.test.yml up -d
sleep 15
cd server
npm run test:integration
cd ..
docker-compose -f docker-compose.test.yml down
```

### Run tests with auto-reload (TDD)
```bash
docker-compose -f docker-compose.test.yml up -d
sleep 15
cd server
export DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
npm run test:integration:watch
# Edit files and tests auto-run...
cd ..
docker-compose -f docker-compose.test.yml down
```

### Run unit tests
```bash
cd server
npm run test:unit
cd ..
```

### Debug a specific test
```bash
cd server
npm run test:integration -- --testNamePattern="test name here"
cd ..
```

## Docker Commands Reference

```bash
# Start test database
docker-compose -f docker-compose.test.yml up -d

# Stop test database
docker-compose -f docker-compose.test.yml stop

# Remove containers and volumes
docker-compose -f docker-compose.test.yml down

# View running containers
docker-compose -f docker-compose.test.yml ps

# View logs
docker-compose -f docker-compose.test.yml logs -f test-db

# Connect to database shell
docker-compose -f docker-compose.test.yml exec test-db psql -U taskflow_test_user -d taskflow_test
```

## Environment Variables

Test database connection is configured in `server/.env.test`:
```
TEST_DATABASE_URL=postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test
DATABASE_URL=postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test
NODE_ENV=test
PORT=5000
```

## CI/CD Integration

For GitHub Actions, GitLab CI, or Jenkins:

1. Docker must be available in CI environment
2. Use provided scripts: `./scripts/setup-test-db.sh && npm run test:integration && ./scripts/teardown-test-db.sh`
3. Or use Docker commands directly in CI pipeline
4. Ensure port 5434 is available

Example GitHub Actions step:
```yaml
- name: Run tests
  run: |
    docker-compose -f docker-compose.test.yml up -d
    sleep 15
    cd server
    npm run db:migrate
    npm run test:integration
    cd ..
    docker-compose -f docker-compose.test.yml down
```

## Cleanup

If containers don't stop properly:
```bash
# Force stop all test containers
docker ps | grep taskflow-test | awk '{print $1}' | xargs docker stop

# Remove all test containers
docker ps -a | grep taskflow-test | awk '{print $1}' | xargs docker rm

# Remove test volume
docker volume rm fwe-ws-25-26-50-50_pgdata_test
```

---

**Setup Status**: ✅ Complete and Ready
**Test Database Port**: 5434 (isolated from development)
**Integration Tests**: 57+ cases covering ProjectRepository
**Cross-Platform**: Windows PowerShell, Linux, Mac, WSL supported
