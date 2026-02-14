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
import { CreateProjectController } from "../../../src/controller/project.controller";
import { UserController } from "../../../src/controller/user.controller";
import { TaskController } from "../../../src/controller/task.controller";
import { CommentController } from "../../../src/controller/comment.controller";
import { TaskAssignmentController } from "../../../src/controller/taskAssignment.controller";
import { ProjectMembersController } from "../../../src/controller/projectMembers.controller";
import { FileController } from "../../../src/controller/file.controller";
import { NotificationController } from "../../../src/controller/notification.controller";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { Jwt } from "../../../src/utils/jwt";
import { ProjectRepository } from "../../../src/database/repository/project.repository";
import { TaskRepository } from "../../../src/database/repository/task.repository";
import { CommentRepository } from "../../../src/database/repository/comment.repository";
import { TaskAssignmentRepository } from "../../../src/database/repository/taskAssignment.repository";
import { ProjectMemberRepository } from "../../../src/database/repository/projectMembers.repository";
import { FileRepository } from "../../../src/database/repository/file.repository";
import { NotificationRepository } from "../../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../../src/database/repository/userNotificationPreference.repository";
import { NotificationService } from "../../../src/services/notification.service";
import { EmailService } from "../../../src/services/email.service";

describe("Conversations API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken: string;
    let userId: number;
    let user2Id: number;
    let user3Id: number;
    let conversationRepository: ConversationRepository;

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

        conversationRepository = repositories.conversation;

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
        const fileController = new FileController(repositories.file, repositories.project);
        const conversationController = new ConversationController(repositories.conversation);
        const messageController = new MessageController(repositories.message);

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

    describe("POST /conversations/direct", () => {
        it("should create a direct conversation with another user", async () => {
            const response = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    targetUserId: user2Id,
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty("id");
            expect(response.body).toHaveProperty("isNew", true);
        });

        it("should reject creating direct conversation without auth token", async () => {
            const response = await request(app)
                .post("/conversations/direct")
                .send({
                    targetUserId: user2Id,
                });

            expect(response.status).toBe(401);
        });

        it("should return existing direct conversation if already exists", async () => {
            // Create first conversation
            const first = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    targetUserId: user2Id,
                });

            // Try to create same conversation again
            const second = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    targetUserId: user2Id,
                });

            expect(first.body.id).toBe(second.body.id);
        });
    });

    describe("POST /conversations/group", () => {
        it("should create a group conversation", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    name: "Team Chat",
                    participantIds: [user2Id, user3Id],
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty("id");
        });

        it("should reject group conversation without auth token", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .send({
                    name: "Team Chat",
                    participantIds: [user2Id, user3Id],
                });

            expect(response.status).toBe(401);
        });

        it("should validate required fields", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    // Missing name and participantIds
                });

            expect(response.status).toBe(400);
        });
    });

    describe("GET /conversations", () => {
        it("should return all conversations for authenticated user", async () => {
            // Create a direct conversation
            await conversationRepository.createDirectConversation(userId, user2Id);
            // Create a group conversation
            await conversationRepository.createGroupConversation(userId, "Team", [user2Id]);

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Array);
            expect(response.body.length).toBeGreaterThanOrEqual(2);
        });

        it("should return empty array if user has no conversations", async () => {
            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });

        it("should reject request without auth token", async () => {
            const response = await request(app).get("/conversations");

            expect(response.status).toBe(401);
        });

        it("should not return conversations where user is not a participant", async () => {
            // Create a conversation between user2 and user3 (not including user1)
            await conversationRepository.createDirectConversation(user2Id, user3Id);

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual([]);
        });
    });

    describe("PATCH /conversations/:id", () => {
        it("should update conversation name", async () => {
            const conversation = await conversationRepository.createGroupConversation(
                userId,
                "Old Name",
                [user2Id]
            );

            const response = await request(app)
                .patch(`/conversations/${conversation.id}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty("name", "New Name");
        });

        it("should return 404 for non-existent conversation", async () => {
            const response = await request(app)
                .patch("/conversations/99999")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(404);
        });

        it("should reject request without auth token", async () => {
            const conversation = await conversationRepository.createGroupConversation(
                userId,
                "Old Name",
                [user2Id]
            );

            const response = await request(app)
                .patch(`/conversations/${conversation.id}`)
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(401);
        });
    });

    describe("DELETE /conversations/:id", () => {
        it("should delete a conversation", async () => {
            const conversation = await conversationRepository.createDirectConversation(userId, user2Id);

            const response = await request(app)
                .delete(`/conversations/${conversation.id}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(204);

            // Verify deletion
            const getResponse = await request(app)
                .get(`/conversations`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(getResponse.status).toBe(200);
            expect(getResponse.body).toEqual([]);
        });

        it("should return 404 for non-existent conversation", async () => {
            const response = await request(app)
                .delete("/conversations/99999")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(404);
        });

        it("should reject request without auth token", async () => {
            const conversation = await conversationRepository.createDirectConversation(userId, user2Id);

            const response = await request(app).delete(`/conversations/${conversation.id}`);

            expect(response.status).toBe(401);
        });
    });
});
