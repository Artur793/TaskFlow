import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { UserRepository } from "../../src/database/repository/user.repository";
import { databaseSchema } from "../../src/database/schema";
import { users } from "../../src/database/schema/users.schema";
import { messages } from "../../src/database/schema/messages.schema";
import { conversations } from "../../src/database/schema/conversations.schema";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcrypt";
import { createUserSchema } from "../../src/validation/user.validation";
import { Database } from "../../src/database/db";
import { User } from "../../src/database/schema/users.schema";

describe("UserRepository (Integration)", () => {
    let db: Database;
    let repository: UserRepository;
    let pool: Pool;

    // Test data
    let testUser1: User;
    let testUser2: User;
    let testUser3: User;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) throw new Error("TEST_DATABASE_URL or DATABASE_URL is required");

        pool = new Pool({ connectionString: testDbUrl });

        db = drizzle({
            client: pool,
            schema: databaseSchema,
            casing: "snake_case",
        });

        repository = new UserRepository(db);

        // Clear tables at the start (delete messages, conversations, projectMembers, projects, then users to avoid FK violation)
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete((databaseSchema as any).projectMembers);
        await db.delete((databaseSchema as any).projects);
        await db.delete(users);
    });

    beforeEach(async () => {
        // Clean tables before each test (delete messages, conversations, projectMembers, projects, then users to avoid FK violation)
        await db.delete(messages);
        await db.delete(conversations);
        await db.delete((databaseSchema as any).projectMembers);
        await db.delete((databaseSchema as any).projects);
        await db.delete(users);

        const hashedPassword = await bcrypt.hash("password123", 10);

        const userResults = await db
            .insert(users)
            .values([
                {
                    firstName: "John",
                    lastName: "Doe",
                    email: "john@test.com",
                    passwordHash: hashedPassword,
                    phoneNumber: "1234567890",
                    imageUrl: null,
                },
                {
                    firstName: "Jane",
                    lastName: "Smith",
                    email: "jane@test.com",
                    passwordHash: hashedPassword,
                    phoneNumber: "0987654321",
                    imageUrl: null,
                },
                {
                    firstName: "Bob",
                    lastName: "Wilson",
                    email: "bob@test.com",
                    passwordHash: hashedPassword,
                    phoneNumber: "5555555555",
                    imageUrl: null,
                },
            ])
            .returning();

        [testUser1, testUser2, testUser3] = userResults;
    });

    afterAll(async () => {
        const { projectMembers, projects } = databaseSchema;
        await db.delete(projectMembers);
        await db.delete(projects);
        await db.delete(users);
        await pool.end();
    });

    // ========================
    // getAllUsers Tests
    // ========================
    describe("getAllUsers", () => {
        it("should return all users without relations", async () => {
            const result = await repository.getAllUsers(false);
            expect(result).toHaveLength(3);
            expect(result[0]).toHaveProperty("email");
        });

        it("should filter users by search term (case-insensitive)", async () => {
            const result = await repository.getAllUsers(false, "jane");
            expect(result).toHaveLength(1);
            expect(result[0].firstName).toBe("Jane");
        });

        it("should return all users if search term is empty", async () => {
            const result = await repository.getAllUsers(false, "");
            expect(result).toHaveLength(3);
        });
    });

    // ========================
    // getUserById Tests
    // ========================
    describe("getUserById", () => {
        it("should return user by id", async () => {
            const result = await repository.getUserById(testUser1.id);
            expect(result).not.toBeNull();
            expect(result?.id).toBe(testUser1.id);
            expect(result?.email).toBe(testUser1.email);
        });

        it("should return undefined for non-existent id", async () => {
            const result = await repository.getUserById(99999);
            expect(result).toBeUndefined();
        });
    });

    // ========================
    // getUserByEmail Tests
    // ========================
    describe("getUserByEmail", () => {
        it("should return user by email", async () => {
            const result = await repository.getUserByEmail("jane@test.com");
            expect(result).not.toBeNull();
            expect(result?.id).toBe(testUser2.id);
        });

        it("should return undefined for non-existent email", async () => {
            const result = await repository.getUserByEmail("noone@test.com");
            expect(result).toBeUndefined();
        });
    });

    // ========================
    // createUser Tests
    // ========================
    describe("createUser", () => {
        it("should create a new user", async () => {
            const newUser = {
                firstName: "Alice",
                lastName: "Johnson",
                email: "alice@test.com",
                passwordHash: await bcrypt.hash("secret", 10),
                phoneNumber: "1112223333",
            };

            const userData = createUserSchema.parse(newUser);

            const created = await repository.createUser(userData);

            expect(created).toHaveProperty("id");
            expect(created.firstName).toBe("Alice");

            const retrieved = await repository.getUserById(created.id);
            expect(retrieved?.email).toBe("alice@test.com");
        });
    });

    // ========================
    // updateUser Tests
    // ========================
    describe("updateUser", () => {
        it("should update user firstName", async () => {
            const updated = await repository.updateUser(testUser1.id, { firstName: "Johnny" });
            expect(updated.firstName).toBe("Johnny");

            const retrieved = await repository.getUserById(testUser1.id);
            expect(retrieved?.firstName).toBe("Johnny");
        });

        it("should update multiple fields", async () => {
            const updated = await repository.updateUser(testUser2.id, {
                firstName: "Janet",
                phoneNumber: "9998887777",
            });

            expect(updated.firstName).toBe("Janet");
            expect(updated.phoneNumber).toBe("9998887777");
        });
    });

    // ========================
    // deleteUser Tests
    // ========================
    describe("deleteUser", () => {
        it("should delete user", async () => {
            await repository.deleteUser(testUser3.id);

            const retrieved = await repository.getUserById(testUser3.id);
            expect(retrieved).toBeUndefined();

            const allUsers = await repository.getAllUsers();
            expect(allUsers).toHaveLength(2);
        });

        it("should not throw if deleting non-existent user", async () => {
            await expect(repository.deleteUser(99999)).resolves.not.toThrow();
        });
    });
});
