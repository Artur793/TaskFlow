import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { MessageRepository } from "../../src/database/repository/message.repository";
import { ConversationRepository } from "../../src/database/repository/conversation.repository";
import { databaseSchema } from "../../src/database/schema";
import { conversations } from "../../src/database/schema/conversations.schema";
import { conversationParticipants } from "../../src/database/schema/conversationParticipants.schema";
import { messages } from "../../src/database/schema/messages.schema";
import { users } from "../../src/database/schema/users.schema";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import * as bcrypt from "bcrypt";
import { Database } from "../../src/database/db";
import { User } from "../../src/database/schema/users.schema";

describe("MessageRepository (Integration)", () => {
    let db: Database;
    let messageRepository: MessageRepository;
    let conversationRepository: ConversationRepository;
    let pool: Pool;

    // Test data
    let testUser1: User;
    let testUser2: User;
    let testUser3: User;
    let testConversationId: number;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) throw new Error("TEST_DATABASE_URL or DATABASE_URL is required");

        pool = new Pool({ connectionString: testDbUrl });

        db = drizzle({
            client: pool,
            schema: databaseSchema,
            casing: "snake_case",
        });

        messageRepository = new MessageRepository(db);
        conversationRepository = new ConversationRepository(db);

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

        // Create a test conversation
        const conversation = await conversationRepository.createDirectConversation(
            testUser1.id,
            testUser2.id
        );
        testConversationId = conversation.id;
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
    // createMessage Tests
    // ========================
    describe("createMessage", () => {
        it("should create a message in a conversation", async () => {
            const result = await messageRepository.createMessage(testUser1.id, {
                content: "Hello, Jane!",
                conversationId: testConversationId,
            });

            expect(result).toBeDefined();
            expect(result.content).toBe("Hello, Jane!");
            expect(result.userId).toBe(testUser1.id);
            expect(result.conversationId).toBe(testConversationId);
        });

        it("should set isRead to false by default", async () => {
            const result = await messageRepository.createMessage(testUser1.id, {
                content: "Test message",
                conversationId: testConversationId,
            });

            expect(result.isRead).toBe(false);
        });

        it("should include createdAt timestamp", async () => {
            const result = await messageRepository.createMessage(testUser1.id, {
                content: "Timestamped message",
                conversationId: testConversationId,
            });

            expect(result.createdAt).toBeDefined();
            expect(result.createdAt).toBeInstanceOf(Date);
        });

        it("should persist message in database", async () => {
            const created = await messageRepository.createMessage(testUser1.id, {
                content: "Persistent message",
                conversationId: testConversationId,
            });

            const retrieved = await db.query.messages.findFirst({
                where: require("drizzle-orm").eq(messages.id, created.id),
            });

            expect(retrieved).toBeDefined();
            expect(retrieved?.content).toBe("Persistent message");
        });
    });

    // ========================
    // getMessagesByConversationId Tests
    // ========================
    describe("getMessagesByConversationId", () => {
        it("should return messages for a conversation", async () => {
            await messageRepository.createMessage(testUser1.id, {
                content: "First message",
                conversationId: testConversationId,
            });
            await messageRepository.createMessage(testUser2.id, {
                content: "Second message",
                conversationId: testConversationId,
            });

            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result).toHaveLength(2);
        });

        it("should return messages ordered by createdAt (most recent first)", async () => {
            await messageRepository.createMessage(testUser1.id, {
                content: "First",
                conversationId: testConversationId,
            });

            // Add a small delay to ensure different timestamps
            await new Promise((resolve) => setTimeout(resolve, 10));

            await messageRepository.createMessage(testUser2.id, {
                content: "Second",
                conversationId: testConversationId,
            });

            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result[0].content).toBe("Second");
            expect(result[1].content).toBe("First");
        });

        it("should include author information", async () => {
            await messageRepository.createMessage(testUser1.id, {
                content: "Message from John",
                conversationId: testConversationId,
            });

            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result[0].author).toBeDefined();
            expect(result[0].author.firstName).toBe("John");
            expect(result[0].author.lastName).toBe("Doe");
        });

        it("should respect limit parameter", async () => {
            // Create 5 messages
            for (let i = 0; i < 5; i++) {
                await messageRepository.createMessage(testUser1.id, {
                    content: `Message ${i}`,
                    conversationId: testConversationId,
                });
            }

            const result = await messageRepository.getMessagesByConversationId(
                testConversationId,
                3
            );

            expect(result).toHaveLength(3);
        });

        it("should return empty array if no messages exist", async () => {
            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result).toEqual([]);
        });

        it("should not return messages from other conversations", async () => {
            const otherConversation = await conversationRepository.createDirectConversation(
                testUser1.id,
                testUser3.id
            );

            await messageRepository.createMessage(testUser1.id, {
                content: "Message in other conversation",
                conversationId: otherConversation.id,
            });

            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result).toHaveLength(0);
        });
    });

    // ========================
    // isUserParticipant Tests
    // ========================
    describe("isUserParticipant", () => {
        it("should return true if user is a participant", async () => {
            const result = await messageRepository.isUserParticipant(testUser1.id, testConversationId);

            expect(result).toBe(true);
        });

        it("should return true for both participants in a direct conversation", async () => {
            const result1 = await messageRepository.isUserParticipant(testUser1.id, testConversationId);
            const result2 = await messageRepository.isUserParticipant(testUser2.id, testConversationId);

            expect(result1).toBe(true);
            expect(result2).toBe(true);
        });

        it("should return false if user is not a participant", async () => {
            const result = await messageRepository.isUserParticipant(testUser3.id, testConversationId);

            expect(result).toBe(false);
        });

        it("should return false for non-existent conversation", async () => {
            const result = await messageRepository.isUserParticipant(testUser1.id, 99999);

            expect(result).toBe(false);
        });

        it("should return false for non-existent user", async () => {
            const result = await messageRepository.isUserParticipant(99999, testConversationId);

            expect(result).toBe(false);
        });
    });

    // ========================
    // Message Lifecycle Tests
    // ========================
    describe("Message Lifecycle", () => {
        it("should create and retrieve messages in sequence", async () => {
            const msg1 = await messageRepository.createMessage(testUser1.id, {
                content: "Hello",
                conversationId: testConversationId,
            });

            const msg2 = await messageRepository.createMessage(testUser2.id, {
                content: "Hi there!",
                conversationId: testConversationId,
            });

            const messages_result = await messageRepository.getMessagesByConversationId(
                testConversationId
            );

            expect(messages_result).toHaveLength(2);
            expect(messages_result[0].id).toBe(msg2.id);
            expect(messages_result[1].id).toBe(msg1.id);
        });

        it("should delete conversation and cascade delete messages", async () => {
            await messageRepository.createMessage(testUser1.id, {
                content: "Message to delete",
                conversationId: testConversationId,
            });

            await conversationRepository.deleteConversation(testConversationId);

            const result = await messageRepository.getMessagesByConversationId(testConversationId);

            expect(result).toHaveLength(0);
        });
    });
});
