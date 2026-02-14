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

## Frontend Testing (run from `client/` directory)

```bash
npm test                # Run frontend tests with Jest
npm test -- --watch    # Run with file watch
npm test -- --coverage # Run with coverage report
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
  - `server/test/integration/api/conversations.api.spec.ts` - 30 tests
  - `server/test/integration/api/messages.api.spec.ts` - 16 tests
  - `server/test/integration/project.repository.spec.ts`
  - `server/test/integration/task.repository.spec.ts`
  - `server/test/integration/user.repository.spec.ts`
  - `server/test/integration/conversation.repository.spec.ts`
  - `server/test/integration/message.repository.spec.ts`
  - `server/test/unit/project.repository.spec.ts`
  - `server/test/unit/task.repository.spec.ts`
  - `server/test/unit/user.repository.spec.ts`
  - `server/test/unit/conversation.repository.spec.ts`
  - `server/test/unit/projectMember.reposity.spec.ts`
  - `server/test/unit/comment.repository.spec.ts`
  - `server/test/unit/taskAssignment.repository.spec.ts`

**Total Backend API Tests**: 76 (Auth: 6, Projects: 10, Tasks: 10, Files: 4, Conversations: 30, Messages: 16)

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

  **Conversations API** (30 tests)
  - POST /conversations/direct (5 tests)
    - Create direct conversation successfully
    - Reject creation without auth token
    - Reject if user tries to chat with themselves
    - Return existing conversation if already exists
    - Reject with invalid target user ID
  - POST /conversations/group (6 tests)
    - Create group conversation successfully
    - Reject group creation without auth token
    - Automatically include creator as a participant
    - Include multiple participants
    - Reject group with missing name
    - Reject group with empty participant list
  - GET /conversations (7 tests)
    - Return empty list for new user
    - Reject without auth token
    - Return user's direct conversations
    - Return user's group conversations
    - Format direct chat with partner name
    - Include participants information
    - Show last message in conversation
  - PATCH /conversations/:id (5 tests)
    - Update group chat name successfully
    - Reject update without auth token
    - Reject if user is not a participant
    - Reject if trying to rename direct chat
    - Reject if conversation not found
  - DELETE /conversations/:id (5 tests)
    - Delete conversation successfully
    - Reject deletion without auth token
    - Reject if user is not a participant
    - Reject if conversation not found
    - Delete associated messages when conversation is deleted
  - Conversation Management Flow (2 tests)
    - Complete conversation lifecycle
    - Handle multiple conversations per user

  **Messages API** (16 tests)
  - POST /messages (7 tests)
    - Create message successfully
    - Reject message creation without auth token
    - Reject if user is not a conversation participant
    - Reject message with missing content
    - Reject message with invalid conversation ID
    - Store message with default isRead as false
    - Allow both conversation participants to send messages
  - GET /conversations/:conversationId/messages (8 tests)
    - Retrieve messages from a conversation
    - Return messages in ascending order (oldest first)
    - Reject message retrieval without auth token
    - Reject message retrieval if user is not a participant
    - Reject message retrieval with invalid conversation ID
    - Return empty array for conversation with no messages
    - Include author information in messages
    - Limit messages to 50 by default
  - Message Flow (1 test)
    - Complete message exchange between two users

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

  **Conversations (Integration)**
  - createDirectConversation (3 tests)
  - createGroupConversation (3 tests)
  - getUserConversations (4 tests)
  - getConversationById (2 tests)
  - findExistingDirectConversation (3 tests)
  - updateConversation (2 tests)
  - deleteConversation (3 tests)
  - Edge Cases (5 tests)

  **Conversations (Unit)**
  - createDirectConversation (1 test)
  - createGroupConversation (1 test)
  - getUserConversations (1 test)
  - getConversationById (1 test)
  - findExistingDirectConversation (1 test)
  - updateConversation (1 test)
  - deleteConversation (1 test)

  **Messages (Integration)**
  - createMessage (4 tests)
  - getMessagesByConversationId (7 tests)
  - isUserParticipant (5 tests)
  - Message Lifecycle (2 tests)

  **Messages (Unit)**
  - createMessage (1 test)
  - getMessagesByConversationId (1 test)
  - isUserParticipant (1 test)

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

**Setup Status**: ✅ Complete and Ready
**Test Database Port**: 5434 (isolated from development)
**Backend API Integration Tests**: 76 tests across 6 endpoints
**Frontend E2E Tests**: 9 Cypress tests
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

## E2E Testing (Frontend)

### E2E Test Framework
- **Framework**: Cypress
- **Configuration**: `client/cypress.config.ts`
- **Tests Location**: `client/cypress/e2e/`
- **Language**: TypeScript

### E2E Test Coverage

**E2E Tests** (9 Cypress tests)

**Login E2E**
- Load login page
- Display login form
- Show error messages for invalid credentials
- Navigate to registration
- Clear form on page load

**Registration E2E**
- Load registration page
- Display registration form
- Show validation errors
- Navigate to login
- Clear form on page load

**Homepage E2E**
- Load homepage
- Display page title
- Show user profile section
- Display quick action buttons
- Navigate to different sections

**Projects E2E**
- Load projects listing page
- Display projects list
- Show project cards with details
- Navigate to project creation
- Filter/search projects

**Project Details E2E**
- Load individual project page
- Display project information
- Show team members
- Navigate to tasks
- Edit project details

**Tasks E2E**
- Load tasks page
- Display task list
- Filter tasks by status
- Create new task
- Navigate to task details

**Task Details E2E**
- Load individual task page
- Display task information
- Show assigned users
- Edit task details
- Add comments

**Team E2E**
- Load team collaboration page
- Display team members
- Show member roles
- Invite new members
- Manage member permissions

**Messages E2E**
- Load messages page
- Display messaging interface
- Show conversations list
- Send and receive messages
- Create direct chats

### Running E2E Tests

```bash
# Start the development server first (in another terminal)
npm run dev

# Then run E2E tests from client directory
cd client

# Run all E2E tests
npm run e2e

# Run E2E tests in headed mode (shows browser)
npm run e2e:headed

# Run specific E2E test
npm run e2e -- --spec cypress/e2e/messages.cy.ts

# Run E2E tests in watch mode
npm run e2e:watch
```

### E2E Test Structure
- **Sessions**: Uses Cypress sessions for efficient login/registration reuse
- **Data Isolation**: Each test has fresh state or cached authentication
- **Selectors**: Uses semantic selectors (role, text, data-testid)
- **Accessibility**: Includes checks for visibility and interactivity

## Test Pyramid

```
                    ▲
                   /│\      E2E Tests
                  / │ \     (9 Cypress)
                 /  │  \    Slow, Expensive
                /───┼───\   User-focused
               /    │    \  
              ╱     │     ╲
             ╱  Integration ╲  API Integration Tests
            ╱    Tests       ╲ (76 tests)
           ╱   (76 tests)     ╲ Medium speed
          ╱                     ╲ Database-driven
         ╱─────────────┬──────────╲
        ╱            │            ╲
       ╱  Unit Tests │ Repos       ╲ Unit Tests
      ╱   (Fast)     │ (Mocked)     ╲ (Fast)
     ╱_______________┼________________╲ 
    ▼                ▼                ▼
```

## Frontend Testing

### Frontend Test Configuration
- **Framework**: Jest with React Testing Library
- **Configuration**: `client/jest.config.cjs`
- **Setup**: `client/jest.setup.js`

### Frontend Test Structure
- Unit tests for components and utilities
- Integration tests for user interactions

### Running Frontend Tests
```bash
cd client

# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run with coverage report
npm test -- --coverage

# Run specific test file
npm test -- LoginForm.test.tsx

# Run tests matching a pattern
npm test -- --testNamePattern="should render"
```
