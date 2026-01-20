import { CommentRepository } from "../../src/database/repository/comment.repository";
import { comments } from "../../src/database/schema/comments.schema";
import { eq } from "drizzle-orm";

describe("CommentRepository", () => {
    let repository: CommentRepository;
    let database: any;

    beforeEach(() => {
        database = {
            query: {
                comments: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        };

        repository = new CommentRepository(database);
    });

    describe("getByTaskId", () => {
        it("should return comments for a task id", async () => {
            const mockComments = [{ id: 1 }, { id: 2 }];
            database.query.comments.findMany.mockResolvedValue(mockComments);

            const result = await repository.getByTaskId(10);

            expect(database.query.comments.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(comments.taskId, 10),
                }),
            );

            expect(result).toEqual(mockComments);
        });
    });

    describe("getById", () => {
        it("should return a comment by id", async () => {
            const mockComment = { id: 1 };
            database.query.comments.findFirst.mockResolvedValue(mockComment);

            const result = await repository.getById(1);

            expect(database.query.comments.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(comments.id, 1),
                }),
            );

            expect(result).toEqual(mockComment);
        });
    });

    describe("create", () => {
        it("should insert and return a comment", async () => {
            const input = { content: "hello", taskId: 1, authorId: 2 };
            const returned = [{ id: 1, ...input }];

            database.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue(returned),
            });

            const result = await repository.create(input as any);

            expect(database.insert).toHaveBeenCalledWith(comments);
            expect(result).toEqual(returned[0]);
        });
    });

    describe("update", () => {
        it("should update and return the comment", async () => {
            const updated = [{ id: 1, content: "updated" }];

            database.update.mockReturnValue({
                set: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue(updated),
            });

            const result = await repository.update(1, { content: "updated" } as any);

            expect(database.update).toHaveBeenCalledWith(comments);
            expect(result).toEqual(updated[0]);
        });
    });

    describe("delete", () => {
        it("should delete a comment by id", async () => {
            const whereMock = jest.fn();
            database.delete.mockReturnValue({ where: whereMock });

            await repository.delete(1);

            expect(database.delete).toHaveBeenCalledWith(comments);
            expect(whereMock).toHaveBeenCalledWith(eq(comments.id, 1));
        });
    });
});
