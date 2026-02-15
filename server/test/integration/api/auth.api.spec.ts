import express, { Express } from "express";
import { createRoutes } from "../../../src/routes/routes";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { users } from "../../../src/database/schema/users.schema";
import { projects } from "../../../src/database/schema/projects.schema";
import { projectMembers } from "../../../src/database/schema/projectMembers.schema";
import { tasks } from "../../../src/database/schema/tasks.schema";
import { taskAssignments } from "../../../src/database/schema/taskAssignments.schema";
import { comments } from "../../../src/database/schema/comments.schema";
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
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { EmailService } from "../../../src/services/email.service";
import { Jwt } from "../../../src/utils/jwt";
import request from "supertest";
import cors from "cors";

describe("Auth API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });

        // Setup express app with routes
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
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("POST /auth/register", () => {
        it("should register a new user successfully", async () => {
            const response = await request(app).post("/auth/register").send({
                email: "test@example.com",
                password: "SecurePassword123!",
                firstName: "Test",
                lastName: "User",
                phoneNumber: "1234567890",
            });

            expect(response.status).toBe(201);
            expect(response.body.user).toMatchObject({
                email: "test@example.com",
                firstName: "Test",
                lastName: "User",
            });
        });

        it("should reject registration with missing fields", async () => {
            const response = await request(app).post("/auth/register").send({
                email: "test@example.com",
                // Missing password
            });

            expect(response.status).toBe(400);
        });

        it("should reject registration with duplicate email", async () => {
            // Register first user
            await request(app).post("/auth/register").send({
                email: "test@example.com",
                password: "SecurePassword123!",
                firstName: "Test",
                lastName: "User",
                telefonnummer: "1234567890",
            });

            // Try to register with same email
            const response = await request(app).post("/auth/register").send({
                email: "test@example.com",
                password: "AnotherPassword123!",
                firstName: "Another",
                lastName: "User",
                telefonnummer: "0987654321",
            });

            expect(response.status).toBe(400);
        });
    });

    describe("POST /auth/login", () => {
        beforeEach(async () => {
            // Register a test user
            await request(app).post("/auth/register").send({
                email: "test@example.com",
                password: "SecurePassword123!",
                firstName: "Test",
                lastName: "User",
                phoneNumber: "1234567890",
            });
        });

        it("should login successfully with correct credentials", async () => {
            const response = await request(app).post("/auth/login").send({
                email: "test@example.com",
                password: "SecurePassword123!",
            });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty("accessToken");
        });

        it("should reject login with incorrect password", async () => {
            const response = await request(app).post("/auth/login").send({
                email: "test@example.com",
                password: "WrongPassword123!",
            });

            expect(response.status).toBe(401);
        });

        it("should reject login with non-existent email", async () => {
            const response = await request(app).post("/auth/login").send({
                email: "nonexistent@example.com",
                password: "SecurePassword123!",
            });

            expect(response.status).toBe(401);
        });
    });
});
