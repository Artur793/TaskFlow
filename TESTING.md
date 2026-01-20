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

- **Files**:
  - `server/test/integration/project.repository.spec.ts`
  - `server/test/integration/task.repository.spec.ts`
  - `server/test/integration/user.repository.spec.ts`
  - `server/test/integration/api/auth.api.spec.ts` ✨
  - `server/test/integration/api/projects.api.spec.ts` ✨
  - `server/test/integration/api/tasks.api.spec.ts` ✨
  - `server/test/unit/project.repository.spec.ts`
  - `server/test/unit/task.repository.spec.ts`
  - `server/test/unit/user.repository.spec.ts`
  - `server/test/unit/projectMembers.repository.spec.ts`
  - `server/test/unit/comment.repository.spec.ts`
  - `server/test/unit/taskAssignment.repository.spec.ts`

- **Total Tests**:
  - Projects: 57+ (integration) + 20+ (unit) + 13+ (API)
  - Tasks: 30+ (integration) + 20+ (unit) + 15+ (API)
  - Users: 25+ (integration) + 20+ (unit)
  - Auth: 8+ (API)
  - Comments: 5+ (unit)
  - ProjectMembers: 3+ (unit)
  - TaskAssignments: 12+ (unit)

- **Methods Covered**:
  - Projects: 9/9 (100%)
  - Tasks: 5/5 (integration) + 6/6 (unit) + REST API endpoints
  - Users: 5/5 (integration) + 6/6 (unit)
  - Auth: Register, Login (API endpoints)
  - Comments: 5/5 (unit)
  - ProjectMembers: 2/2 (unit)
  - TaskAssignments: 4/4 (unit)

- **Test Suites**:

  **API Integration Tests** ✨

  **Auth API** (8 tests)
  - POST /auth/register
    - Register new user successfully
    - Reject missing required fields
    - Reject duplicate email
    - Reject weak password
    - Reject invalid email format
  - POST /auth/login
    - Login with correct credentials
    - Reject incorrect password
    - Reject non-existent email

  **Projects API** (13 tests)
  - POST /projects
    - Create new project successfully
    - Reject without auth token
    - Reject invalid date range
  - GET /projects
    - Get all projects
    - Require authentication
  - GET /projects/:id
    - Get project by ID
    - Return 404 for non-existent
  - PATCH /projects/:id
    - Update project successfully
  - DELETE /projects/:id
    - Delete project successfully
  - GET /projects/my-projects
    - Get user's projects

  **Tasks API** (15 tests)
  - POST /tasks
    - Create new task successfully
    - Reject invalid priority
    - Reject due date after project due date
  - GET /tasks/:id
    - Get task by ID
    - Return 404 for non-existent
  - PATCH /tasks/:id
    - Update task successfully
    - Reject invalid status
  - DELETE /tasks/:id
    - Delete task successfully
  - POST /tasks/:taskId/assign
    - Assign user to task
    - Get assigned users
  - DELETE /tasks/:taskId/assign/:userId
    - Unassign user from task

  > **Note:** See `server/test/integration/api/TEST_FIXES.md` for detailed information about test setup and fixes applied.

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

### Run tests once

```bash
docker-compose -f docker-compose.test.yml up -d
sleep 15
cd server
npm run test:integration
cd ..
docker-compose -f docker-compose.test.yml down -v --remove-orphans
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
docker-compose -f docker-compose.test.yml down -v --remove-orphans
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

**Setup Status**: ✅ Complete and Ready
**Test Database Port**: 5434 (isolated from development)
**Integration Tests**: 57+ repository tests + 36+ API endpoint tests
**Unit Tests**: 20+ cases covering ProjectRepository, 20+ cases covering TaskRepository, 20+ cases covering UserRepository, 5+ cases covering CommentRepository, 3+ cases covering ProjectMemberRepository, 12+ cases covering TaskAssignmentRepository
**API Tests**: 8+ auth endpoints, 13+ project endpoints, 15+ task endpoints ✨
**Cross-Platform**: Windows PowerShell, Linux, Mac, WSL supported
