import express, { Express } from "express";
import request from "supertest";
import cors from "cors";
import { createRoutes } from "../../../src/routes/routes";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseSchema } from "../../../src/database/schema";
import { users } from "../../../src/database/schema/users.schema";
import { projects } from "../../../src/database/schema/projects.schema";
import { files } from "../../../src/database/schema/files.schema";
import { messages } from "../../../src/database/schema/messages.schema";
import { conversations } from "../../../src/database/schema/conversations.schema";
import { Database } from "../../../src/database/db";
import { FileRepository } from "../../../src/database/repository/file.repository";
import { ProjectRepository } from "../../../src/database/repository/project.repository";
import { FileController } from "../../../src/controller/file.controller";
import { CreateProjectController } from "../../../src/controller/project.controller";
import { AuthController } from "../../../src/controller/auth.controller";
import { PasswordHasher } from "../../../src/utils/password-hasher";
import { Jwt } from "../../../src/utils/jwt";
import { UserRepository } from "../../../src/database/repository/user.repository";


describe("Files API (Integration)", () => {
    let app: Express;
    let db: Database;
    let pool: Pool;
    let authToken: string;
    let userId: number;
    let projectId: number;
    let anotherUserToken: string;
    let anotherUserId: number;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });

        app = express();
        app.use(cors());
        app.use(express.json());

        const passwordHasher = new PasswordHasher(10);
        const jwt = new Jwt(process.env.JWT_SECRET || "test-secret", {
            expiresIn: 7 * 24 * 60 * 60,
            issuer: "taskflow-api",
        });

        const repositories = {
            file: new FileRepository(db),
            project: new ProjectRepository(db),
            user: new UserRepository(db),
        };

        const fileController = new FileController(repositories.file, repositories.project);
        const projectController = new CreateProjectController(repositories.project);
        const authController = new AuthController(repositories.user, passwordHasher, jwt);

        app.use((req, res, next) => {
            const authHeader = req.get("Authorization");
            if (authHeader) {
                try {
                    const token = jwt.verifyToken(authHeader.replace('Bearer ', ''));
                    (req as any).user = { id: token.id };
                    (req as any).token = token;
                } catch (err) {}
            }
            next();
        });

        const router = createRoutes(
            projectController,
            authController,
            {} as any, // userController
            {} as any, // taskController
            {} as any, // commentController
            {} as any, // taskAssignmentController
            {} as any, // projectMembersController
            {} as any, // notificationController
            fileController,
            {} as any, // messageController
            {} as any // conversationController
        );
        app.use(router);
    });

    beforeEach(async () => {
        await db.delete(files);
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete(projects);
        await db.delete(users);

        // Register and login a test user
        const registerResponse = await request(app)
            .post("/auth/register")
            .send({
                email: "testuser@example.com",
                password: "SecurePassword123!",
                firstName: "Test",
                lastName: "User",
                telefonnummer: "1234567890",
            });
        userId = registerResponse.body.user.id;

        // Login to get token
        const loginResponse = await request(app)
            .post("/auth/login")
            .send({
                email: "testuser@example.com",
                password: "SecurePassword123!",
            });
        authToken = loginResponse.body.accessToken;

        // Register and login another user for authorization tests
        const anotherRegisterResponse = await request(app)
            .post("/auth/register")
            .send({
                email: "another@example.com",
                password: "SecurePassword123!",
                firstName: "Another",
                lastName: "User",
                telefonnummer: "9876543210",
            });
        anotherUserId = anotherRegisterResponse.body.user.id;

        const anotherLoginResponse = await request(app)
            .post("/auth/login")
            .send({
                email: "another@example.com",
                password: "SecurePassword123!",
            });
        anotherUserToken = anotherLoginResponse.body.accessToken;

        // Create a project
        const projectResponse = await request(app)
            .post("/projects")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "File Project",
                description: "Project for file tests",
                startDate: "2026-01-01",
                dueDate: "2026-12-31",
            });
        projectId = projectResponse.body.id;
    });

    afterAll(async () => {
        await pool.end();
    });

    describe("POST /projects/:projectId/files", () => {
        it("should upload a file", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            expect(response.status).toBe(201);
            expect(response.body.fileName).toBe("test.txt");
        });

        it("should return 400 when file is too large", async () => {
            const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB > 10MB limit
            const response = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", largeBuffer, "large.txt");
            expect(response.status).toBe(400);
            expect(response.body.errors).toContain("too large");
        });

        it("should return 400 when file has forbidden extension", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("malware"), "malware.exe");
            expect(response.status).toBe(400);
            expect(response.body.errors).toContain("not allowed");
        });

        it("should return 403 when user is not a project member", async () => {
            const response = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${anotherUserToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            expect(response.status).toBe(403);
        });
    });

    describe("GET /projects/:projectId/files", () => {
        it("should list files for a project", async () => {
            // Upload a file first
            await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            const response = await request(app)
                .get(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`);
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body[0].fileName).toBe("test.txt");
        });

        it("should return 401 when user is not authenticated", async () => {
            const response = await request(app)
                .get(`/projects/${projectId}/files`);
            expect(response.status).toBe(401);
        });

        it("should return 403 when user is not a project member", async () => {
            const response = await request(app)
                .get(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${anotherUserToken}`);
            expect(response.status).toBe(403);
        });
    });

    describe("GET /files/:fileId/download", () => {
        it("should download a file", async () => {
            // Upload a file first
            const uploadRes = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            const fileId = uploadRes.body.id;
            const response = await request(app)
                .get(`/files/${fileId}/download`)
                .set("Authorization", `Bearer ${authToken}`);
            expect(response.status).toBe(200);
            expect(response.header["content-disposition"]).toContain("test.txt");
        });

        it("should return 404 when file does not exist", async () => {
            const response = await request(app)
                .get(`/files/99999/download`)
                .set("Authorization", `Bearer ${authToken}`);
            expect(response.status).toBe(404);
            expect(response.body.errors).toContain("not found");
        });

        it("should return 403 when user is not a project member", async () => {
            // Upload a file first
            const uploadRes = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            const fileId = uploadRes.body.id;
            const response = await request(app)
                .get(`/files/${fileId}/download`)
                .set("Authorization", `Bearer ${anotherUserToken}`);
            expect(response.status).toBe(403);
        });
    });

    describe("DELETE /files/:fileId", () => {
        it("should delete a file", async () => {
            // Upload a file first
            const uploadRes = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            const fileId = uploadRes.body.id;
            const response = await request(app)
                .delete(`/files/${fileId}`)
                .set("Authorization", `Bearer ${authToken}`);
            expect(response.status).toBe(204);
        });

        it("should return 404 when file does not exist", async () => {
            const response = await request(app)
                .delete(`/files/99999`)
                .set("Authorization", `Bearer ${authToken}`);
            expect(response.status).toBe(404);
        });

        it("should return 403 when user is not the uploader or project owner", async () => {
            // Upload a file as first user
            const uploadRes = await request(app)
                .post(`/projects/${projectId}/files`)
                .set("Authorization", `Bearer ${authToken}`)
                .attach("file", Buffer.from("Hello world!"), "test.txt");
            const fileId = uploadRes.body.id;

            // Try to delete as another user (not in project)
            const response = await request(app)
                .delete(`/files/${fileId}`)
                .set("Authorization", `Bearer ${anotherUserToken}`);
            expect(response.status).toBe(403);
            expect(response.body.errors).toContain("Forbidden");
        });
    });
});
