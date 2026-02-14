import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ConversationRepository } from "../../src/database/repository/conversation.repository";
import { databaseSchema } from "../../src/database/schema";
import { conversations } from "../../src/database/schema/conversations.schema";
import { conversationParticipants } from "../../src/database/schema/conversationParticipants.schema";
import { users } from "../../src/database/schema/users.schema";
import { messages } from "../../src/database/schema/messages.schema";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import * as bcrypt from "bcrypt";
import { Database } from "../../src/database/db";
import { User } from "../../src/database/schema/users.schema";

describe("ConversationRepository (Integration)", () => {
    let db: Database;
    let repository: ConversationRepository;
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

        repository = new ConversationRepository(db);

        // Clear tables at the start (delete in reverse order of FK dependencies)
        await db.delete(messages);
        await db.delete(conversationParticipants);
        await db.delete(conversations);
        await db.delete(projectMembers);
        await db.delete(users);
    });

    beforeEach(async () => {
        // Clean tables before each test
        await db.delete(messages);
        await db.delete(conversationParticipants);
        await db.delete(conversations);
        await db.delete(projectMembers);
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
        await db.delete(messages);
        await db.delete(conversationParticipants);
        await db.delete(conversations);
        await db.delete(projectMembers);
        await db.delete(users);
        await pool.end();
    });

    // ========================
    // createDirectConversation Tests
    // ========================
    describe("createDirectConversation", () => {
        it("should create a DIRECT conversation between two users", async () => {
            const result = await repository.createDirectConversation(testUser1.id, testUser2.id);

            expect(result.type).toBe("DIRECT");
            expect(result.name).toBeNull();
        });

        it("should add both users as participants", async () => {
            const conversation = await repository.createDirectConversation(testUser1.id, testUser2.id);

            const participants = await db.query.conversationParticipants.findMany({
                where: require("drizzle-orm").eq(
                    conversationParticipants.conversationId,
                    conversation.id
                ),
            });

            expect(participants).toHaveLength(2);
            expect(participants.map((p) => p.userId).sort()).toEqual(
                [testUser1.id, testUser2.id].sort()
            );
        });

        it("should return the created conversation object", async () => {
            const result = await repository.createDirectConversation(testUser1.id, testUser3.id);

            expect(result).toHaveProperty("id");
            expect(result).toHaveProperty("type", "DIRECT");
            expect(result).toHaveProperty("createdAt");
        });
    });

    // ========================
    // createGroupConversation Tests
    // ========================
    describe("createGroupConversation", () => {
        it("should create a GROUP conversation with a name", async () => {
            const result = await repository.createGroupConversation(
                testUser1.id,
                "Team Chat",
                [testUser2.id, testUser3.id]
            );

            expect(result.type).toBe("GROUP");
            expect(result.name).toBe("Team Chat");
        });

        it("should include creator as a participant", async () => {
            const conversation = await repository.createGroupConversation(
                testUser1.id,
                "Dev Team",
                [testUser2.id]
            );

            const participants = await db.query.conversationParticipants.findMany({
                where: require("drizzle-orm").eq(
                    conversationParticipants.conversationId,
                    conversation.id
                ),
            });

            expect(participants.map((p) => p.userId)).toContain(testUser1.id);
        });

        it("should include all specified participants", async () => {
            const conversation = await repository.createGroupConversation(
                testUser1.id,
                "Team Chat",
                [testUser2.id, testUser3.id]
            );

            const participants = await db.query.conversationParticipants.findMany({
                where: require("drizzle-orm").eq(
                    conversationParticipants.conversationId,
                    conversation.id
                ),
            });

            expect(participants).toHaveLength(3);
            const userIds = participants.map((p) => p.userId).sort();
            expect(userIds).toEqual([testUser1.id, testUser2.id, testUser3.id].sort());
        });
    });

    // ========================
    // getUserConversations Tests
    // ========================
    describe("getUserConversations", () => {
        it("should return all conversations for a user", async () => {
            await repository.createDirectConversation(testUser1.id, testUser2.id);
            await repository.createGroupConversation(testUser1.id, "Team", [testUser3.id]);

            const result = await repository.getUserConversations(testUser1.id);

            expect(result).toHaveLength(2);
        });

        it("should include participants with user details", async () => {
            await repository.createDirectConversation(testUser1.id, testUser2.id);

            const result = await repository.getUserConversations(testUser1.id);

            expect(result[0].participants).toBeDefined();
            expect(result[0].participants[0]).toHaveProperty("user");
            expect(result[0].participants[0].user).toHaveProperty("firstName");
        });

        it("should return empty array if user has no conversations", async () => {
            const result = await repository.getUserConversations(testUser1.id);

            expect(result).toEqual([]);
        });

        it("should not include conversations where user is not a participant", async () => {
            await repository.createDirectConversation(testUser2.id, testUser3.id);

            const result = await repository.getUserConversations(testUser1.id);

            expect(result).toHaveLength(0);
        });
    });

    // ========================
    // getConversationById Tests
    // ========================
    describe("getConversationById", () => {
        it("should return a conversation by id", async () => {
            const created = await repository.createDirectConversation(testUser1.id, testUser2.id);

            const result = await repository.getConversationById(created.id);

            expect(result).toBeDefined();
            expect(result?.id).toBe(created.id);
            expect(result?.type).toBe("DIRECT");
        });

        it("should include participants", async () => {
            const created = await repository.createGroupConversation(
                testUser1.id,
                "Team",
                [testUser2.id]
            );

            const result = await repository.getConversationById(created.id);

            expect(result?.participants).toBeDefined();
            expect(result?.participants.length).toBeGreaterThan(0);
        });

        it("should return undefined for non-existent conversation", async () => {
            const result = await repository.getConversationById(99999);

            expect(result).toBeUndefined();
        });
    });

    // ========================
    // findExistingDirectConversation Tests
    // ========================
    describe("findExistingDirectConversation", () => {
        it("should find existing DIRECT conversation between two users", async () => {
            const created = await repository.createDirectConversation(testUser1.id, testUser2.id);

            const result = await repository.findExistingDirectConversation(testUser1.id, testUser2.id);

            expect(result).toBeDefined();
            expect(result?.id).toBe(created.id);
        });

        it("should find conversation regardless of user order", async () => {
            const created = await repository.createDirectConversation(testUser1.id, testUser2.id);

            const result = await repository.findExistingDirectConversation(testUser2.id, testUser1.id);

            expect(result).toBeDefined();
            expect(result?.id).toBe(created.id);
        });

        it("should return null if no DIRECT conversation exists", async () => {
            const result = await repository.findExistingDirectConversation(testUser1.id, testUser2.id);

            expect(result).toBeNull();
        });

        it("should not return GROUP conversations", async () => {
            await repository.createGroupConversation(testUser1.id, "Team", [testUser2.id]);

            const result = await repository.findExistingDirectConversation(testUser1.id, testUser2.id);

            expect(result).toBeNull();
        });
    });

    // ========================
    // updateConversation Tests
    // ========================
    describe("updateConversation", () => {
        it("should update conversation name", async () => {
            const created = await repository.createGroupConversation(
                testUser1.id,
                "Old Name",
                []
            );

            const result = await repository.updateConversation(created.id, "New Name");

            expect(result?.name).toBe("New Name");
        });

        it("should persist update in database", async () => {
            const created = await repository.createGroupConversation(
                testUser1.id,
                "Original",
                []
            );

            await repository.updateConversation(created.id, "Updated");

            const retrieved = await repository.getConversationById(created.id);

            expect(retrieved?.name).toBe("Updated");
        });

        it("should return undefined if conversation does not exist", async () => {
            const result = await repository.updateConversation(99999, "New Name");

            expect(result).toBeUndefined();
        });
    });

    // ========================
    // deleteConversation Tests
    // ========================
    describe("deleteConversation", () => {
        it("should delete a conversation", async () => {
            const created = await repository.createDirectConversation(testUser1.id, testUser2.id);

            await repository.deleteConversation(created.id);

            const result = await repository.getConversationById(created.id);

            expect(result).toBeUndefined();
        });

        it("should delete associated participants", async () => {
            const created = await repository.createGroupConversation(
                testUser1.id,
                "Team",
                [testUser2.id]
            );

            await repository.deleteConversation(created.id);

            const participants = await db.query.conversationParticipants.findMany({
                where: require("drizzle-orm").eq(
                    conversationParticipants.conversationId,
                    created.id
                ),
            });

            expect(participants).toHaveLength(0);
        });

        it("should cascade delete associated messages", async () => {
            const created = await repository.createDirectConversation(testUser1.id, testUser2.id);

            await db.insert(messages).values({
                content: "Test message",
                userId: testUser1.id,
                conversationId: created.id,
            });

            await repository.deleteConversation(created.id);

            const msgs = await db.query.messages.findMany({
                where: require("drizzle-orm").eq(messages.conversationId, created.id),
            });

            expect(msgs).toHaveLength(0);
        });
    });
});
