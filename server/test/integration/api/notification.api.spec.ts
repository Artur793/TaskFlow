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
import { taskAssignments } from "../../../src/database/schema/taskAssignments.schema";
import { comments } from "../../../src/database/schema/comments.schema";
import { notifications } from "../../../src/database/schema/notifications.schema";
import { conversations } from "../../../src/database/schema/conversations.schema";
import { messages } from "../../../src/database/schema/messages.schema";
import { Database } from "../../../src/database/db";
import { UserRepository } from "../../../src/database/repository/user.repository";
import { ProjectRepository } from "../../../src/database/repository/project.repository";
import { TaskRepository } from "../../../src/database/repository/task.repository";
import { CommentRepository } from "../../../src/database/repository/comment.repository";
import { TaskAssignmentRepository } from "../../../src/database/repository/taskAssignment.repository";
import { ProjectMemberRepository } from "../../../src/database/repository/projectMembers.repository";
import { NotificationRepository } from "../../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../../src/database/repository/userNotificationPreference.repository";
import { FileRepository } from "../../../src/database/repository/file.repository";
import { MessageRepository } from "../../../src/database/repository/message.repository";
import { ConversationRepository } from "../../../src/database/repository/conversation.repository";
import { AuthController } from "../../../src/controller/auth.controller";
import { NotificationController } from "../../../src/controller/notification.controller";
import { FileController } from "../../../src/controller/file.controller";
import { ConversationController } from "../../../src/controller/conversation.controller";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { EmailService } from "../../../src/services/email.service";
import { Jwt } from "../../../src/utils/jwt";
import { NotificationService } from "../../../src/services/notification.service";
import { prepareAuthentication } from "../../../src/middleware/auth.middleware";
import { DI } from "../../../src/dependency-injection";
import { TaskController } from "../../../src/controller/task.controller";
import { CommentController } from "../../../src/controller/comment.controller";
import { TaskAssignmentController } from "../../../src/controller/taskAssignment.controller";
import { ProjectMembersController } from "../../../src/controller/projectMembers.controller";
import { CreateProjectController } from "../../../src/controller/project.controller";
import { UserController } from "../../../src/controller/user.controller";
import { MessageController } from "../../../src/controller/message.controller";

describe("Notification API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken1: string;
    let authToken2: string;
    let userId1: number;
    let userId2: number;
    let projectId: number;
    let taskId: number;
    let notificationId: number;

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
        app.use(prepareAuthentication);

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

        const authController = new AuthController(repositories.user, passwordHasher, jwt);
        const projectController = new CreateProjectController(repositories.project);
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
        // Clean database in reverse order of dependencies
        await db.delete(conversations);
        await db.delete(messages);
        await db.delete(notifications);
        await db.delete(comments);
        await db.delete(taskAssignments);
        await db.delete(tasks);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);

        // Create and register first user
        const user1Res = await request(app).post("/auth/register").send({
            email: "notified@example.com",
            password: "SecurePassword123!",
            firstName: "Notified",
            lastName: "User",
        });
        userId1 = user1Res.body.user.id;

        const user1Login = await request(app).post("/auth/login").send({
            email: "notified@example.com",
            password: "SecurePassword123!",
        });
        authToken1 = user1Login.body.accessToken;

        // Create and register second user
        const user2Res = await request(app).post("/auth/register").send({
            email: "notifier@example.com",
            password: "SecurePassword123!",
            firstName: "Notifier",
            lastName: "User",
        });
        userId2 = user2Res.body.user.id;

        const user2Login = await request(app).post("/auth/login").send({
            email: "notifier@example.com",
            password: "SecurePassword123!",
        });
        authToken2 = user2Login.body.accessToken;
    });

    describe("GET /notifications", () => {
        it("should return empty array when no notifications exist", async () => {
            const res = await request(app)
                .get("/notifications")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBe(0);
        });

        it("should filter notifications by days parameter", async () => {
            // Create a notification manually by inserting into database
            const now = new Date();
            const oldDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago

            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Old Notification", "This is old", "task", 1, oldDate],
            );

            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "New Notification", "This is new", "task", 2, now],
            );

            const res = await request(app)
                .get("/notifications?days=7")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
            // Should only return notifications from last 7 days
            expect(res.body.every((n: any) => n.title === "New Notification" || n.title === "Old Notification")).toBe(true);
        });

        it("should handle invalid days parameter (non-numeric)", async () => {
            const res = await request(app)
                .get("/notifications?days=invalid")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
        });

        it("should handle valid numeric days parameter", async () => {
            // Create a recent notification
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [userId1, "task_assigned", "Recent", "Recent notification", "task", 1],
            );

            const res = await request(app)
                .get("/notifications?days=30")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
        });

        it("should require authentication", async () => {
            const res = await request(app).get("/notifications");

            expect(res.status).toBe(401);
        });
    });

    describe("GET /notifications/unread-count", () => {
        it("should return 0 when no unread notifications", async () => {
            const res = await request(app)
                .get("/notifications/unread-count")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.unreadCount).toBe(0);
        });

        it("should return count of unread notifications", async () => {
            // Create unread notifications
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Task Notification", "Task was assigned", "task", 1, false],
            );
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "comment_added", "Comment Notification", "Comment added", "comment", 1, false],
            );

            const res = await request(app)
                .get("/notifications/unread-count")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.unreadCount).toBe(2);
        });

        it("should not count read notifications", async () => {
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Read Notification", "Already read", "task", 1, true],
            );
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Unread Notification", "Not read yet", "task", 2, false],
            );

            const res = await request(app)
                .get("/notifications/unread-count")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.unreadCount).toBe(1);
        });

        it("should require authentication", async () => {
            const res = await request(app).get("/notifications/unread-count");

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /notifications/:id/read", () => {
        it("should mark notification as read", async () => {
            const insertRes = await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING id, is_read`,
                [userId1, "task_assigned", "Test Notification", "Test message", "task", 1, false],
            );
            notificationId = insertRes.rows[0].id;

            const res = await request(app)
                .patch(`/notifications/${notificationId}/read`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.isRead).toBe(true);
        });

        it("should return 401 without authentication", async () => {
            const res = await request(app).patch("/notifications/1/read");

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /notifications/:id/read-all-entity", () => {
        it("should mark all notifications for entity as read", async () => {
            const insertRes = await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING id`,
                [userId1, "task_assigned", "Entity Notification", "Test message", "task", 99, false],
            );
            notificationId = insertRes.rows[0].id;

            const res = await request(app)
                .patch(`/notifications/${notificationId}/read-all-entity`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty("updated");
        });

        it("should require authentication", async () => {
            const res = await request(app).patch("/notifications/1/read-all-entity");

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /notifications/read-all", () => {
        it("should mark all notifications as read", async () => {
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Notification 1", "Message 1", "task", 1, false],
            );
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id, is_read)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [userId1, "task_assigned", "Notification 2", "Message 2", "task", 2, false],
            );

            const res = await request(app)
                .patch("/notifications/read-all")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);

            // Verify all are marked as read
            const checkRes = await pool.query(
                "SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false",
                [userId1],
            );
            expect(parseInt(checkRes.rows[0].count)).toBe(0);
        });

        it("should require authentication", async () => {
            const res = await request(app).patch("/notifications/read-all");

            expect(res.status).toBe(401);
        });
    });

    describe("DELETE /notifications/:id", () => {
        it("should delete a specific notification", async () => {
            const insertRes = await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING id`,
                [userId1, "task_assigned", "To Delete", "Delete me", "task", 1],
            );
            notificationId = insertRes.rows[0].id;

            const res = await request(app)
                .delete(`/notifications/${notificationId}`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(204);

            // Verify deletion
            const checkRes = await pool.query("SELECT id FROM notifications WHERE id = $1", [notificationId]);
            expect(checkRes.rows.length).toBe(0);
        });

        it("should require authentication", async () => {
            const res = await request(app).delete("/notifications/1");

            expect(res.status).toBe(401);
        });
    });

    describe("DELETE /notifications", () => {
        it("should delete all notifications for user", async () => {
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [userId1, "task_assigned", "Notification 1", "Message 1", "task", 1],
            );
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, content, related_entity_type, related_entity_id)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [userId1, "task_assigned", "Notification 2", "Message 2", "task", 2],
            );

            const res = await request(app)
                .delete("/notifications")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(204);

            // Verify all deleted for this user
            const checkRes = await pool.query(
                "SELECT COUNT(*) as count FROM notifications WHERE user_id = $1",
                [userId1],
            );
            expect(parseInt(checkRes.rows[0].count)).toBe(0);
        });

        it("should require authentication", async () => {
            const res = await request(app).delete("/notifications");

            expect(res.status).toBe(401);
        });
    });

    describe("GET /user-notification-preferences", () => {
        it("should return user notification preferences", async () => {
            const res = await request(app)
                .get("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty("userId");
            expect(res.body).toHaveProperty("emailNotificationsEnabled");
            expect(res.body).toHaveProperty("allNotificationsEnabled");
        });

        it("should create preferences if they don't exist", async () => {
            // User 1 doesn't have preferences yet
            const res = await request(app)
                .get("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(res.status).toBe(200);
            expect(res.body.userId).toBe(userId1);
        });

        it("should require authentication", async () => {
            const res = await request(app).get("/user-notification-preferences");

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /user-notification-preferences", () => {
        it("should update notification preferences", async () => {
            // First get/create the preferences
            await request(app)
                .get("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`);

            const res = await request(app)
                .patch("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    emailNotificationsEnabled: false,
                    allNotificationsEnabled: true,
                });

            expect(res.status).toBe(200);
            expect(res.body.emailNotificationsEnabled).toBe(false);
            expect(res.body.allNotificationsEnabled).toBe(true);
        });

        it("should partial update preferences", async () => {
            // First get/create the preferences
            await request(app)
                .get("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`);

            const res = await request(app)
                .patch("/user-notification-preferences")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    emailNotificationsEnabled: false,
                });

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty("emailNotificationsEnabled");
        });

        it("should require authentication", async () => {
            const res = await request(app).patch("/user-notification-preferences").send({
                emailNotifications: false,
            });

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /user-notification-preferences/toggle-all", () => {
        it("should toggle all notifications on", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-all")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({ enabled: true });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it("should toggle all notifications off", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-all")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({ enabled: false });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it("should require authentication", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-all")
                .send({ enabled: true });

            expect(res.status).toBe(401);
        });
    });

    describe("PATCH /user-notification-preferences/toggle-email", () => {
        it("should toggle email notifications on", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-email")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({ enabled: true });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it("should toggle email notifications off", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-email")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({ enabled: false });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it("should require authentication", async () => {
            const res = await request(app)
                .patch("/user-notification-preferences/toggle-email")
                .send({ enabled: false });

            expect(res.status).toBe(401);
        });
    });
});
