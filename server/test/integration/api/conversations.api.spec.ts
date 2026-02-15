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
import { prepareAuthentication } from "../../../src/middleware/auth.middleware";
import { DI } from "../../../src/dependency-injection";

describe("Conversations API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken1: string;
    let authToken2: string;
    let authToken3: string;
    let userId1: number;
    let userId2: number;
    let userId3: number;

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
        await db.delete(taskAssignments);
        await db.delete(comments);
        await db.delete(tasks);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);

        // Register three test users
        const registerResponse1 = await request(app).post("/auth/register").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "One",
            telefonnummer: "1234567890",
        });

        userId1 = registerResponse1.body.user.id;

        const loginResponse1 = await request(app).post("/auth/login").send({
            email: "user1@example.com",
            password: "SecurePassword123!",
        });

        authToken1 = loginResponse1.body.accessToken;

        const registerResponse2 = await request(app).post("/auth/register").send({
            email: "user2@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "Two",
            telefonnummer: "0987654321",
        });

        userId2 = registerResponse2.body.user.id;

        const loginResponse2 = await request(app).post("/auth/login").send({
            email: "user2@example.com",
            password: "SecurePassword123!",
        });

        authToken2 = loginResponse2.body.accessToken;

        const registerResponse3 = await request(app).post("/auth/register").send({
            email: "user3@example.com",
            password: "SecurePassword123!",
            firstName: "User",
            lastName: "Three",
            telefonnummer: "5555555555",
        });

        userId3 = registerResponse3.body.user.id;

        const loginResponse3 = await request(app).post("/auth/login").send({
            email: "user3@example.com",
            password: "SecurePassword123!",
        });

        authToken3 = loginResponse3.body.accessToken;
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("POST /conversations/direct - Create Direct Chat", () => {
        it("should create a direct conversation successfully", async () => {
            const response = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            expect(response.status).toBe(201);
            expect(response.body.id).toBeDefined();
            expect(response.body.isNew).toBe(true);
        });

        it("should reject creation without auth token", async () => {
            const response = await request(app).post("/conversations/direct").send({
                targetUserId: userId2,
            });

            expect(response.status).toBe(401);
        });

        it("should reject if user tries to chat with themselves", async () => {
            const response = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId1,
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBeDefined();
        });

        it("should return existing conversation if already exists", async () => {
            // Create first direct chat
            const response1 = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            expect(response1.status).toBe(201);
            const conversationId = response1.body.id;

            // Try to create the same chat again
            const response2 = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            expect(response2.status).toBe(200);
            expect(response2.body.id).toBe(conversationId);
            expect(response2.body.isNew).toBe(false);
        });

        it("should reject with invalid target user ID", async () => {
            const response = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: 99999,
                });

            // Should fail during validation or participant check
            expect(response.status).toBeGreaterThanOrEqual(400);
        });
    });

    describe("POST /conversations/group - Create Group Chat", () => {
        it("should create a group conversation successfully", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Test Group",
                    participantIds: [userId2, userId3],
                });

            expect(response.status).toBe(201);
            expect(response.body.id).toBeDefined();
        });

        it("should reject group creation without auth token", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .send({
                    name: "Test Group",
                    participantIds: [userId2, userId3],
                });

            expect(response.status).toBe(401);
        });

        it("should automatically include creator as a participant", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Test Group",
                    participantIds: [userId2],
                });

            expect(response.status).toBe(201);

            // Verify creator is in the group
            const conversationsResponse = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            const group = conversationsResponse.body.find((c: any) => c.id === response.body.id);
            expect(group).toBeDefined();
            expect(group.participants.some((p: any) => p.id === userId1)).toBe(true);
        });

        it("should include multiple participants", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Multi-User Group",
                    participantIds: [userId2, userId3],
                });

            expect(response.status).toBe(201);

            // Verify all participants are in the group
            const conversationsResponse = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            const group = conversationsResponse.body.find((c: any) => c.id === response.body.id);
            expect(group.participants.length).toBe(3); // creator + 2 others
        });

        it("should reject group with missing name", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    participantIds: [userId2],
                });

            expect(response.status).toBe(400);
        });

        it("should reject group with empty participant list", async () => {
            const response = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Empty Group",
                    participantIds: [],
                });

            // Validation schema requires at least 1 participant
            expect(response.status).toBe(400);
            expect(response.body.error).toBeDefined();
        });
    });

    describe("GET /conversations - Get My Conversations", () => {
        it("should return empty list for new user", async () => {
            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it("should reject without auth token", async () => {
            const response = await request(app).get("/conversations");

            expect(response.status).toBe(401);
        });

        it("should return user's direct conversations", async () => {
            // Create a direct conversation
            await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].type).toBe("DIRECT");
        });

        it("should return user's group conversations", async () => {
            // Create a group conversation
            await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Test Group",
                    participantIds: [userId2],
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].type).toBe("GROUP");
            expect(response.body[0].displayName).toBe("Test Group");
        });

        it("should format direct chat with partner name", async () => {
            // Create a direct conversation
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            const directChat = response.body.find((c: any) => c.type === "DIRECT");
            expect(directChat.displayName).toBe("User Two"); // Partner's name
        });

        it("should include participants information", async () => {
            // Create a direct conversation
            await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body[0].participants).toBeDefined();
            expect(Array.isArray(response.body[0].participants)).toBe(true);
            expect(response.body[0].participants.length).toBe(2);
        });

        it("should show last message in conversation", async () => {
            // Create a direct conversation
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            // Send a message
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: convResponse.body.id,
                    content: "Test message",
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body[0].lastMessage).toBeDefined();
            expect(response.body[0].lastMessage.content).toBe("Test message");
        });

        it("should not show conversations user is not part of", async () => {
            // User1 creates a conversation with User2
            await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            // User3 should not see this conversation
            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken3}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });
    });

    describe("PATCH /conversations/:id - Update Conversation", () => {
        it("should update group chat name successfully", async () => {
            // Create a group conversation
            const convResponse = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Old Group Name",
                    participantIds: [userId2],
                });

            const conversationId = convResponse.body.id;

            const response = await request(app)
                .patch(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "New Group Name",
                });

            expect(response.status).toBe(200);
            expect(response.body.name).toBe("New Group Name");
        });

        it("should reject update without auth token", async () => {
            const response = await request(app)
                .patch("/conversations/1")
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(401);
        });

        it("should reject if user is not a participant", async () => {
            // Create a group conversation between User1 and User2
            const convResponse = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Private Group",
                    participantIds: [userId2],
                });

            const conversationId = convResponse.body.id;

            // User3 tries to update it
            const response = await request(app)
                .patch(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken3}`)
                .send({
                    name: "Hacked Name",
                });

            expect(response.status).toBe(403);
        });

        it("should reject if trying to rename direct chat", async () => {
            // Create a direct conversation
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const conversationId = convResponse.body.id;

            const response = await request(app)
                .patch(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(400);
        });

        it("should reject if conversation not found", async () => {
            const response = await request(app)
                .patch("/conversations/99999")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "New Name",
                });

            expect(response.status).toBe(404);
        });

        it("should allow any participant to update group name", async () => {
            // Create a group conversation
            const convResponse = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Shared Group",
                    participantIds: [userId2, userId3],
                });

            const conversationId = convResponse.body.id;

            // User2 updates the name
            const response = await request(app)
                .patch(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken2}`)
                .send({
                    name: "Updated by User2",
                });

            expect(response.status).toBe(200);
            expect(response.body.name).toBe("Updated by User2");
        });
    });

    describe("DELETE /conversations/:id - Delete Conversation", () => {
        it("should delete a conversation successfully", async () => {
            // Create a conversation
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const conversationId = convResponse.body.id;

            const response = await request(app)
                .delete(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(204);

            // Verify conversation is deleted
            const getResponse = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(getResponse.body.length).toBe(0);
        });

        it("should reject deletion without auth token", async () => {
            const response = await request(app).delete("/conversations/1");

            expect(response.status).toBe(401);
        });

        it("should reject if user is not a participant", async () => {
            // Create a conversation between User1 and User2
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const conversationId = convResponse.body.id;

            // User3 tries to delete it
            const response = await request(app)
                .delete(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken3}`);

            expect(response.status).toBe(403);
        });

        it("should reject if conversation not found", async () => {
            const response = await request(app)
                .delete("/conversations/99999")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(404);
        });

        it("should delete associated messages when conversation is deleted", async () => {
            // Create a conversation
            const convResponse = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const conversationId = convResponse.body.id;

            // Add a message
            await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Test message",
                });

            // Delete conversation
            const deleteResponse = await request(app)
                .delete(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(deleteResponse.status).toBe(204);

            // Try to get messages from deleted conversation
            const messageResponse = await request(app)
                .get(`/conversations/${conversationId}/messages`)
                .set("Authorization", `Bearer ${authToken1}`);

            // Should return 403 or 404 since user is no longer a participant
            expect(messageResponse.status).toBeGreaterThanOrEqual(400);
        });

        it("should allow any participant to delete a group conversation", async () => {
            // Create a group conversation
            const convResponse = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Test Group",
                    participantIds: [userId2],
                });

            const conversationId = convResponse.body.id;

            // User2 deletes the conversation
            const response = await request(app)
                .delete(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken2}`);

            expect(response.status).toBe(204);
        });
    });

    describe("Conversation Management Flow", () => {
        it("should handle complete conversation lifecycle", async () => {
            // 1. Create a group conversation
            const createResponse = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Project Discussion",
                    participantIds: [userId2, userId3],
                });

            expect(createResponse.status).toBe(201);
            const conversationId = createResponse.body.id;

            // 2. Get conversations
            const getConvResponse = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(getConvResponse.status).toBe(200);
            expect(getConvResponse.body.length).toBe(1);

            // 3. Send messages
            const msgResponse = await request(app)
                .post("/messages")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    conversationId: conversationId,
                    content: "Let's discuss the project",
                });

            expect(msgResponse.status).toBe(201);

            // 4. Update conversation name
            const updateResponse = await request(app)
                .patch(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken2}`)
                .send({
                    name: "Final Project Discussion",
                });

            expect(updateResponse.status).toBe(200);

            // 5. Delete conversation
            const deleteResponse = await request(app)
                .delete(`/conversations/${conversationId}`)
                .set("Authorization", `Bearer ${authToken1}`);

            expect(deleteResponse.status).toBe(204);

            // 6. Verify deletion
            const finalGetResponse = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(finalGetResponse.body.length).toBe(0);
        });

        it("should handle multiple conversations per user", async () => {
            // User1 creates multiple conversations
            const directConv = await request(app)
                .post("/conversations/direct")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    targetUserId: userId2,
                });

            const groupConv = await request(app)
                .post("/conversations/group")
                .set("Authorization", `Bearer ${authToken1}`)
                .send({
                    name: "Team Group",
                    participantIds: [userId2, userId3],
                });

            const response = await request(app)
                .get("/conversations")
                .set("Authorization", `Bearer ${authToken1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(2);

            const types = response.body.map((c: any) => c.type);
            expect(types).toContain("DIRECT");
            expect(types).toContain("GROUP");
        });
    });
});
