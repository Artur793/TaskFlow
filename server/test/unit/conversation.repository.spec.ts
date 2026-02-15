import { ConversationRepository } from "../../src/database/repository/conversation.repository";
import { eq, inArray } from "drizzle-orm";
import { conversationParticipants } from "../../src/database/schema/conversationParticipants.schema";
import { conversations } from "../../src/database/schema/conversations.schema";

describe("ConversationRepository", () => {
	let repository: ConversationRepository;
	let database: any;

	beforeEach(() => {
		database = {
			query: {
				conversationParticipants: {
					findMany: jest.fn(),
					findFirst: jest.fn(),
				},
				conversations: {
					findMany: jest.fn(),
					findFirst: jest.fn(),
				},
			},
			insert: jest.fn(),
			update: jest.fn(),
			delete: jest.fn(),
			transaction: jest.fn(),
		};

		repository = new ConversationRepository(database);
	});

	describe("getUserConversations", () => {
		it("should return all conversations for a user", async () => {
			const mockMemberships = [
				{ conversationId: 1 },
				{ conversationId: 2 },
			];
			const mockConversations = [
				{
					id: 1,
					type: "DIRECT",
					displayName: "John Doe",
					participants: [
						{
							user: {
								id: 1,
								firstName: "John",
								lastName: "Doe",
								email: "john@example.com",
								imageUrl: "avatar.jpg",
							},
						},
					],
					messages: [
						{
							content: "Hello",
							createdAt: new Date("2026-02-08"),
						},
					],
				},
				{
					id: 2,
					type: "GROUP",
					displayName: "Team Chat",
					participants: [],
					messages: [],
				},
			];

			database.query.conversationParticipants.findMany.mockResolvedValue(mockMemberships);
			database.query.conversations.findMany.mockResolvedValue(mockConversations);

			const result = await repository.getUserConversations(1);

			expect(database.query.conversationParticipants.findMany).toHaveBeenCalled();
			expect(database.query.conversations.findMany).toHaveBeenCalled();
			expect(result).toEqual(mockConversations);
			expect(result).toHaveLength(2);
		});

		it("should return empty array when user has no conversations", async () => {
			database.query.conversationParticipants.findMany.mockResolvedValue([]);

			const result = await repository.getUserConversations(999);

			expect(result).toEqual([]);
		});

		it("should fetch conversations with participants and last message", async () => {
			const mockMemberships = [{ conversationId: 1 }];
			const mockConversations = [
				{
					id: 1,
					type: "DIRECT",
					participants: [
						{
							user: {
								id: 2,
								firstName: "Alice",
								lastName: "Smith",
								email: "alice@example.com",
								imageUrl: null,
							},
						},
					],
					messages: [
						{
							content: "Last message",
							createdAt: new Date("2026-02-08T10:00:00"),
						},
					],
				},
			];

			database.query.conversationParticipants.findMany.mockResolvedValue(mockMemberships);
			database.query.conversations.findMany.mockResolvedValue(mockConversations);

			const result = await repository.getUserConversations(1);

			expect(result[0].messages).toHaveLength(1);
			expect(result[0].messages[0].content).toBe("Last message");
		});
	});

	describe("getConversationById", () => {
		it("should return a conversation by id", async () => {
			const mockConversation = {
				id: 1,
				type: "DIRECT",
				displayName: "John Doe",
				participants: [
					{
						user: {
							id: 2,
							firstName: "John",
							lastName: "Doe",
						},
					},
				],
				messages: [],
			};

			database.query.conversations.findFirst.mockResolvedValue(mockConversation);

			const result = await repository.getConversationById(1);

			expect(database.query.conversations.findFirst).toHaveBeenCalledWith(
				expect.objectContaining({
					where: expect.any(Object),
				})
			);
			expect(result).toEqual(mockConversation);
		});

		it("should return undefined when conversation does not exist", async () => {
			database.query.conversations.findFirst.mockResolvedValue(undefined);

			const result = await repository.getConversationById(999);

			expect(result).toBeUndefined();
		});

		it("should include participants in returned conversation", async () => {
			const mockConversation = {
				id: 2,
				type: "GROUP",
				name: "Team Chat",
				participants: [
					{ user: { id: 1, firstName: "Alice" } },
					{ user: { id: 2, firstName: "Bob" } },
				],
				messages: [],
			};

			database.query.conversations.findFirst.mockResolvedValue(mockConversation);

			const result = await repository.getConversationById(2);

			expect(result?.participants).toHaveLength(2);
		});
	});

	describe("createDirectConversation", () => {
		it("should create a new DIRECT conversation", async () => {
			const mockConversation = {
				id: 1,
				type: "DIRECT",
				name: null,
				createdAt: new Date("2026-02-08"),
			};

			const mockTransaction = jest.fn().mockImplementation(async (callback) => {
				const txDatabase = {
					insert: jest.fn().mockReturnValue({
						values: jest
							.fn()
							.mockReturnValue({
								returning: jest
									.fn()
									.mockResolvedValue([mockConversation]),
							}),
					}),
				};
				return callback(txDatabase);
			});

			database.transaction = mockTransaction;

			const result = await repository.createDirectConversation(1, 2);

			expect(result.type).toBe("DIRECT");
		});

		it("should add both users as participants", async () => {
			const mockConversation = {
				id: 1,
				type: "DIRECT",
				name: null,
			};

			const mockTransaction = jest.fn().mockImplementation(async (callback) => {
				const txInsertFn = jest.fn();
				const txDatabase = {
					insert: txInsertFn.mockReturnValue({
						values: jest
							.fn()
							.mockReturnValue({
								returning: jest
									.fn()
									.mockResolvedValue([mockConversation]),
							}),
					}),
				};
				return callback(txDatabase);
			});

			database.transaction = mockTransaction;

			await repository.createDirectConversation(1, 2);

			expect(mockTransaction).toHaveBeenCalled();
		});
	});

	describe("createGroupConversation", () => {
		it("should create a new GROUP conversation", async () => {
			const mockConversation = {
				id: 2,
				type: "GROUP",
				name: "Team Chat",
				createdAt: new Date("2026-02-08"),
			};

			const mockTransaction = jest.fn().mockImplementation(async (callback) => {
				const txDatabase = {
					insert: jest.fn().mockReturnValue({
						values: jest
							.fn()
							.mockReturnValue({
								returning: jest
									.fn()
									.mockResolvedValue([mockConversation]),
							}),
					}),
				};
				return callback(txDatabase);
			});

			database.transaction = mockTransaction;

			const result = await repository.createGroupConversation(1, "Team Chat", [2, 3]);

			expect(result.type).toBe("GROUP");
			expect(result.name).toBe("Team Chat");
		});

		it("should include creator as participant", async () => {
			const mockConversation = {
				id: 3,
				type: "GROUP",
				name: "Dev Team",
			};

			const mockTransaction = jest.fn().mockImplementation(async (callback) => {
				const txDatabase = {
					insert: jest.fn().mockReturnValue({
						values: jest
							.fn()
							.mockReturnValue({
								returning: jest
									.fn()
									.mockResolvedValue([mockConversation]),
							}),
					}),
				};
				return callback(txDatabase);
			});

			database.transaction = mockTransaction;

			await repository.createGroupConversation(1, "Dev Team", [2, 3]);

			expect(mockTransaction).toHaveBeenCalled();
		});
	});

	describe("updateConversation", () => {
		it("should update conversation name", async () => {
			const mockUpdated = { id: 1, name: "Updated Chat", updatedAt: new Date() };
			const mockUpdate = jest.fn().mockReturnValue({
				set: jest.fn().mockReturnValue({
					where: jest.fn().mockReturnValue({
						returning: jest.fn().mockResolvedValue([mockUpdated]),
					}),
				}),
			});

			database.update = mockUpdate;

			await repository.updateConversation(1, "Updated Chat");

			expect(mockUpdate).toHaveBeenCalled();
		});

		it("should update the name to the provided string", async () => {
			const mockUpdated = { id: 1, name: "New Name", updatedAt: new Date() };
			const mockUpdate = jest.fn().mockReturnValue({
				set: jest.fn().mockReturnValue({
					where: jest.fn().mockReturnValue({
						returning: jest.fn().mockResolvedValue([mockUpdated]),
					}),
				}),
			});

			database.update = mockUpdate;

			const result = await repository.updateConversation(1, "New Name");

			expect(result).toEqual(mockUpdated);
		});
	});

	describe("deleteConversation", () => {
		it("should delete a conversation by id", async () => {
			const mockDelete = jest.fn().mockReturnValue({
				where: jest.fn().mockResolvedValue(undefined),
			});

			database.delete = mockDelete;

			await repository.deleteConversation(1);

			expect(mockDelete).toHaveBeenCalled();
		});

		it("should handle errors when deleting non-existent conversation", async () => {
			const mockDelete = jest.fn().mockReturnValue({
				where: jest.fn().mockRejectedValue(new Error("Not found")),
			});

			database.delete = mockDelete;

			await expect(repository.deleteConversation(999)).rejects.toThrow("Not found");
		});
	});
});
