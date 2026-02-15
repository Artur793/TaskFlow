import express, { Express } from "express";
import { createRoutes } from "../../../src/routes/routes";
import { prepareAuthentication } from "../../../src/middleware/auth.middleware";
import { DI } from "../../../src/dependency-injection";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { tasks } from "../../../src/database/schema/tasks.schema";
import { projects } from "../../../src/database/schema/projects.schema";
import { projectMembers } from "../../../src/database/schema/projectMembers.schema";
import { taskAssignments } from "../../../src/database/schema/taskAssignments.schema";
import { users } from "../../../src/database/schema/users.schema";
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

describe("Task Assignment Controller API (Integration)", () => {
    let app: Express;
    let pool: Pool;
    let userId: number;
    let assigneeId: number;
    let taskId: number;
    let authToken: string;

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
        await pool.query("DELETE FROM notifications;");
        await pool.query("DELETE FROM comments;");
        await pool.query("DELETE FROM task_assignments;");
        await pool.query("DELETE FROM tasks;");
        await pool.query("DELETE FROM project_members;");
        await pool.query("DELETE FROM projects;");
        await pool.query("DELETE FROM users;");

        const user1Res = await request(app).post("/auth/register").send({
            email: "taskuser1@example.com",
            password: "SecurePassword123!",
            firstName: "Task",
            lastName: "Owner",
        });
        userId = user1Res.body.user.id;

        const user2Res = await request(app).post("/auth/register").send({
            email: "taskuser2@example.com",
            password: "SecurePassword123!",
            firstName: "Task",
            lastName: "Assignee",
        });
        assigneeId = user2Res.body.user.id;

        const loginRes = await request(app).post("/auth/login").send({
            email: "taskuser1@example.com",
            password: "SecurePassword123!",
        });
        authToken = loginRes.body.accessToken;

        const today = new Date().toISOString().split('T')[0];
        const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const projectRes = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Task Assignment Project",
                description: "Test Description",
                startDate: today,
                dueDate: futureDate,
            });
        const projectId = projectRes.body.id;

        // Add assignee as project member
        await request(app)
            .post(`/projects/${projectId}/members`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({ userId: assigneeId });

        const taskRes = await request(app)
            .post("/tasks")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Assignment Test Task",
                description: "Test Description",
                projectId: projectId,
                priority: "medium",
                startDate: today,
                dueDate: futureDate,
            });
        taskId = taskRes.body.id;
    });

    describe("POST /tasks/:taskId/assign", () => {
        it("should handle user assignment", async () => {
            const response = await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: assigneeId });

            expect([200, 201]).toContain(response.status);
        });

        it("should reject invalid user", async () => {
            const response = await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: 99999 });

            expect(response.status).toBe(404);
            expect(response.body.errors).toContain("user not found");
        });

        it("should return 404 when task does not exist", async () => {
            const response = await request(app)
                .post(`/tasks/99999/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: assigneeId });

            expect(response.status).toBe(404);
            expect(response.body.errors).toContain("Task not found");
        });

        it("should return 400 when user is not a project member", async () => {
            // Create another user not in the project
            const anotherUserResponse = await request(app)
                .post("/auth/register")
                .send({
                    email: "outsider@example.com",
                    password: "SecurePass123!",
                    firstName: "Outsider",
                    lastName: "User",
                    telefonnummer: "1234567890",
                });

            const outsiderId = anotherUserResponse.body.user.id;

            const response = await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: outsiderId });

            expect(response.status).toBe(400);
            expect(response.body.errors).toContain("not a member");
        });
    });

    describe("DELETE /tasks/:taskId/unassign/:userId", () => {
        it("should handle user unassignment", async () => {
            // First assign a user
            await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: assigneeId });

            // Then unassign
            const response = await request(app)
                .delete(`/tasks/${taskId}/unassign/${assigneeId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(204);
        });

        it("should return 404 when task does not exist", async () => {
            const response = await request(app)
                .delete(`/tasks/99999/unassign/${assigneeId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
            expect(response.body.errors).toContain("Task not found");
        });

        it("should handle non-existent assignment", async () => {
            // Try to unassign a user who was never assigned
            const response = await request(app)
                .delete(`/tasks/${taskId}/unassign/99999`)
                .set("Authorization", `Bearer ${authToken}`);

            expect([204, 400, 404]).toContain(response.status);
        });
    });

    describe("GET /tasks/:taskId/users", () => {
        it("should get users assigned to task", async () => {
            // First assign a user
            await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: assigneeId });

            const response = await request(app)
                .get(`/tasks/${taskId}/users`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });
    });

    describe("GET /users/:userId/tasks", () => {
        it("should get tasks assigned to user", async () => {
            // First assign a task to user
            await request(app)
                .post(`/tasks/${taskId}/assign`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({ userId: assigneeId });

            const response = await request(app)
                .get(`/users/${assigneeId}/tasks`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });
    });
});
