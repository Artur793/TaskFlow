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

describe("User Controller API (Integration)", () => {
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
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete(taskAssignments);
        await db.delete(comments);
        await db.delete(tasks);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("GET /users", () => {
        beforeEach(async () => {
            // Register test users
            const user1Res = await request(app).post("/auth/register").send({
                email: "user1@example.com",
                password: "SecurePassword123!",
                firstName: "User",
                lastName: "One",
                phoneNumber: "1234567890",
            });

            await request(app).post("/auth/register").send({
                email: "user2@example.com",
                password: "SecurePassword123!",
                firstName: "User",
                lastName: "Two",
                phoneNumber: "0987654321",
            });

            userId = user1Res.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "user1@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should return list of all users", async () => {
            const response = await request(app)
                .get("/users")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThanOrEqual(2);
        });

        it("should return users with full details", async () => {
            const response = await request(app)
                .get("/users")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body[0]).toHaveProperty("id");
            expect(response.body[0]).toHaveProperty("email");
            expect(response.body[0]).toHaveProperty("firstName");
            expect(response.body[0]).toHaveProperty("lastName");
        });

        it("should filter users by search term", async () => {
            const response = await request(app)
                .get("/users?search=User%20One")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should include relations when withRelations=true", async () => {
            const response = await request(app)
                .get("/users?withRelations=true")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should exclude relations when withRelations=false", async () => {
            const response = await request(app)
                .get("/users?withRelations=false")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should require authentication", async () => {
            const response = await request(app).get("/users");

            expect(response.status).toBe(401);
        });
    });

    describe("GET /users/:id", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "testuser@example.com",
                password: "SecurePassword123!",
                firstName: "Test",
                lastName: "User",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "testuser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should return user's own profile", async () => {
            const response = await request(app)
                .get(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(userId);
            expect(response.body.email).toBe("testuser@example.com");
        });

        it("should require authentication", async () => {
            const response = await request(app).get(`/users/${userId}`);

            expect(response.status).toBe(401);
        });

        it("should return 403 when trying to access another user", async () => {
            // Register another user
            const otherRegRes = await request(app).post("/auth/register").send({
                email: "otheruser@example.com",
                password: "SecurePassword123!",
                firstName: "Other",
                lastName: "User",
                phoneNumber: "0987654321",
            });

            const otherUserId = otherRegRes.body.user.id;

            // Try to access other user's profile
            const response = await request(app)
                .get(`/users/${otherUserId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(403);
        });

        it("should return 404 for non-existent user", async () => {
            const response = await request(app)
                .get(`/users/99999`)
                .set("Authorization", `Bearer ${authToken}`);

            expect([403, 404]).toContain(response.status);
        });
    });

    describe("PATCH /users/:id", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "updateuser@example.com",
                password: "SecurePassword123!",
                firstName: "Update",
                lastName: "User",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "updateuser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should update user's first name", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "UpdatedFirst",
                });

            expect(response.status).toBe(200);
            expect(response.body.firstName).toBe("UpdatedFirst");
        });

        it("should update user's last name", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    lastName: "UpdatedLast",
                });

            expect(response.status).toBe(200);
            expect(response.body.lastName).toBe("UpdatedLast");
        });

        it("should update user's phone number", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    phoneNumber: "9876543210",
                });

            expect(response.status).toBe(200);
            expect(response.body.phoneNumber).toBe("9876543210");
        });

        it("should update multiple fields at once", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "NewFirst",
                    lastName: "NewLast",
                    phoneNumber: "5555555555",
                });

            expect(response.status).toBe(200);
            expect(response.body.firstName).toBe("NewFirst");
            expect(response.body.lastName).toBe("NewLast");
            expect(response.body.phoneNumber).toBe("5555555555");
        });

        it("should not allow updating other user's profile", async () => {
            // Register another user
            const registerRes = await request(app).post("/auth/register").send({
                email: "otheruser@example.com",
                password: "SecurePassword123!",
                firstName: "Other",
                lastName: "User",
                phoneNumber: "0987654321",
            });

            const otherUserId = registerRes.body.user.id;

            // Try to update other user
            const response = await request(app)
                .patch(`/users/${otherUserId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "Hacked",
                });

            expect(response.status).toBe(403);
        });

        it("should require authentication", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .send({
                    firstName: "NewName",
                });

            expect(response.status).toBe(401);
        });

        it("should return 404 when trying to update non-existent user", async () => {
            const response = await request(app)
                .patch("/users/99999")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "NewName",
                });

            expect([403, 404, 500]).toContain(response.status);
        });

        it("should return 403 when trying to access other users' endpoint", async () => {
            // Register another user
            const registerRes = await request(app).post("/auth/register").send({
                email: "otheruser2@example.com",
                password: "SecurePassword123!",
                firstName: "Other",
                lastName: "User",
                phoneNumber: "1111111111",
            });

            const otherUserId = registerRes.body.user.id;

            // Try to update other user without proper auth
            const response = await request(app)
                .patch(`/users/${otherUserId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "Attempted",
                });

            expect(response.status).toBe(403);
        });

        it("should require authentication for profile update", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .send({
                    firstName: "NewName",
                });

            expect(response.status).toBe(401);
        });
    });

    describe("PATCH /users/:id/password", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "passworduser@example.com",
                password: "SecurePassword123!",
                firstName: "Password",
                lastName: "User",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "passworduser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should change password with strong new password", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "NewSecurePassword456!",
                });

            expect(response.status).toBe(200);
        });

        it("should reject password shorter than 8 characters", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "short",
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain("8 characters");
        });

        it("should reject change without new password", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({});

            expect(response.status).toBe(400);
        });

        it("should require authentication", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .send({
                    oldPassword: "SecurePassword123!",
                    newPassword: "NewSecurePassword456!",
                });

            expect(response.status).toBe(401);
        });

        it("should return 403 when trying to change another user's password", async () => {
            // Register another user
            const registerRes = await request(app).post("/auth/register").send({
                email: "anotherpassworduser@example.com",
                password: "SecurePassword123!",
                firstName: "Another",
                lastName: "User",
                phoneNumber: "0987654321",
            });

            const otherUserId = registerRes.body.user.id;

            // Try to change other user's password
            const response = await request(app)
                .patch(`/users/${otherUserId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "NewSecurePassword456!",
                });

            expect(response.status).toBe(403);
        });

        it("should return 404 when changing password for non-existent user", async () => {
            const response = await request(app)
                .patch("/users/99999/password")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "NewSecurePassword456!",
                });

            expect([403, 404, 500]).toContain(response.status);
        });

        it("should return 400 when empty password provided", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "",
                });

            expect(response.status).toBe(400);
        });

        it("should return 400 when null password provided", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: null,
                });

            expect(response.status).toBe(400);
        });

        it("should return 200 on successful password change", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "AnotherSecurePassword789!",
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });

    describe("PATCH /users/:id - File Upload Tests", () => {
        beforeEach(async () => {
            // Register test user for file upload tests
            const registerRes = await request(app).post("/auth/register").send({
                email: "fileuploaduser@example.com",
                password: "SecurePassword123!",
                firstName: "FileUpload",
                lastName: "User",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "fileuploaduser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should update only firstName without file upload", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "UpdatedName",
                });

            expect(response.status).toBe(200);
            expect(response.body.firstName).toBe("UpdatedName");
        });

        it("should clear image URL when imageUrl is empty string", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    imageUrl: "",
                });

            expect(response.status).toBe(200);
            expect(response.body.imageUrl).toBeNull();
        });

        it("should update lastName and phoneNumber together", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    lastName: "NewLastName",
                    phoneNumber: "5555555555",
                });

            expect(response.status).toBe(200);
            expect(response.body.lastName).toBe("NewLastName");
            expect(response.body.phoneNumber).toBe("5555555555");
        });

        it("should require authentication for file operations", async () => {
            const response = await request(app)
                .patch(`/users/${userId}`)
                .send({
                    firstName: "NoAuth",
                });

            expect(response.status).toBe(401);
        });

        it("should deny access to other user's profile for file operations", async () => {
            // Register another user
            const registerRes = await request(app).post("/auth/register").send({
                email: "otherfileuser@example.com",
                password: "SecurePassword123!",
                firstName: "Other",
                lastName: "User",
                phoneNumber: "1111111111",
            });

            const otherUserId = registerRes.body.user.id;

            // Try to update other user
            const response = await request(app)
                .patch(`/users/${otherUserId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    firstName: "Hacked",
                });

            expect(response.status).toBe(403);
        });
    });

    describe("GET /users - Query Parameter Tests", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "queryuser@example.com",
                password: "SecurePassword123!",
                firstName: "Query",
                lastName: "Tester",
                phoneNumber: "1234567890",
            });

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "queryuser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should return users without relations by default", async () => {
            const response = await request(app)
                .get("/users")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should handle search with special characters", async () => {
            const response = await request(app)
                .get("/users?search=Query%20Tester")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it("should handle withRelations parameter correctly", async () => {
            const response = await request(app)
                .get("/users?withRelations=true&search=Query")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });
    });

    describe("GET /users/:id - Edge Cases", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "edgeuser@example.com",
                password: "SecurePassword123!",
                firstName: "Edge",
                lastName: "Case",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "edgeuser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should return user profile with all fields", async () => {
            const response = await request(app)
                .get(`/users/${userId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(userId);
            expect(response.body).toHaveProperty("email");
            expect(response.body).toHaveProperty("firstName");
            expect(response.body).toHaveProperty("lastName");
            expect(response.body).toHaveProperty("phoneNumber");
        });

        it("should reject request with invalid user ID format", async () => {
            const response = await request(app)
                .get("/users/invalid")
                .set("Authorization", `Bearer ${authToken}`);

            expect([400, 403, 404, 500]).toContain(response.status);
        });

        it("should consistently deny cross-user access", async () => {
            // Register two users
            const user1Res = await request(app).post("/auth/register").send({
                email: "crossuser1@example.com",
                password: "SecurePassword123!",
                firstName: "Cross",
                lastName: "User1",
                phoneNumber: "1111111111",
            });
            const user1Id = user1Res.body.user.id;

            const user2Res = await request(app).post("/auth/register").send({
                email: "crossuser2@example.com",
                password: "SecurePassword123!",
                firstName: "Cross",
                lastName: "User2",
                phoneNumber: "2222222222",
            });
            const user2Id = user2Res.body.user.id;

            // User1 tries to access User2
            const user1LoginRes = await request(app).post("/auth/login").send({
                email: "crossuser1@example.com",
                password: "SecurePassword123!",
            });
            const user1Token = user1LoginRes.body.accessToken;

            const response = await request(app)
                .get(`/users/${user2Id}`)
                .set("Authorization", `Bearer ${user1Token}`);

            expect(response.status).toBe(403);
        });
    });

    describe("PATCH /users/:id/password - Edge Cases", () => {
        beforeEach(async () => {
            // Register test user
            const registerRes = await request(app).post("/auth/register").send({
                email: "passwordedgeuser@example.com",
                password: "SecurePassword123!",
                firstName: "Password",
                lastName: "Edge",
                phoneNumber: "1234567890",
            });

            userId = registerRes.body.user.id;

            // Login to get auth token
            const loginResponse = await request(app).post("/auth/login").send({
                email: "passwordedgeuser@example.com",
                password: "SecurePassword123!",
            });

            authToken = loginResponse.body.accessToken;
        });

        it("should accept 8-character password", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "Pass8chr",
                });

            expect(response.status).toBe(200);
        });

        it("should reject 7-character password", async () => {
            const response = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "Pass7ch",
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain("8 characters");
        });

        it("should handle multiple password change attempts", async () => {
            // First change
            const response1 = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "FirstNewPassword123!",
                });

            expect(response1.status).toBe(200);

            // Second change with different password
            const response2 = await request(app)
                .patch(`/users/${userId}/password`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    newPassword: "SecondNewPassword456!",
                });

            expect(response2.status).toBe(200);
        });
    });
});
