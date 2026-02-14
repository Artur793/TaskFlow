import express, { Express } from "express";
import request from "supertest";
import cors from "cors";
import { createRoutes } from "../../../src/routes/routes";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { users } from "../../../src/database/schema/users.schema";
import { conversations } from "../../../src/database/schema/conversations.schema";
import { conversationParticipants } from "../../../src/database/schema/conversationParticipants.schema";
import { messages } from "../../../src/database/schema/messages.schema";
import { Database } from "../../../src/database/db";
import { UserRepository } from "../../../src/database/repository/user.repository";
import { ConversationRepository } from "../../../src/database/repository/conversation.repository";
import { MessageRepository } from "../../../src/database/repository/message.repository";
import { ConversationController } from "../../../src/controller/conversation.controller";
import { MessageController } from "../../../src/controller/message.controller";
import { AuthController } from "../../../src/controller/auth.controller";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { Jwt } from "../../../src/utils/jwt";
import { NotificationController } from "../../../src/controller/notification.controller";
import { NotificationRepository } from "../../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../../src/database/repository/userNotificationPreference.repository";
import { NotificationService } from "../../../src/services/notification.service";
import { EmailService } from "../../../src/services/email.service";

describe("Messages API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken: string;
    let userId: number;
    let user2Id: number;
    let user3Id: number;
    let conversationId: number;
    let conversationRepository: ConversationRepository;
    let messageRepository: MessageRepository;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });
        
        // Initialize database schema by attempting deletion (tables must exist)
        try {
            await db.delete(messages);
            await db.delete(conversationParticipants);
            await db.delete(conversations);
            await db.delete(users);
        } catch (error) {
            // Tables may not exist yet - this is expected on first run
            console.log("Note: Database tables may not exist yet, but will be created if needed");
        }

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

        const repositories = {
            user: new UserRepository(db),
            conversation: new ConversationRepository(db),
            message: new MessageRepository(db),
            notification: new NotificationRepository(db),
            userNotificationPreference: new UserNotificationPreferenceRepository(db),
        };

        conversationRepository = repositories.conversation;
        messageRepository = repositories.message;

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

        const authController = new AuthController(repositories.user, passwordHasher, jwt);
        const conversationController = new ConversationController(repositories.conversation);
        const messageController = new MessageController(repositories.message);
        const emailService = new EmailService();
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

        const router = createRoutes(
            null as any, // projectController
            authController,
            null as any, // userController
            null as any, // taskController
            null as any, // commentController
            null as any, // taskAssignmentController
            null as any, // projectMembersController
            notificationController,
            null as any, // fileController
            conversationController,
            messageController,
        );

        app.use(router);
    });

    beforeEach(async () => {
        // Clean database - delete in reverse order of FK dependencies
        // Use try-catch to handle cases where data doesn't exist
        try {
            await db.delete(messages);
        } catch (error) {
            console.log("Note: Could not delete messages, may already be empty");
        }
        try {
            await db.delete(conversationParticipants);
        } catch (error) {
            console.log("Note: Could not delete conversationParticipants, may already be empty");
        }
        try {
            await db.delete(conversations);
        } catch (error) {
            console.log("Note: Could not delete conversations, may already be empty");
        }
        try {
            await db.delete(users);
        } catch (error) {
            console.log("Note: Could not delete users, may already be empty");
        }

        // Register and login multiple test users
        const user1Response = await request(app).post("/auth/register").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "One",
            phoneNumber: "1111111111",
        });

        if (!user1Response.body.user) {
            throw new Error(`Failed to register user1. Status: ${user1Response.status}, Body: ${JSON.stringify(user1Response.body)}`);
        }

        userId = user1Response.body.user.id;

        const user2Response = await request(app).post("/auth/register").send({
            email: "user2@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "Two",
            phoneNumber: "2222222222",
        });

        if (!user2Response.body.user) {
            throw new Error(`Failed to register user2. Status: ${user2Response.status}, Body: ${JSON.stringify(user2Response.body)}`);
        }

        user2Id = user2Response.body.user.id;

        const user3Response = await request(app).post("/auth/register").send({
            email: "user3@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "Three",
            phoneNumber: "3333333333",
        });

        if (!user3Response.body.user) {
            throw new Error(`Failed to register user3. Status: ${user3Response.status}, Body: ${JSON.stringify(user3Response.body)}`);
        }

        user3Id = user3Response.body.user.id;

        // Login to get token for user1
        const loginResponse = await request(app).post("/auth/login").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
        });

        authToken = loginResponse.body.accessToken;

        // Create a conversation for testing
        const conversation = await conversationRepository.createDirectConversation(userId, user2Id);
        conversationId = conversation.id;
    });

    afterAll(async () => {
        try {
            await db.delete(messages);
            await db.delete(conversationParticipants);
            await db.delete(conversations);
            await db.delete(users);
        } catch (error) {
            // Ignore cleanup errors to avoid slow test shutdown
        } finally {
            await pool.end();
        }
    });

    describe("POST /messages", () => {
        it("should create a message in a conversation", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    content: "Hello, this is a test message!",
                    conversationId: conversationId,
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty("content", "Hello, this is a test message!");
            expect(response.body).toHaveProperty("userId", userId);
            expect(response.body).toHaveProperty("conversationId", conversationId);
        });

        it("should reject message creation without auth token", async () => {
            const response = await request(app)
                .post("/messages")
                .send({
                    content: "Test message",
                    conversationId: conversationId,
                });

            expect(response.status).toBe(401);
        });

        it("should reject message creation if user is not a participant", async () => {
            // Create a conversation between user2 and user3 (user1 is NOT a participant)
            const conversation = await conversationRepository.createDirectConversation(user2Id, user3Id);

            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    content: "Unauthorized message",
                    conversationId: conversation.id,
                });

            expect(response.status).toBe(403);
        });

        it("should validate required fields", async () => {
            const response = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    // Missing content and conversationId
                });

            expect(response.status).toBe(400);
        });
    });

    describe("GET /conversations/:conversationId/messages", () => {
        it("should return messages for a conversation", async () => {
            // Create messages
            await messageRepository.createMessage(userId, {
                content: "First message",
                conversationId: conversationId,
            });
            await messageRepository.createMessage(user2Id, {
                content: "Second message",
                conversationId: conversationId,
            });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Array);
            expect(response.body).toHaveLength(2);
        });

        it("should return messages in chronological order (oldest first)", async () => {
            const msg1 = await messageRepository.createMessage(userId, {
                content: "First",
                conversationId: conversationId,
            });

            const msg2 = await messageRepository.createMessage(user2Id, {
                content: "Second",
                conversationId: conversationId,
            });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            // Messages are reversed to oldest first
            expect(response.body[0].content).toBe("First");
            expect(response.body[1].content).toBe("Second");
        });

        it("should include author information", async () => {
            await messageRepository.createMessage(userId, {
                content: "Test message",
                conversationId: conversationId,
            });

            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body[0]).toHaveProperty("author");
            expect(response.body[0].author).toHaveProperty("firstName");
            expect(response.body[0].author).toHaveProperty("lastName");
        });

        it("should return empty array if no messages exist", async () => {
            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });

        it("should reject request without auth token", async () => {
            const response = await request(app).get(`/conversations/${conversationId}/messages`);

            expect(response.status).toBe(401);
        });

        it("should reject with 403 for non-existent conversation (not a participant)", async () => {
            const response = await request(app)
                .get("/conversations/99999/messages")
                .set("Authorization", `Bearer ${authToken}`);

            // Returns 403 because user is not participant of non-existent conversation
            expect(response.status).toBe(403);
        });

        it("should reject if user is not a participant", async () => {
            // Create a conversation between user2 and user3 (user1 is NOT a participant)
            const conversation = await conversationRepository.createDirectConversation(user2Id, user3Id);

            const response = await request(app)
                .get(`/conversations/${conversation.id}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe("Message Lifecycle", () => {
        it("should support sending and retrieving messages in sequence", async () => {
            // Send multiple messages
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    content: "Message 1",
                    conversationId: conversationId,
                });

            // Switch to user2
            const user2LoginResponse = await request(app).post("/auth/login").send({
                email: "user2@example.com",
                password: "SecurePassword123!",
            });
            const user2Token = user2LoginResponse.body.accessToken;

            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${user2Token}`)
                .send({
                    content: "Message 2",
                    conversationId: conversationId,
                });

            // Retrieve all messages
            const response = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveLength(2);
            // Messages are reversed to oldest first
            expect(response.body[0].content).toBe("Message 1");
            expect(response.body[1].content).toBe("Message 2");
        });
    });
});
