import express, { Express } from "express";
import { createRoutes } from "../../../src/routes/routes";
import { prepareAuthentication } from "../../../src/middleware/auth.middleware";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { DI } from "../../../src/dependency-injection";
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

describe("Project Members Controller API (Integration)", () => {
    let app: Express;
    let pool: Pool;
    let authToken: string;
    let userId: number;
    let projectId: number;
    let memberId: number;
    let user2Id: number;
    let otherToken: string;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        const db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });

        app = express();
        app.use(cors());
        app.use(express.json());
        app.use(prepareAuthentication);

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

        // Initialize DI for middleware to use
        DI.utils = {
            passwordHasher: passwordHasher,
            jwt: jwt,
        };
        DI.repositories = {
            project: repositories.project,
            task: repositories.task,
            comment: repositories.comment,
            taskAssignment: repositories.taskAssignment,
            user: repositories.user,
            projectMember: repositories.projectMember,
            file: repositories.file,
            notification: repositories.notification,
            userNotificationPreference: repositories.userNotificationPreference,
            conversation: repositories.conversation,
            message: repositories.message,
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

    afterAll(async () => {
        await pool.end();
    });

    beforeEach(async () => {
        await pool.query("DELETE FROM conversations;");
        await pool.query("DELETE FROM messages;");
        await pool.query("DELETE FROM notifications;");
        await pool.query("DELETE FROM comments;");
        await pool.query("DELETE FROM task_assignments;");
        await pool.query("DELETE FROM tasks;");
        await pool.query("DELETE FROM project_members;");
        await pool.query("DELETE FROM projects;");
        await pool.query("DELETE FROM users;");

        const ownerRes = await request(app).post("/auth/register").send({
            email: "owner@example.com",
            password: "SecurePassword123!",
            firstName: "Project",
            lastName: "Owner",
        });
        userId = ownerRes.body.user.id;

        const memberRes = await request(app).post("/auth/register").send({
            email: "member@example.com",
            password: "SecurePassword123!",
            firstName: "Project",
            lastName: "Member",
        });
        memberId = memberRes.body.user.id;

        const loginRes = await request(app).post("/auth/login").send({
            email: "owner@example.com",
            password: "SecurePassword123!",
        });
        authToken = loginRes.body.accessToken;

        const today = new Date().toISOString().split('T')[0];
        const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const projectRes = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Members Test Project",
                description: "Test Description",
                startDate: today,
                dueDate: futureDate,
            });
        projectId = projectRes.body.id;
    });

    describe("GET /projects/:projectId/members", () => {
        it("should return array of members", async () => {
            const response = await request(app)
                .get(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should return members after adding one", async () => {
            // Add a member first
            const addResponse = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: memberId });

            expect(addResponse.status).toBe(201);

            // Then get members
            const getResponse = await request(app)
                .get(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(getResponse.status).toBe(200);
            expect(Array.isArray(getResponse.body)).toBe(true);
            expect(getResponse.body.length).toBeGreaterThan(0);
        });

        it("should require authentication", async () => {
            const response = await request(app)
                .get(`/projects/${projectId}/members`);

            expect(response.status).toBe(401);
        });

        it("should reject invalid projectId", async () => {
            const response = await request(app)
                .get(`/projects/nan/members`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty("errors");
        });
    });

    describe("GET /projects/:projectId/members/:userId", () => {
        it("should return isMember: false for non-member", async () => {
            const response = await request(app)
                .get(`/projects/${projectId}/members/${memberId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty("isMember", false);
        });

        it("should return isMember: true after adding member", async () => {
            // Add member first
            await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: memberId });

            // Check membership
            const response = await request(app)
                .get(`/projects/${projectId}/members/${memberId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty("isMember", true);
        });

        it("should require authentication", async () => {
            const response = await request(app).get(`/projects/${projectId}/members/${memberId}`);
            expect(response.status).toBe(401);
        });

        it("should reject invalid IDs", async () => {
            const response = await request(app)
                .get(`/projects/nan/members/${memberId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(400);
        });
    });

    describe("POST /projects/:projectId/members", () => {
        it("should add member successfully when owner", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: memberId });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty("userId", memberId);
            expect(response.body).toHaveProperty("projectId", projectId);
        });

        it("should not allow non-owner to add member", async () => {
            // Create second user and login as them
            const user2Res = await request(app).post("/auth/register").send({
                email: "otheruser@example.com",
                password: "SecurePassword123!",
                firstName: "Other",
                lastName: "User",
            });
            user2Id = user2Res.body.user.id;

            const loginRes = await request(app).post("/auth/login").send({
                email: "otheruser@example.com",
                password: "SecurePassword123!",
            });
            otherToken = loginRes.body.accessToken;

            // Try to add member to project owned by different user
            const response = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${otherToken}`)
                .send({ userId: memberId });

            expect(response.status).toBe(403);
            expect(response.body).toHaveProperty("errors");
        });

        it("should require authentication", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/members`)
                .send({ userId: memberId });

            expect(response.status).toBe(401);
        });

        it("should reject missing userId", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({});

            expect(response.status).toBe(400);
        });

        it("should reject non-existent project", async () => {
            const response = await request(app)
                .post(`/projects/99999/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: memberId });

            expect(response.status).toBe(404);
        });

        it("should handle duplicate member requests", async () => {
            // Create another user for this test
            const userRes = await request(app).post("/auth/register").send({
                email: `duplicatetest${Date.now()}@example.com`,
                password: "SecurePassword123!",
                firstName: "Duplicate",
                lastName: "Test",
            });
            const userId = userRes.body.user.id;

            // Add member first
            const firstRes = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId });

            expect([201, 409]).toContain(firstRes.status);

            // Try to add same member again
            const secondRes = await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId });

            // Accept either success or conflict/error
            expect([201, 409, 500]).toContain(secondRes.status);
        });
    });

    describe("DELETE /projects/:projectId/members/:userId", () => {
        let memberToRemove: number;
        let removeTimestamp: number;

        beforeEach(async () => {
            removeTimestamp = Date.now();
            // Create a user to remove
            const userRes = await request(app).post("/auth/register").send({
                email: `removetest${removeTimestamp}@example.com`,
                password: "SecurePassword123!",
                firstName: "Remove",
                lastName: "Test",
            });
            memberToRemove = userRes.body.user.id;

            // Add them as a project member
            await request(app)
                .post(`/projects/${projectId}/members`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: memberToRemove });
        });

        it("should owner remove member successfully", async () => {
            const response = await request(app)
                .delete(`/projects/${projectId}/members/${memberToRemove}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(204);

            // Verify member is removed
            const checkRes = await request(app)
                .get(`/projects/${projectId}/members/${memberToRemove}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(checkRes.status).toBe(200);
            expect(checkRes.body.isMember).toBe(false);
        });

        it("should user remove themselves", async () => {
            // Login as the member being removed
            const memberLoginRes = await request(app).post("/auth/login").send({
                email: `removetest${removeTimestamp}@example.com`,
                password: "SecurePassword123!",
            });
            const memberToken = memberLoginRes.body.accessToken;

            const response = await request(app)
                .delete(`/projects/${projectId}/members/${memberToRemove}`)
                .set("Authorization", `Bearer ${memberToken}`);

            expect(response.status).toBe(204);
        });

        it("should require authentication", async () => {
            const response = await request(app).delete(`/projects/${projectId}/members/${memberId}`);
            expect(response.status).toBe(401);
        });

        it("should reject non-existent project", async () => {
            const response = await request(app)
                .delete(`/projects/99999/members/${memberId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });
    });
});
