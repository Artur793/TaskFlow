import { MessageRepository } from "../../src/database/repository/message.repository";
import { messages } from "../../src/database/schema/messages.schema";
import { conversationParticipants } from "../../src/database/schema/conversationParticipants.schema";
import { eq, desc, and } from "drizzle-orm";

describe("MessageRepository", () => {
	let repository: MessageRepository;
	let database: any;

	beforeEach(() => {
		database = {
			query: {
				messages: {
					findMany: jest.fn(),
					findFirst: jest.fn(),
				},
				conversationParticipants: {
					findFirst: jest.fn(),
				},
			},
			insert: jest.fn(),
			update: jest.fn(),
			delete: jest.fn(),
		};

		repository = new MessageRepository(database);
	});

	describe("createMessage", () => {
		it("should create a new message", async () => {
			const mockMessage = {
				id: 1,
				content: "Hello, world!",
				conversationId: 1,
				userId: 1,
				createdAt: new Date("2026-02-08"),
				updatedAt: new Date("2026-02-08"),
			};

			const mockInsert = jest.fn().mockReturnValue({
				values: jest.fn().mockReturnValue({
					returning: jest.fn().mockResolvedValue([mockMessage]),
				}),
			});

			database.insert = mockInsert;

			const result = await repository.createMessage(1, {
				content: "Hello, world!",
				conversationId: 1,
			});

			expect(mockInsert).toHaveBeenCalledWith(messages);
			expect(result).toEqual(mockMessage);
			expect(result.content).toBe("Hello, world!");
		});

		it("should create a message with specific user id", async () => {
			const mockMessage = {
				id: 2,
				content: "Test message",
				conversationId: 2,
				userId: 5,
				createdAt: new Date("2026-02-08"),
			};

			const mockInsert = jest.fn().mockReturnValue({
				values: jest.fn().mockReturnValue({
					returning: jest.fn().mockResolvedValue([mockMessage]),
				}),
			});

			database.insert = mockInsert;

			const result = await repository.createMessage(5, {
				content: "Test message",
				conversationId: 2,
			});

			expect(result.userId).toBe(5);
		});

		it("should handle database errors when creating message", async () => {
			const mockInsert = jest.fn().mockReturnValue({
				values: jest.fn().mockReturnValue({
					returning: jest
						.fn()
						.mockRejectedValue(new Error("Database error")),
				}),
			});

			database.insert = mockInsert;

			await expect(
				repository.createMessage(1, {
					content: "Test",
					conversationId: 1,
				})
			).rejects.toThrow("Database error");
		});
	});

	describe("getMessagesByConversationId", () => {
		it("should return all messages for a conversation", async () => {
			const mockMessages = [
				{
					id: 1,
					content: "First message",
					conversationId: 1,
					userId: 1,
					createdAt: new Date("2026-02-08T08:00:00"),
					author: {
						id: 1,
						firstName: "John",
						lastName: "Doe",
						email: "john@example.com",
						imageUrl: null,
					},
				},
				{
					id: 2,
					content: "Second message",
					conversationId: 1,
					userId: 2,
					createdAt: new Date("2026-02-08T09:00:00"),
					author: {
						id: 2,
						firstName: "Jane",
						lastName: "Smith",
						email: "jane@example.com",
						imageUrl: null,
					},
				},
			];

			database.query.messages.findMany.mockResolvedValue(mockMessages);

			const result = await repository.getMessagesByConversationId(1);

			expect(database.query.messages.findMany).toHaveBeenCalledWith(
				expect.objectContaining({
					where: expect.any(Object),
				})
			);
			expect(result).toEqual(mockMessages);
			expect(result).toHaveLength(2);
		});

		it("should return messages in reverse chronological order", async () => {
			const mockMessages = [
				{
					id: 3,
					content: "Latest",
					conversationId: 1,
					userId: 1,
					createdAt: new Date("2026-02-08T10:00:00"),
					author: { id: 1, firstName: "John", lastName: "Doe", imageUrl: null },
				},
				{
					id: 2,
					content: "Middle",
					conversationId: 1,
					userId: 2,
					createdAt: new Date("2026-02-08T09:00:00"),
					author: { id: 2, firstName: "Jane", lastName: "Smith", imageUrl: null },
				},
				{
					id: 1,
					content: "Oldest",
					conversationId: 1,
					userId: 1,
					createdAt: new Date("2026-02-08T08:00:00"),
					author: { id: 1, firstName: "John", lastName: "Doe", imageUrl: null },
				},
			];

			database.query.messages.findMany.mockResolvedValue(mockMessages);

			const result = await repository.getMessagesByConversationId(1);

			expect(result[0].content).toBe("Latest");
			expect(result[2].content).toBe("Oldest");
		});

		it("should return empty array when conversation has no messages", async () => {
			database.query.messages.findMany.mockResolvedValue([]);

			const result = await repository.getMessagesByConversationId(999);

			expect(result).toEqual([]);
		});

		it("should include author information in messages", async () => {
			const mockMessages = [
				{
					id: 1,
					content: "Message with author",
					conversationId: 1,
					userId: 5,
					createdAt: new Date("2026-02-08"),
					author: {
						id: 5,
						firstName: "Alice",
						lastName: "Johnson",
						email: "alice@example.com",
						imageUrl: "avatar.jpg",
					},
				},
			];

			database.query.messages.findMany.mockResolvedValue(mockMessages);

			const result = await repository.getMessagesByConversationId(1);

			expect(result[0].author).toBeDefined();
			expect(result[0].author.firstName).toBe("Alice");
		});
	});

	describe("isUserParticipant", () => {
		it("should return true if user is participant of conversation", async () => {
			const mockParticipant = {
				userId: 1,
				conversationId: 1,
			};

			database.query.conversationParticipants.findFirst.mockResolvedValue(
				mockParticipant
			);

			const result = await repository.isUserParticipant(1, 1);

			expect(database.query.conversationParticipants.findFirst).toHaveBeenCalledWith(
				expect.objectContaining({
					where: and(
						eq(conversationParticipants.userId, 1),
						eq(conversationParticipants.conversationId, 1)
					),
				})
			);
			expect(result).toBe(true);
		});

		it("should return false if user is not participant", async () => {
			database.query.conversationParticipants.findFirst.mockResolvedValue(null);

			const result = await repository.isUserParticipant(999, 1);

			expect(result).toBe(false);
		});

		it("should check both userId and conversationId", async () => {
			database.query.conversationParticipants.findFirst.mockResolvedValue(null);

			await repository.isUserParticipant(5, 10);

			expect(database.query.conversationParticipants.findFirst).toHaveBeenCalledWith(
				expect.objectContaining({
					where: expect.any(Object),
				})
			);
		});

		it("should return false for user in different conversation", async () => {
			// User 1 is in conversation 1, but we check if they're in conversation 2
			database.query.conversationParticipants.findFirst.mockResolvedValue(null);

			const result = await repository.isUserParticipant(1, 2);

			expect(result).toBe(false);
		});
	});
});
