import express, { Express } from "express";
import request from "supertest";
import cors from "cors";
import { createRoutes } from "../../../src/routes/routes";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { users } from "../../../src/database/schema/users.schema";
import { projects } from "../../../src/database/schema/projects.schema";
import { projectMembers } from "../../../src/database/schema/projectMembers.schema";
import { tasks } from "../../../src/database/schema/tasks.schema";
import { comments } from "../../../src/database/schema/comments.schema";
import { taskAssignments } from "../../../src/database/schema/taskAssignments.schema";
import { messages } from "../../../src/database/schema/messages.schema";
import { conversations } from "../../../src/database/schema/conversations.schema";
import { Database } from "../../../src/database/db";
import { ProjectRepository } from "../../../src/database/repository/project.repository";
import { TaskRepository } from "../../../src/database/repository/task.repository";
import { CommentRepository } from "../../../src/database/repository/comment.repository";
import { TaskAssignmentRepository } from "../../../src/database/repository/taskAssignment.repository";
import { UserRepository } from "../../../src/database/repository/user.repository";
import { ProjectMemberRepository } from "../../../src/database/repository/projectMembers.repository";
import { CreateProjectController } from "../../../src/controller/project.controller";
import { AuthController } from "../../../src/controller/auth.controller";
import { UserController } from "../../../src/controller/user.controller";
import { TaskController } from "../../../src/controller/task.controller";
import { CommentController } from "../../../src/controller/comment.controller";
import { TaskAssignmentController } from "../../../src/controller/taskAssignment.controller";
import { ProjectMembersController } from "../../../src/controller/projectMembers.controller";
import { NotificationController } from "../../../src/controller/notification.controller";
import { FileController } from "../../../src/controller/file.controller";
import { NotificationService } from "../../../src/services/notification.service";
import { NotificationRepository } from "../../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../../src/database/repository/userNotificationPreference.repository";
import { FileRepository } from "../../../src/database/repository/file.repository";
import { MessageRepository } from "../../../src/database/repository/message.repository";
import { MessageController } from "../../../src/controller/message.controller";
import { ConversationRepository } from "../../../src/database/repository/conversation.repository";
import { ConversationController } from "../../../src/controller/conversation.controller";
import { EmailService } from "../../../src/services/email.service";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { Jwt } from "../../../src/utils/jwt";

describe("Projects API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken: string;
    let userId: number;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });

        // Setup express app
        app = express();
        app.use(cors());
        app.use(express.json());

        // Create dependencies manually
        const passwordHasher = new PasswordHasher(10);
        const jwt = new Jwt(process.env.JWT_SECRET || "test-secret", {
            expiresIn: 7 * 24 * 60 * 60,
            issuer: "taskflow-api",
        });

        const emailService = new EmailService();

        const repositories = {
            project: new ProjectRepository(db),
            task: new TaskRepository(db),
            comment: new CommentRepository(db),
            taskAssignment: new TaskAssignmentRepository(db),
            user: new UserRepository(db),
            projectMember: new ProjectMemberRepository(db),
            notification: new NotificationRepository(db),
            userNotificationPreference: new UserNotificationPreferenceRepository(db),
            file: new FileRepository(db),
            message: new MessageRepository(db),
            conversation: new ConversationRepository(db),
        };

        // Custom auth middleware for tests
        app.use(async (req, res, next) => {
            const authHeader = req.get("Authorization");
            if (authHeader) {
                try {
                    const token = jwt.verifyToken(authHeader.replace("Bearer ", ""));
                    const user = await repositories.user.getUserById(token.id);
                    if (user) {
                        (req as any).user = user;
                        (req as any).token = token;
                    }
                } catch (err) {
                    // Auth failed, continue without user
                }
            }
            next();
        });

        const projectController = new CreateProjectController(repositories.project);
        const authController = new AuthController(repositories.user, passwordHasher, jwt);
        const userController = new UserController(repositories.user, passwordHasher);
        const taskController = new TaskController(
            repositories.task,
            repositories.taskAssignment,
            repositories.projectMember,
            repositories.project,
        );
        const commentController = new CommentController(repositories.comment, repositories.task);
        const taskAssignmentController = new TaskAssignmentController(
            repositories.taskAssignment,
            repositories.task,
            repositories.user,
            repositories.projectMember,
        );
        const projectMembersController = new ProjectMembersController(
            repositories.project,
            repositories.projectMember,
        );
        const notificationService = new NotificationService(
            repositories.notification,
            repositories.userNotificationPreference,
            emailService,
            repositories.user,
        );
        const notificationController = new NotificationController(
            notificationService,
            repositories.userNotificationPreference,
        );
        const fileController = new FileController(repositories.file, repositories.project);
        const messageController = new MessageController(repositories.message);
        const conversationController = new ConversationController(repositories.conversation);

        const router = createRoutes(
            projectController,
            authController,
            userController,
            taskController,
            commentController,
            taskAssignmentController,
            projectMembersController,
            notificationController,
            fileController,
            conversationController,
            messageController,
        );

        app.use(router);
    });

    beforeEach(async () => {
        // Clean database (delete in order to avoid foreign key constraint violations)
        await db.delete(taskAssignments);
        await db.delete(comments);
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete(tasks);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);

        // Register and login a test user
        const registerResponse = await request(app).post("/auth/register").send({
            email: "testuser@example.com",
            password: "SecurePassword123!",
            firstName: "Test",
            lastName: "User",
            telefonnummer: "1234567890",
        });

        userId = registerResponse.body.user.id;

        // Login to get token
        const loginResponse = await request(app).post("/auth/login").send({
            email: "testuser@example.com",
            password: "SecurePassword123!",
        });

        authToken = loginResponse.body.accessToken;
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("POST /projects", () => {
        it("should create a new project successfully", async () => {
            const response = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            expect(response.status).toBe(201);
            expect(response.body).toMatchObject({
                title: "Test Project",
                description: "Test Description",
                createdByUserId: userId,
            });
        });

        it("should reject project creation without auth token", async () => {
            const response = await request(app).post("/projects").send({
                title: "Test Project",
                description: "Test Description",
                startDate: "2026-01-01",
                dueDate: "2026-12-31",
            });

            expect(response.status).toBe(401);
        });

        it("should reject project with invalid date range", async () => {
            const response = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-12-31",
                    dueDate: "2026-01-01", // Due date before start date
                });

            expect(response.status).toBe(400);
        });
    });

    describe("GET /projects", () => {
        it("should get all projects", async () => {
            // Create test projects
            await request(app).post("/projects").set("Authorization", `Bearer ${authToken}`).send({
                title: "Project 1",
                description: "Description 1",
                startDate: "2026-01-01",
                dueDate: "2026-06-30",
            });

            await request(app).post("/projects").set("Authorization", `Bearer ${authToken}`).send({
                title: "Project 2",
                description: "Description 2",
                startDate: "2026-07-01",
                dueDate: "2026-12-31",
            });

            const response = await request(app)
                .get("/projects")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
        });

        it("should require authentication", async () => {
            const response = await request(app).get("/projects");

            expect(response.status).toBe(401);
        });
    });

    describe("GET /projects/:id", () => {
        it("should get a specific project by ID", async () => {
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            const response = await request(app)
                .get(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toMatchObject({
                id: projectId,
                title: "Test Project",
            });
        });

        it("should return 404 for non-existent project", async () => {
            const response = await request(app)
                .get("/projects/99999")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });
    });

    describe("PATCH /projects/:id", () => {
        it("should update a project successfully", async () => {
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Original Title",
                    description: "Original Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            const response = await request(app)
                .patch(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Updated Title",
                    description: "Updated Description",
                });

            expect(response.status).toBe(200);
            expect(response.body).toMatchObject({
                id: projectId,
                title: "Updated Title",
                description: "Updated Description",
            });
        });

        it("should return 404 when updating non-existent project", async () => {
            const response = await request(app)
                .patch(`/projects/99999`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Updated Project",
                });

            expect(response.status).toBe(404);
        });

        it("should return 403 when non-owner tries to update project", async () => {
            // Create a project as first user
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            // Register another user
            const anotherUserResponse = await request(app).post("/auth/register").send({
                email: "anotheruser@example.com",
                password: "SecurePassword123!",
                firstName: "Another",
                lastName: "User",
                telefonnummer: "9876543210",
            });

            const anotherLoginResponse = await request(app).post("/auth/login").send({
                email: "anotheruser@example.com",
                password: "SecurePassword123!",
            });

            const anotherUserToken = anotherLoginResponse.body.accessToken;

            // Try to update as non-owner
            const updateResponse = await request(app)
                .patch(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${anotherUserToken}`)
                .send({
                    title: "Hacked Project",
                });

            expect(updateResponse.status).toBe(403);
            expect(updateResponse.body.errors).toContain("Forbidden");
        });
    });

    describe("DELETE /projects/:id", () => {
        it("should delete a project successfully", async () => {
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "To Be Deleted",
                    description: "Will be deleted",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            const deleteResponse = await request(app)
                .delete(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(deleteResponse.status).toBe(204);

            // Verify project is deleted
            const getResponse = await request(app)
                .get(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(getResponse.status).toBe(404);
        });

        it("should return 404 when deleting non-existent project", async () => {
            const response = await request(app)
                .delete(`/projects/99999`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });

        it("should return 403 when non-owner tries to delete project", async () => {
            // Create a project as first user
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            // Register another user
            const anotherUserResponse = await request(app).post("/auth/register").send({
                email: "deletetest@example.com",
                password: "SecurePassword123!",
                firstName: "Delete",
                lastName: "Tester",
                telefonnummer: "1111111111",
            });

            const anotherLoginResponse = await request(app).post("/auth/login").send({
                email: "deletetest@example.com",
                password: "SecurePassword123!",
            });

            const anotherUserToken = anotherLoginResponse.body.accessToken;

            // Try to delete as non-owner
            const deleteResponse = await request(app)
                .delete(`/projects/${projectId}`)
                .set("Authorization", `Bearer ${anotherUserToken}`);

            expect(deleteResponse.status).toBe(403);
            expect(deleteResponse.body.errors).toContain("Forbidden");
        });
    });

    describe("GET /projects/my-projects", () => {
        it("should get only user's projects", async () => {
            // Create projects for current user
            await request(app).post("/projects").set("Authorization", `Bearer ${authToken}`).send({
                title: "My Project",
                description: "My Description",
                startDate: "2026-01-01",
                dueDate: "2026-12-31",
            });

            const response = await request(app)
                .get("/projects/my-projects")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toMatchObject({
                title: "My Project",
                createdByUserId: userId,
            });
        });
    });

    describe("GET /projects/:id/users", () => {
        it("should get users for a project", async () => {
            // Create a project
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            const response = await request(app)
                .get(`/projects/${projectId}/users`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should return 400 for invalid project ID", async () => {
            const response = await request(app)
                .get(`/projects/invalid/users`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(400);
        });

        it("should return 404 for non-existent project", async () => {
            const response = await request(app)
                .get(`/projects/99999/users`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });

        it("should return 403 when user is not member or owner", async () => {
            // Create a project as first user
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            // Register another user
            const anotherUserResponse = await request(app).post("/auth/register").send({
                email: "membertest@example.com",
                password: "SecurePassword123!",
                firstName: "Member",
                lastName: "Tester",
                telefonnummer: "2222222222",
            });

            const anotherLoginResponse = await request(app).post("/auth/login").send({
                email: "membertest@example.com",
                password: "SecurePassword123!",
            });

            const anotherUserToken = anotherLoginResponse.body.accessToken;

            // Try to get users as non-member
            const response = await request(app)
                .get(`/projects/${projectId}/users`)
                .set("Authorization", `Bearer ${anotherUserToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe("GET /projects/:id/author", () => {
        it("should get project author", async () => {
            // Create a project
            const createResponse = await request(app)
                .post("/projects")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    title: "Test Project",
                    description: "Test Description",
                    startDate: "2026-01-01",
                    dueDate: "2026-12-31",
                });

            const projectId = createResponse.body.id;

            const response = await request(app)
                .get(`/projects/${projectId}/author`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(userId);
        });

        it("should return 400 for invalid project ID", async () => {
            const response = await request(app)
                .get(`/projects/invalid/author`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(400);
        });

        it("should return 404 for non-existent project", async () => {
            const response = await request(app)
                .get(`/projects/99999/author`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });
    });
});
