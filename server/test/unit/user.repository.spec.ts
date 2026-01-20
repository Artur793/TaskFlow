import { UserRepository } from "../../src/database/repository/user.repository";
import { users } from "../../src/database/schema/users.schema";
import { eq, or, ilike } from "drizzle-orm";

describe("UserRepository (unit)", () => {
    let repository: UserRepository;
    let db: any;

    beforeEach(() => {
        db = {
            query: {
                users: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        };

        repository = new UserRepository(db);
    });

    // ---------------------------
    // getAllUsers
    // ---------------------------
    describe("getAllUsers", () => {
        it("returns users without relations", async () => {
            const mockUsers = [{ id: 1 }];
            db.query.users.findMany.mockResolvedValue(mockUsers);

            const result = await repository.getAllUsers(false);

            expect(db.query.users.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ with: undefined }),
            );
            expect(result).toEqual(mockUsers);
        });

        it("returns users with relations", async () => {
            const mockUsers = [{ id: 1 }];
            db.query.users.findMany.mockResolvedValue(mockUsers);

            const result = await repository.getAllUsers(true);

            expect(db.query.users.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    with: expect.objectContaining({
                        taskAssignments: expect.any(Object),
                        comments: true,
                        createdProjects: true,
                    }),
                }),
            );
            expect(result).toEqual(mockUsers);
        });

        it("applies searchTerm", async () => {
            db.query.users.findMany.mockResolvedValue([]);

            await repository.getAllUsers(false, "John");

            expect(db.query.users.findMany).toHaveBeenCalled();
        });
    });

    // ---------------------------
    // getUserById
    // ---------------------------
    describe("getUserById", () => {
        it("returns user without relations", async () => {
            const user = { id: 1 };
            db.query.users.findFirst.mockResolvedValue(user);

            const result = await repository.getUserById(1, false);

            expect(db.query.users.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(users.id, 1),
                    with: undefined,
                }),
            );
            expect(result).toBe(user);
        });

        it("returns user with relations", async () => {
            const user = { id: 1 };
            db.query.users.findFirst.mockResolvedValue(user);

            const result = await repository.getUserById(1, true);

            expect(db.query.users.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(users.id, 1),
                    with: expect.objectContaining({
                        taskAssignments: expect.any(Object),
                        comments: true,
                        createdProjects: true,
                    }),
                }),
            );
            expect(result).toBe(user);
        });
    });

    // ---------------------------
    // getUserByEmail
    // ---------------------------
    describe("getUserByEmail", () => {
        it("returns user by email", async () => {
            const user = { id: 1, email: "test@example.com" };
            db.query.users.findFirst.mockResolvedValue(user);

            const result = await repository.getUserByEmail("test@example.com");

            expect(db.query.users.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({ where: eq(users.email, "test@example.com") }),
            );
            expect(result).toBe(user);
        });
    });

    // ---------------------------
    // createUser
    // ---------------------------
    describe("createUser", () => {
        it("inserts a new user and returns it", async () => {
            const newUser = { id: 1, email: "new@example.com" };
            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([newUser]),
            });

            const result = await repository.createUser({ email: "new@example.com" } as any);

            expect(db.insert).toHaveBeenCalledWith(users);
            expect(result).toEqual(newUser);
        });
    });

    // ---------------------------
    // updateUser
    // ---------------------------
    describe("updateUser", () => {
        it("updates a user and returns it", async () => {
            const updatedUser = { id: 1, email: "updated@example.com" };
            db.update.mockReturnValue({
                set: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([updatedUser]),
            });

            const result = await repository.updateUser(1, { email: "updated@example.com" } as any);

            expect(db.update).toHaveBeenCalledWith(users);
            expect(result).toEqual(updatedUser);
        });
    });

    // ---------------------------
    // deleteUser
    // ---------------------------
    describe("deleteUser", () => {
        it("deletes a user by id", async () => {
            const whereMock = jest.fn();
            db.delete.mockReturnValue({ where: whereMock });

            await repository.deleteUser(1);

            expect(db.delete).toHaveBeenCalledWith(users);
            expect(whereMock).toHaveBeenCalledWith(eq(users.id, 1));
        });
    });
});
