# Testing Guide

## Quick Start

please start Docker before

### Windows PowerShell

```powershell
./scripts/run-tests

```

### Linux/Mac/WSL

```bash
chmod +x scripts/run-tests
```

## NPM Commands (run from `server/` directory)

```bash
npm run test:integration          # Run integration tests
npm run test:integration:watch    # Run with file watch
npm run test:unit                # Run unit tests
npm run test:unit:watch         # Run with file watch
npm test                        # Run all tests
npm run test:watch              # All tests with watch
```

## Database

| Property              | Value                                                                           |
| --------------------- | ------------------------------------------------------------------------------- |
| **Host**              | localhost                                                                       |
| **Port**              | 5434                                                                            |
| **Database**          | taskflow_test                                                                   |
| **User**              | taskflow_test_user                                                              |
| **Password**          | taskflow_test_pass                                                              |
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

## Using Scripts

### Windows

```powershell
# Setup
.\scripts\setup-test-db.ps1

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

| Issue                       | Solution                                              |
| --------------------------- | ----------------------------------------------------- |
| Connection refused          | Ensure Docker is running, wait 10-15s for DB to start |
| Port 5434 in use            | Change port in `docker-compose.test.yml`              |
| Migrations failed           | Verify DATABASE_URL env var is set correctly          |
| Permission denied (scripts) | Run `chmod +x scripts/setup-test-db.sh` first         |
| Cannot find module          | Run `npm install` in server directory                 |

## Development vs Testing

| Aspect       | Development        | Testing                 |
| ------------ | ------------------ | ----------------------- |
| Port         | 5433               | 5434                    |
| Database     | taskflow_dev       | taskflow_test           |
| User         | taskflow_user      | taskflow_test_user      |
| Compose file | docker-compose.yml | docker-compose.test.yml |
| Container    | taskflow-db        | taskflow-test-db        |
| Volume       | pgdata             | pgdata_test             |

## Test Coverage

**Test Files**:
  - `server/test/integration/api/auth.api.spec.ts` - 6 tests 
  - `server/test/integration/api/projects.api.spec.ts` - 10 tests 
  - `server/test/integration/api/tasks.api.spec.ts` - 10 tests 
  - `server/test/integration/api/files.api.spec.ts` - 4 tests
  - `server/test/integration/project.repository.spec.ts`
  - `server/test/integration/task.repository.spec.ts`
  - `server/test/integration/user.repository.spec.ts`
  - `server/test/unit/project.repository.spec.ts`
  - `server/test/unit/task.repository.spec.ts`
  - `server/test/unit/user.repository.spec.ts`
  - `server/test/unit/projectMember.reposity.spec.ts`
  - `server/test/unit/comment.repository.spec.ts`
  - `server/test/unit/taskAssignment.repository.spec.ts`

**Total API Tests**: 30 (Auth: 6, Projects: 10, Tasks: 10, Files: 4)

- **Test Suites**:


  **API Integration Tests** 

  **Auth API** (6 tests)
  - POST /auth/register
    - Register new user successfully
    - Reject registration with missing fields
    - Reject registration with duplicate email
  - POST /auth/login
    - Login successfully with correct credentials
    - Reject login with incorrect password
    - Reject login with non-existent email

  **Projects API** (10 tests)
  - POST /projects
    - Create new project successfully
    - Reject project creation without auth token
    - Reject project with invalid date range
  - GET /projects
    - Get all projects
    - Require authentication
  - GET /projects/:id
    - Get specific project by ID
    - Return 404 for non-existent project
  - PATCH /projects/:id
    - Update project successfully
  - DELETE /projects/:id
    - Delete project successfully
  - GET /projects/my-projects
    - Get only user's projects

  **Tasks API** (10 tests)
  - POST /tasks
    - Create new task successfully
    - Reject task creation without auth token
    - Reject task with invalid date range
    - Reject task with dates outside project date range
  - GET /tasks
    - Get all tasks
    - Filter tasks by projectId
  - GET /tasks/:id
    - Get specific task by ID
    - Return 404 for non-existent task
  - PATCH /tasks/:id
    - Update task successfully
  - DELETE /tasks/:id
    - Delete task successfully
    - Update task successfully
    - Reject invalid status
  - DELETE /tasks/:id
    - Delete task successfully
  - POST /tasks/:taskId/assign
    - Assign user to task
    - Get assigned users
  - DELETE /tasks/:taskId/assign/:userId
    - Unassign user from task

  **Files API** (4 tests)
  - POST /projects/:projectId/files
    - Upload a file
  - GET /projects/:projectId/files
    - List files for a project
  - GET /files/:fileId/download
    - Download a file
  - DELETE /files/:fileId
    - Delete a file

  **Projects (Integration)**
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

  **Projects (Unit)**
  - getAllProjects (2 tests)
  - getProjectById (1 test)
  - getProjectsByUserId (1 test)
  - getProjectAuthor (1 test)
  - getUsersForProject (2 tests)
  - isUserMemberOrOwner (2 tests)
  - create_Project (1 test)
  - update_Project (1 test)
  - delete_Project (1 test)

  **Tasks (Integration)**
  - create_Task (5 tests)
  - update_Task (5 tests)
  - delete_Task (5 tests)
  - getTasksByProject (5 tests)
  - getTaskById (5 tests)

  **Tasks (Unit)**
  - getAllTasks (2 tests)
  - getTaskById (2 tests)
  - getByProjectId (2 tests)
  - create (1 test)
  - update (1 test)
  - delete (1 test)

  **Users (Integration)**
  - create_User (5 tests)
  - update_User (5 tests)
  - delete_User (5 tests)
  - getUserById (5 tests)
  - getUsers (5 tests)

  **Users (Unit)**
  - getAllUsers (3 tests)
  - getUserById (2 tests)
  - getUserByEmail (1 test)
  - createUser (1 test)
  - updateUser (1 test)
  - deleteUser (1 test)

  **Comments (Unit)**
  - getByTaskId (1 test)
  - getById (1 test)
  - create (1 test)
  - update (1 test)
  - delete (1 test)

  **ProjectMembers (Unit)**
  - addMember (2 tests)
  - removeMember (1 test)

  **TaskAssignments (Unit)**
  - assignUser (3 tests)
  - removeUser (3 tests)
  - getUsersForTask (3 tests)
  - getTasksForUser (3 tests)

## Test Structure

### API Integration Tests (`server/test/integration/api/`)
Tests the complete HTTP request/response cycle for API endpoints:
- Custom test Express app with authentication middleware
- Database cleanup before each test using proper foreign key order
- Full end-to-end testing of controllers, routes, and database
- Tests authentication, validation, authorization, and error handling

### Repository Integration Tests (`server/test/integration/`)
Tests repository methods against a real test database:
- Direct database operations
- Complex queries and relationships
- Transaction handling

### Repository Unit Tests (`server/test/unit/`)
Tests repository methods with mocked database:
- Isolated method testing
- Fast execution
- No database required

## Test Workflow

```
1. Start Docker container (docker-compose.test.yml up -d)
   ↓
2. Wait for database health check (10-15 seconds)
   ↓
3. Run migrations (npm run db:migrate)
   ↓
4. Execute tests (npm test or npm run test:integration)
   ↓
5. Review results
   ↓
6. Cleanup (docker-compose.test.yml down)
```

### Run all tests

```bash
# Start test database
docker-compose -f docker-compose.test.yml up -d
sleep 15

# Run migrations
cd server
npm run db:migrate

# Run all tests
npm test

# Or run specific test suites
npm run test:unit           # Unit tests only
npm run test:integration    # Integration tests only
npm test -- test/integration/api  # API tests only

cd ..
docker-compose -f docker-compose.test.yml down
```

### Run API integration tests only

```bash
docker-compose -f docker-compose.test.yml up -d
sleep 15
cd server
npm run db:migrate
npm test -- test/integration/api
cd ..
docker-compose -f docker-compose.test.yml down
```

### Run unit tests

```bash
cd server
npm run test:unit
cd ..
```

### Run API integration tests

```bash
cd server
npm run test:integration -- test/integration/api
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

**Setup Status**: - Complete and Ready
**Test Database Port**: 5434 (isolated from development)
**API Integration Tests**: 26 tests (Auth: 6, Projects: 10, Tasks: 10) 
**Repository Tests**: Unit and integration tests for all repository methods
**Cross-Platform**: Windows PowerShell, Linux, Mac, WSL supported

## Key Test Features

### API Integration Tests
- **Authentication**: Custom middleware for test environment (bypasses dependency injection)
- **Database Cleanup**: Proper foreign key order (taskAssignments → comments → tasks → projectMembers → projects → users)
- **Error Handling**: Tests for validation errors, authentication failures, and edge cases
- **TypeScript**: Type-safe request/response handling with Express type extensions

### Test Database
- Isolated PostgreSQL instance on port 5434
- Separate from development database (port 5433)
- Clean state before each test
- Docker-managed for consistency

### Running Individual Tests
```bash
# Run specific test file
npm test -- auth.api.spec.ts

# Run specific test suite
npm test -- --testNamePattern="Auth API"

# Run specific test case
npm test -- --testNamePattern="should register a new user successfully"
```
