import { TaskRepository } from "../../src/database/repository/task.repository";
import { tasks } from "../../src/database/schema/tasks.schema";
import { eq } from "drizzle-orm";

describe("TaskRepository (unit)", () => {
    let repository: TaskRepository;
    let db: any;

    beforeEach(() => {
        db = {
            query: {
                tasks: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        };

        repository = new TaskRepository(db);
    });

    // ---------------------------
    // getAllTasks
    // ---------------------------
    describe("getAllTasks", () => {
        it("returns tasks with relations", async () => {
            const tasksData = [{ id: 1 }];
            db.query.tasks.findMany.mockResolvedValue(tasksData);

            const result = await repository.getAllTasks(true);

            expect(db.query.tasks.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    with: expect.objectContaining({
                        comments: true,
                        assignments: expect.objectContaining({ with: { user: true } }),
                        project: true,
                    }),
                }),
            );
            expect(result).toEqual(tasksData);
        });

        it("returns tasks without relations", async () => {
            const tasksData = [{ id: 1 }];
            db.query.tasks.findMany.mockResolvedValue(tasksData);

            const result = await repository.getAllTasks(false);

            expect(db.query.tasks.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ with: undefined }),
            );
            expect(result).toEqual(tasksData);
        });
    });

    // ---------------------------
    // getTaskById
    // ---------------------------
    describe("getTaskById", () => {
        it("returns task with relations", async () => {
            const task = { id: 1 };
            db.query.tasks.findFirst.mockResolvedValue(task);

            const result = await repository.getTaskById(1, true);

            expect(db.query.tasks.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(tasks.id, 1),
                    with: expect.objectContaining({
                        comments: true,
                        assignments: expect.objectContaining({ with: { user: true } }),
                        project: true,
                    }),
                }),
            );
            expect(result).toBe(task);
        });

        it("returns task without relations", async () => {
            const task = { id: 1 };
            db.query.tasks.findFirst.mockResolvedValue(task);

            const result = await repository.getTaskById(1, false);

            expect(db.query.tasks.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(tasks.id, 1),
                    with: undefined,
                }),
            );
            expect(result).toBe(task);
        });
    });

    // ---------------------------
    // getByProjectId
    // ---------------------------
    describe("getByProjectId", () => {
        it("returns tasks for project with relations", async () => {
            const tasksData = [{ id: 1 }];
            db.query.tasks.findMany.mockResolvedValue(tasksData);

            const result = await repository.getByProjectId(5, true);

            expect(db.query.tasks.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(tasks.projectId, 5),
                    with: expect.objectContaining({
                        comments: true,
                        assignments: expect.objectContaining({ with: { user: true } }),
                    }),
                }),
            );
            expect(result).toEqual(tasksData);
        });

        it("returns tasks for project without relations", async () => {
            const tasksData = [{ id: 1 }];
            db.query.tasks.findMany.mockResolvedValue(tasksData);

            const result = await repository.getByProjectId(5, false);

            expect(db.query.tasks.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(tasks.projectId, 5),
                    with: undefined,
                }),
            );
            expect(result).toEqual(tasksData);
        });
    });

    // ---------------------------
    // create
    // ---------------------------
    describe("create", () => {
        it("inserts a new task and returns it", async () => {
            const newTask = { id: 1, title: "Test Task" };

            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([newTask]),
            });

            const result = await repository.create({ title: "Test Task" } as any);

            expect(db.insert).toHaveBeenCalledWith(tasks);
            expect(result).toEqual(newTask);
        });
    });

    // ---------------------------
    // update
    // ---------------------------
    describe("update", () => {
        it("updates a task and returns it", async () => {
            const updatedTask = { id: 1, title: "Updated Task" };

            db.update.mockReturnValue({
                set: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([updatedTask]),
            });

            const result = await repository.update(1, { title: "Updated Task" } as any);

            expect(db.update).toHaveBeenCalledWith(tasks);
            expect(result).toEqual(updatedTask);
        });
    });

    // ---------------------------
    // delete
    // ---------------------------
    describe("delete", () => {
        it("deletes a task by id", async () => {
            const whereMock = jest.fn();
            db.delete.mockReturnValue({ where: whereMock });

            await repository.delete(1);

            expect(db.delete).toHaveBeenCalledWith(tasks);
            expect(whereMock).toHaveBeenCalledWith(eq(tasks.id, 1));
        });
    });
});
