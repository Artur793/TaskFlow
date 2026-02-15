import express, { Express } from "express";
import request from "supertest";
import cors from "cors";
import { createRoutes } from "../../../src/routes/routes";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { users } from "../../../src/database/schema/users.schema";
import { conversations } from "../../../src/database/schema/conversations.schema";
import { messages } from "../../../src/database/schema/messages.schema";
import { conversationParticipants } from "../../../src/database/schema/conversationParticipants.schema";
import { projects } from "../../../src/database/schema/projects.schema";
import { projectMembers } from "../../../src/database/schema/projectMembers.schema";
import { tasks } from "../../../src/database/schema/tasks.schema";
import { taskAssignments } from "../../../src/database/schema/taskAssignments.schema";
import { comments } from "../../../src/database/schema/comments.schema";
import { notifications } from "../../../src/database/schema/notifications.schema";
import { Database } from "../../../src/database/db";
import { UserRepository } from "../../../src/database/repository/user.repository";
import { MessageRepository } from "../../../src/database/repository/message.repository";
import { ConversationRepository } from "../../../src/database/repository/conversation.repository";
import { AuthController } from "../../../src/controller/auth.controller";
import { UserController } from "../../../src/controller/user.controller";
import { MessageController } from "../../../src/controller/message.controller";
import { ConversationController } from "../../../src/controller/conversation.controller";
import { CreateProjectController } from "../../../src/controller/project.controller";
import { TaskController } from "../../../src/controller/task.controller";
import { CommentController } from "../../../src/controller/comment.controller";
import { TaskAssignmentController } from "../../../src/controller/taskAssignment.controller";
import { ProjectMembersController } from "../../../src/controller/projectMembers.controller";
import { NotificationController } from "../../../src/controller/notification.controller";
import { FileController } from "../../../src/controller/file.controller";
import { ProjectRepository } from "../../../src/database/repository/project.repository";
import { TaskRepository } from "../../../src/database/repository/task.repository";
import { CommentRepository } from "../../../src/database/repository/comment.repository";
import { TaskAssignmentRepository } from "../../../src/database/repository/taskAssignment.repository";
import { ProjectMemberRepository } from "../../../src/database/repository/projectMembers.repository";
import { NotificationRepository } from "../../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../../src/database/repository/userNotificationPreference.repository";
import { FileRepository } from "../../../src/database/repository/file.repository";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { EmailService } from "../../../src/services/email.service";
import { Jwt } from "../../../src/utils/jwt";
import { NotificationService } from "../../../src/services/notification.service";

describe("Messages API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken1: string;
    let authToken2: string;
    let userId1: number;
    let userId2: number;
    let conversationId: number;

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
        // Clean database in reverse order of dependencies
        await db.delete(conversations);
        await db.delete(notifications);
        await db.delete(comments);
        await db.delete(taskAssignments);
        await db.delete(tasks);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);

        // Register first test user
        const registerResponse1 = await request(app).post("/auth/register").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "One",
            telefonnummer: "1234567890",
        });

        userId1 = registerResponse1.body.user.id;

        // Login first user
        const loginResponse1 = await request(app).post("/auth/login").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
        });

        authToken1 = loginResponse1.body.accessToken;

        // Register second test user
        const registerResponse2 = await request(app).post("/auth/register").send({
            email: "user2@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "Two",
            telefonnummer: "0987654321",
        });

        userId2 = registerResponse2.body.user.id;

        // Login second user
        const loginResponse2 = await request(app).post("/auth/login").send({
            email: "user2@example.com",
            password: "SecurePassword123!",
        });

        authToken2 = loginResponse2.body.accessToken;

        // Create a direct conversation between user1 and user2
        const conversationResponse = await request(app)
            .post("/conversations/direct")
            .set("Authorization", `Bearer ${authToken1}`)
            .send({
                targetUserId: userId2,
            });

        conversationId = conversationResponse.body.id;
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("POST /messages - Create Message", () => {
        it("should create a new message successfully", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Hello, this is a test message!",
                });

            expect(response.status).toBe(201);
            expect(response.body).toMatchObject({
                content: "Hello, this is a test message!",
                conversationId: conversationId,
                userId: userId1,
            });
            expect(response.body.id).toBeDefined();
            expect(response.body.createdAt).toBeDefined();
        });

        it("should reject message creation without auth token", async () => {
            const response = await request(app)
                .post("/messages")
                .send({
                    conversationId: conversationId,
                    content: "Hello, this is a test message!",
                });

            expect(response.status).toBe(401);
        });

        it("should reject message if user is not a conversation participant", async () => {
            // Register a third user
            const registerResponse = await request(app).post("/auth/register").send({
                email: "user3@example.com",
                password: "SecurePassword123!",
                firstName: "User",
                lastName: "Three",
                telefonnummer: "5555555555",
            });

            const user3Id = registerResponse.body.user.id;

            const loginResponse = await request(app).post("/auth/login").send({
                email: "user3@example.com",
                password: "SecurePassword123!",
            });

            const authToken3 = loginResponse.body.accessToken;

            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken3}`)
                .send({
                    conversationId: conversationId,
                    content: "I should not be able to send this!",
                });

            expect(response.status).toBe(403);
            expect(response.body.error).toBeDefined();
        });

        it("should reject message with missing content", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                });

            expect(response.status).toBe(400);
        });

        it("should reject message with invalid conversation ID", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: 99999,
                    content: "Test message",
                });

            expect(response.status).toBe(403);
        });

        it("should store message with default isRead as false", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Test message",
                });

            expect(response.status).toBe(201);
            expect(response.body.isRead).toBe(false);
        });

        it("should allow both conversation participants to send messages", async () => {
            // User 1 sends message
            const response1 = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Message from user 1",
                });

            expect(response1.status).toBe(201);

            // User 2 sends message
            const response2 = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken2}`)
                .send({
                    conversationId: conversationId,
                    content: "Message from user 2",
                });

            expect(response2.status).toBe(201);
        });
    });

    describe("GET /conversations/:conversationId/messages - Get Messages", () => {
        it("should retrieve messages from a conversation", async () => {
            // Create some messages
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "First message",
                });

            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken2}`)
                .send({
                    conversationId: conversationId,
                    content: "Second message",
                });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
        });

        it("should return messages in ascending order (oldest first)", async () => {
            // Create messages with slight delays
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Message 1",
                });

            await new Promise((resolve) => setTimeout(resolve, 100));

            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Message 2",
                });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            // Messages are reversed by controller, so oldest should be first
            expect(response.body[0].content).toBe("Message 1");
            expect(response.body[1].content).toBe("Message 2");
        });

        it("should reject message retrieval without auth token", async () => {
            const response = await request(app).get(`/conversations/${conversationId}/messages`);

            expect(response.status).toBe(401);
        });

        it("should reject message retrieval if user is not a conversation participant", async () => {
            // Register a third user who is not part of the conversation
            const registerResponse = await request(app).post("/auth/register").send({
                email: "user3@example.com",
                password: "SecurePassword123!",
                firstName: "User",
                lastName: "Three",
                telefonnummer: "5555555555",
            });

            const loginResponse = await request(app).post("/auth/login").send({
                email: "user3@example.com",
                password: "SecurePassword123!",
            });

            const authToken3 = loginResponse.body.accessToken;

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken3}`);

            expect(response.status).toBe(403);
            expect(response.body.error).toBeDefined();
        });

        it("should reject message retrieval with invalid conversation ID", async () => {
            const response = await request(app)
                .get("/conversations/invalid/messages")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(400);
        });

        it("should return empty array for conversation with no messages", async () => {
            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it("should include author information in messages", async () => {
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Test message",
                });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body[0].author).toBeDefined();
            expect(response.body[0].author.id).toBe(userId1);
            expect(response.body[0].author.firstName).toBe("User");
            expect(response.body[0].author.lastName).toBe("One");
        });

        it("should limit messages to 50 by default", async () => {
            // Create 60 messages
            for (let i = 1; i <= 60; i++) {
                await request(app)
                    .post("/messages")
                    .set("Authorization", `Bearer ${authToken1}`)
                    .send({
                        conversationId: conversationId,
                        content: `Message ${i}`,
                    });
            }

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBeLessThanOrEqual(50);
        });
    });

    describe("Message Flow - Complete Conversation", () => {
        it("should complete a full message exchange between two users", async () => {
            // User 1 sends first message
            const msg1Response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Hi User 2!",
                });

            expect(msg1Response.status).toBe(201);
            expect(msg1Response.body.userId).toBe(userId1);

            // User 2 sends reply
            const msg2Response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken2}`)
                .send({
                    conversationId: conversationId,
                    content: "Hi User 1! How are you?",
                });

            expect(msg2Response.status).toBe(201);
            expect(msg2Response.body.userId).toBe(userId2);

            // User 1 sends another message
            const msg3Response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "I'm doing great, thanks!",
                });

            expect(msg3Response.status).toBe(201);

            // Retrieve all messages
            const messagesResponse = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(messagesResponse.status).toBe(200);
            expect(messagesResponse.body.length).toBe(3);
            expect(messagesResponse.body[0].content).toBe("Hi User 2!");
            expect(messagesResponse.body[1].content).toBe("Hi User 1! How are you?");
            expect(messagesResponse.body[2].content).toBe("I'm doing great, thanks!");
        });
    });

    describe("GET /messages/unread-count", () => {
        it("should return unread count for user", async () => {
            const response = await request(app)
                .get("/messages/unread-count")
                .set("Authorization", `Bearer ${authToken1}`);
            expect(response.status).toBe(200);
            expect(response.body.unreadCount).toBeDefined();
            expect(response.body.unreadCount >= 0).toBe(true);
        });

        it("should return 401 when user is not authenticated", async () => {
            const response = await request(app)
                .get("/messages/unread-count");
            expect(response.status).toBe(401);
        });
    });

    describe("PATCH /conversations/:conversationId/read - Mark Conversation as Read", () => {
        it("should mark conversation as read", async () => {
            const response = await request(app)
                .patch(`/conversations/${conversationId}/read`)
                .set("Authorization", `Bearer ${authToken1}`);
            expect(response.status).toBe(204);
        });

        it("should return 401 when user is not authenticated", async () => {
            const response = await request(app)
                .patch(`/conversations/${conversationId}/read`);
            expect(response.status).toBe(401);
        });

        it("should return 400 when conversation ID is invalid", async () => {
            const response = await request(app)
                .patch(`/conversations/invalid/read`)
                .set("Authorization", `Bearer ${authToken1}`);
            expect(response.status).toBe(400);
        });

        it("should return 403 when user is not a conversation participant", async () => {
            // Register another user not in the conversation
            const anotherUserResponse = await request(app)
                .post("/auth/register")
                .send({
                    email: "unrelated@example.com",
                    password: "SecurePass123!",
                    firstName: "Unrelated",
                    lastName: "User",
                    telefonnummer: "1234567890",
                });

            const anotherLoginResponse = await request(app)
                .post("/auth/login")
                .send({
                    email: "unrelated@example.com",
                    password: "SecurePass123!",
                });

            const anotherUserToken = anotherLoginResponse.body.accessToken;

            const response = await request(app)
                .patch(`/conversations/${conversationId}/read`)
                .set("Authorization", `Bearer ${anotherUserToken}`);
            expect(response.status).toBe(403);
        });

        it("should mark conversation as read successfully", async () => {
            // Send a message first
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Test message for read status",
                });

            // Mark as read
            const response = await request(app)
                .patch(`/conversations/${conversationId}/read`)
                .set("Authorization", `Bearer ${authToken1}`);
            
            expect(response.status).toBe(204);
        });
    });
});
