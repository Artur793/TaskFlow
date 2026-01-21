import {
    TaskAssignmentRepository,
    taskAssignmemtFilter,
} from "../../src/database/repository/taskAssignment.repository";
import { taskAssignments } from "../../src/database/schema/taskAssignments.schema";
import { tasks } from "../../src/database/schema/tasks.schema";
import { users } from "../../src/database/schema/users.schema";
import { eq, and, like, sql, or } from "drizzle-orm";

describe("TaskAssignmentRepository (unit)", () => {
    let repository: TaskAssignmentRepository;
    let db: any;

    beforeEach(() => {
        db = {
            insert: jest.fn(),
            delete: jest.fn(),
            query: {
                taskAssignments: {
                    findMany: jest.fn(),
                },
            },
            select: jest.fn().mockReturnThis(),
            from: jest.fn().mockReturnThis(),
            innerJoin: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
        };

        repository = new TaskAssignmentRepository(db);
    });

    // ---------------------------
    // assignUser
    // ---------------------------
    describe("assignUser", () => {
        it("should insert a task assignment and return it", async () => {
            const assignment = { taskId: 1, userId: 2 };
            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([assignment]),
            });

            const result = await repository.assignUser(1, 2);

            expect(db.insert).toHaveBeenCalledWith(taskAssignments);
            expect(result).toEqual(assignment);
        });
    });

    // ---------------------------
    // removeUser
    // ---------------------------
    describe("removeUser", () => {
        it("should delete a task assignment by taskId and userId", async () => {
            const whereMock = jest.fn();
            db.delete.mockReturnValue({ where: whereMock });

            await repository.removeUser(1, 2);

            expect(db.delete).toHaveBeenCalledWith(taskAssignments);
            expect(whereMock).toHaveBeenCalledWith(
                and(eq(taskAssignments.taskId, 1), eq(taskAssignments.userId, 2)),
            );
        });
    });

    // ---------------------------
    // getUsersForTask
    // ---------------------------
    describe("getUsersForTask", () => {
        it("should return all users assigned to a task", async () => {
            const mockUsers = [{ userId: 1 }, { userId: 2 }];
            db.query.taskAssignments.findMany.mockResolvedValue(mockUsers);

            const result = await repository.getUsersForTask(1);

            expect(db.query.taskAssignments.findMany).toHaveBeenCalledWith({
                where: eq(taskAssignments.taskId, 1),
                with: { user: true },
            });
            expect(result).toEqual(mockUsers);
        });
    });

    // ---------------------------
    // getTasksForUser
    // ---------------------------
    describe("getTasksForUser", () => {
        it("should return tasks for a user with filters", async () => {
            const mockTasks = [{ id: 1, title: "Task 1" }];
            db.where.mockResolvedValue(mockTasks);

            const filter: taskAssignmemtFilter = {
                searchTerm: "Task",
                status: "open",
                priority: "high",
            };

            const result = await repository.getTasksForUser(1, filter);

            // Ensure the query builder was called
            expect(db.select).toHaveBeenCalled();
            expect(db.from).toHaveBeenCalledWith(taskAssignments);
            expect(db.innerJoin).toHaveBeenCalledTimes(2);
            expect(db.where).toHaveBeenCalled();
            expect(result).toEqual(mockTasks);
        });

        it("should handle empty filters", async () => {
            const mockTasks = [{ id: 1, title: "Task 1" }];
            db.where.mockResolvedValue(mockTasks);

            const filter: taskAssignmemtFilter = {};

            const result = await repository.getTasksForUser(1, filter);

            expect(db.select).toHaveBeenCalled();
            expect(db.where).toHaveBeenCalled();
            expect(result).toEqual(mockTasks);
        });
    });
});
