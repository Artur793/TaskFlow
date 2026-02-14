import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { FileRepository } from "../../src/database/repository/file.repository";
import { databaseSchema } from "../../src/database/schema";
import { files } from "../../src/database/schema/files.schema";
import { users } from "../../src/database/schema/users.schema";
import { projects } from "../../src/database/schema/projects.schema";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import { messages } from "../../src/database/schema/messages.schema";
import { conversations } from "../../src/database/schema/conversations.schema";
import { messages } from "../../src/database/schema/messages.schema";
import { conversations } from "../../src/database/schema/conversations.schema";
import * as bcrypt from "bcrypt";
import { Database } from "../../src/database/db";

describe("FileRepository (Integration)", () => {
    let db: Database;
    let repository: FileRepository;
    let pool: Pool;

    let testUser: any;
    let testProject: any;
    let testFile: any;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) throw new Error("TEST_DATABASE_URL or DATABASE_URL required");

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });
        repository = new FileRepository(db);

        await db.delete(files);
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);
    });

    beforeEach(async () => {
        await db.delete(files);
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);

        // Seed user and project
        const hashedPassword = await bcrypt.hash("password123", 10);
        const [user] = await db.insert(users).values({
            firstName: "File",
            lastName: "Tester",
            email: "file@test.com",
            passwordHash: hashedPassword,
        }).returning();
        testUser = user;

        const [project] = await db.insert(projects).values({
            title: "File Project",
            startDate: "2025-01-01",
            dueDate: "2025-12-31",
            createdByUserId: testUser.id,
            description: "Test project for files"
        }).returning();
        testProject = project;

        // Seed file
        const [file] = await db.insert(files).values({
            fileName: "integration.pdf",
            filePath: "/uploads/integration.pdf",
            fileSize: 2048,
            mimeType: "application/pdf",
            projectId: testProject.id,
            uploadedByUserId: testUser.id,
        }).returning();
        testFile = file;
    });

    afterAll(async () => {
        await db.delete(files);
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);
        await pool.end();
    });

    describe("getFilesByProjectId", () => {
        it("should return files for a project", async () => {
            const result = await repository.getFilesByProjectId(testProject.id);
            expect(result).toHaveLength(1);
            expect(result[0].fileName).toBe("integration.pdf");
        });
    });

    describe("getFileById", () => {
        it("should return a file by id", async () => {
            const result = await repository.getFileById(testFile.id);
            expect(result).toBeTruthy();
            if (result) {
                expect(result.fileName).toBe("integration.pdf");
            }
        });
    });

    describe("create", () => {
        it("should create and return a file", async () => {
            const input = {
                fileName: "newfile.txt",
                filePath: "/uploads/newfile.txt",
                fileSize: 1234,
                mimeType: "text/plain",
                projectId: testProject.id,
                uploadedByUserId: testUser.id,
            };
            const created = await repository.create(input as any);
            expect(created).toBeTruthy();
            if (created) {
                expect(created.fileName).toBe("newfile.txt");
                const fetched = await repository.getFileById(created.id);
                expect(fetched).toBeTruthy();
            }
        });
    });

    describe("delete", () => {
        it("should delete a file", async () => {
            await repository.delete(testFile.id);
            const result = await repository.getFileById(testFile.id);
            expect(result).toBeFalsy(); // Accepts undefined or null
        });
    });
});
