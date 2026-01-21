import { FileRepository } from "../../src/database/repository/file.repository";
import { files } from "../../src/database/schema/files.schema";
import { eq } from "drizzle-orm";

describe("FileRepository (unit)", () => {
    let repository: FileRepository;
    let db: any;

    beforeEach(() => {
        db = {
            query: {
                files: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            delete: jest.fn(),
        };

        repository = new FileRepository(db);
    });

    describe("create", () => {
        it("should insert and return a file", async () => {
            const input = {
                projectId: 1,
                uploadedBy: 2,
                fileName: "test.pdf",
                filePath: "/uploads/test.pdf",
                fileSize: 1024,
                mimeType: "application/pdf",
            };

            const insertedFile = { id: 1, ...input };
            const fileWithUploader = {
                ...insertedFile,
                uploader: { firstName: "John", lastName: "Doe" },
            };

            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([insertedFile]),
            });

            db.query.files.findFirst.mockResolvedValue(fileWithUploader);

            const result = await repository.create(input as any);

            expect(db.insert).toHaveBeenCalledWith(files);
            expect(result).toEqual(fileWithUploader);
        });

        it("should throw error if file creation fails", async () => {
            const input = {
                projectId: 1,
                uploadedBy: 2,
                fileName: "test.pdf",
                filePath: "/uploads/test.pdf",
                fileSize: 1024,
                mimeType: "application/pdf",
            };

            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([]),
            });

            await expect(repository.create(input as any)).rejects.toThrow(
                "File creation failed",
            );
        });
    });

    describe("getFilesByProjectId", () => {
        it("should return files for a project", async () => {
            const mockFiles = [
                {
                    id: 1,
                    fileName: "test1.pdf",
                    uploader: { firstName: "John", lastName: "Doe" },
                },
                {
                    id: 2,
                    fileName: "test2.pdf",
                    uploader: { firstName: "Jane", lastName: "Smith" },
                },
            ];

            db.query.files.findMany.mockResolvedValue(mockFiles);

            const result = await repository.getFilesByProjectId(1);

            expect(db.query.files.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(files.projectId, 1),
                }),
            );
            expect(result).toEqual(mockFiles);
        });
    });

    describe("getFileById", () => {
        it("should return a file by id", async () => {
            const mockFile = {
                id: 1,
                fileName: "test.pdf",
                uploader: { firstName: "John", lastName: "Doe" },
            };

            db.query.files.findFirst.mockResolvedValue(mockFile);

            const result = await repository.getFileById(1);

            expect(db.query.files.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(files.id, 1),
                }),
            );
            expect(result).toEqual(mockFile);
        });
    });

    describe("delete", () => {
        it("should delete a file by id", async () => {
            const whereMock = jest.fn();
            db.delete.mockReturnValue({ where: whereMock });

            await repository.delete(1);

            expect(db.delete).toHaveBeenCalledWith(files);
            expect(whereMock).toHaveBeenCalledWith(eq(files.id, 1));
        });
    });
});
