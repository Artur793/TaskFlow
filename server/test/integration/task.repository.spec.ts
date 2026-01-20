import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { TaskRepository } from "../../src/database/repository/task.repository";
import { databaseSchema } from "../../src/database/schema";
import { tasks } from "../../src/database/schema/tasks.schema";
import { projects } from "../../src/database/schema/projects.schema";
import { users } from "../../src/database/schema/users.schema";
import { taskAssignments } from "../../src/database/schema/taskAssignments.schema";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcrypt";
import { Database } from "../../src/database/db";
import { User } from "../../../client/src/api/users.api";
import { Project } from "../../../client/src/api/projects.api";

describe("TaskRepository (Integration)", () => {
    let db: Database;
    let repository: TaskRepository;
    let pool: Pool;

    let testUser1: User;
    let testUser2: User;
    let testProject1: Project;
    let testProject2: Project;

    beforeAll(async () => {
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({ connectionString: testDbUrl });
        db = drizzle({ client: pool, schema: databaseSchema, casing: "snake_case" });
        repository = new TaskRepository(db);

        // Clear all test data at the start to ensure clean slate
        // Delete in reverse order of foreign key dependencies
        await db.delete(taskAssignments);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);
    });

    beforeEach(async () => {
        // Clean up test data (delete in reverse order of foreign key dependencies)
        await db.delete(taskAssignments);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);

        // Create test users
        const hashedPassword = await bcrypt.hash("password123", 10);

        const userResults = await db
            .insert(users)
            .values([
                {
                    firstName: "TaskJohn",
                    lastName: "TaskDoe",
                    email: `taskjohn-${Date.now()}@test.com`,
                    passwordHash: hashedPassword,
                    phoneNumber: "1234567890",
                    imageUrl: null,
                },
                {
                    firstName: "TaskJane",
                    lastName: "TaskSmith",
                    email: `taskjane-${Date.now()}@test.com`,
                    passwordHash: hashedPassword,
                    phoneNumber: "0987654321",
                    imageUrl: null,
                },
            ])
            .returning();

        testUser1 = userResults[0];
        testUser2 = userResults[1];

        // Create test projects
        const projectResults = await db
            .insert(projects)
            .values([
                {
                    title: "Test Project 1",
                    description: "First test project",
                    startDate: "2025-01-01",
                    dueDate: "2025-12-31",
                    createdByUserId: testUser1.id,
                },
                {
                    title: "Test Project 2",
                    description: "Second test project",
                    startDate: "2025-02-01",
                    dueDate: "2025-11-30",
                    createdByUserId: testUser2.id,
                },
            ])
            .returning();
        let project1 = {
            ...projectResults[0],
            updatedAt: projectResults[0].updatedAt.toISOString().slice(0, 10),
            createdAt: projectResults[0].createdAt.toISOString().slice(0, 10),
        };

        let project2 = {
            ...projectResults[1],
            updatedAt: projectResults[1].updatedAt.toISOString().slice(0, 10),
            createdAt: projectResults[1].createdAt.toISOString().slice(0, 10),
        };

        testProject1 = project1;
        testProject2 = project2;
    });

    afterAll(async () => {
        // Clean up all test data after tests complete
        await db.delete(taskAssignments);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);
        await pool.end();
    });

    // ========== getAllTasks ==========
    describe("getAllTasks", () => {
        it("should return all tasks with relations by default", async () => {
            await db.insert(tasks).values([
                {
                    title: "Task 1",
                    description: "First task",
                    status: "todo",
                    priority: "high",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                },
                {
                    title: "Task 2",
                    description: "Second task",
                    status: "in_progress",
                    priority: "medium",
                    projectId: testProject1.id,
                    startDate: "2025-01-10",
                    dueDate: "2025-01-20",
                },
            ]);

            const allTasks = await repository.getAllTasks();

            expect(allTasks).toHaveLength(2);
            expect(allTasks[0].title).toBe("Task 1");
            expect(allTasks[1].title).toBe("Task 2");
            expect((allTasks[0] as any).project).toBeDefined();
        });

        it("should return all tasks without relations when includeRelations is false", async () => {
            await db.insert(tasks).values({
                title: "Task 1",
                description: "First task",
                status: "todo",
                priority: "high",
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            });

            const allTasks = await repository.getAllTasks(false);

            expect(allTasks).toHaveLength(1);
            expect(allTasks[0].title).toBe("Task 1");
            expect((allTasks[0] as any).project).toBeUndefined();
        });
    });

    // ========== getTaskById ==========
    describe("getTaskById", () => {
        it("should return a task by ID with relations", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Task 1",
                    description: "First task",
                    status: "todo",
                    priority: "high",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            const foundTask = await repository.getTaskById(createdTask.id);

            expect(foundTask).toBeDefined();
            expect(foundTask?.title).toBe("Task 1");
            expect(foundTask?.description).toBe("First task");
            expect((foundTask as any).project).toBeDefined();
        });

        it("should return a task by ID without relations when includeRelations is false", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Task 1",
                    description: "First task",
                    status: "todo",
                    priority: "high",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            const foundTask = await repository.getTaskById(createdTask.id, false);

            expect(foundTask).toBeDefined();
            expect(foundTask?.title).toBe("Task 1");
            expect((foundTask as any).project).toBeUndefined();
        });

        it("should return undefined for non-existent task ID", async () => {
            const foundTask = await repository.getTaskById(9999);

            expect(foundTask).toBeUndefined();
        });
    });

    // ========== getByProjectId ==========
    describe("getByProjectId", () => {
        it("should return all tasks for a specific project", async () => {
            await db.insert(tasks).values([
                {
                    title: "Task 1",
                    description: "First task",
                    status: "todo",
                    priority: "high",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                },
                {
                    title: "Task 2",
                    description: "Second task",
                    status: "in_progress",
                    priority: "medium",
                    projectId: testProject1.id,
                    startDate: "2025-01-10",
                    dueDate: "2025-01-20",
                },
                {
                    title: "Task 3",
                    description: "Third task",
                    status: "done",
                    priority: "low",
                    projectId: testProject2.id,
                    startDate: "2025-02-05",
                    dueDate: "2025-02-15",
                },
            ]);

            const projectTasks = await repository.getByProjectId(testProject1.id);

            expect(projectTasks).toHaveLength(2);
            expect(projectTasks[0].title).toBe("Task 1");
            expect(projectTasks[1].title).toBe("Task 2");
        });

        it("should return empty array when project has no tasks", async () => {
            const projectTasks = await repository.getByProjectId(testProject2.id);

            expect(projectTasks).toHaveLength(0);
        });

        it("should return tasks without relations when includeRelations is false", async () => {
            await db.insert(tasks).values({
                title: "Task 1",
                description: "First task",
                status: "todo",
                priority: "high",
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            });

            const projectTasks = await repository.getByProjectId(testProject1.id, false);

            expect(projectTasks).toHaveLength(1);
            expect((projectTasks[0] as any).project).toBeUndefined();
        });
    });

    // ========== create ==========
    describe("create", () => {
        it("should create a new task", async () => {
            const newTaskData = {
                title: "New Task",
                description: "Test task creation",
                status: "todo" as const,
                priority: "high" as const,
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            };

            const createdTask = await repository.create(newTaskData);

            expect(createdTask).toBeDefined();
            expect(createdTask?.title).toBe("New Task");
            expect(createdTask?.description).toBe("Test task creation");
            expect(createdTask?.status).toBe("todo");
            expect(createdTask?.priority).toBe("high");
            expect(createdTask?.projectId).toBe(testProject1.id);
        });

        it("should create task with minimum required fields", async () => {
            const newTaskData = {
                title: "Minimal Task",
                status: "todo" as const,
                priority: "medium" as const,
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            };

            const createdTask = await repository.create(newTaskData);

            expect(createdTask).toBeDefined();
            expect(createdTask?.title).toBe("Minimal Task");
            expect(createdTask?.description).toBeNull();
        });

        it("should create task with all priority levels", async () => {
            const priorities = ["low", "medium", "high"] as const;

            const results = await Promise.all(
                priorities.map((priority) =>
                    repository.create({
                        title: `Task with ${priority} priority`,
                        description: "Test",
                        status: "todo",
                        priority: priority,
                        projectId: testProject1.id,
                        startDate: "2025-01-05",
                        dueDate: "2025-01-15",
                    }),
                ),
            );

            expect(results).toHaveLength(3);
            expect(results[0]?.priority).toBe("low");
            expect(results[1]?.priority).toBe("medium");
            expect(results[2]?.priority).toBe("high");
        });

        it("should create task with all status values", async () => {
            const statuses = ["todo", "in_progress", "done"] as const;

            const results = await Promise.all(
                statuses.map((status) =>
                    repository.create({
                        title: `Task with ${status} status`,
                        status: status,
                        priority: "medium",
                        projectId: testProject1.id,
                        startDate: "2025-01-05",
                        dueDate: "2025-01-15",
                    }),
                ),
            );

            expect(results).toHaveLength(3);
            expect(results[0]?.status).toBe("todo");
            expect(results[1]?.status).toBe("in_progress");
            expect(results[2]?.status).toBe("done");
        });
    });

    // ========== update ==========
    describe("update", () => {
        it("should update a task", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Original Task",
                    description: "Original description",
                    status: "todo",
                    priority: "low",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            const updatedTask = await repository.update(createdTask.id, {
                title: "Updated Task",
                description: "Updated description",
                status: "in_progress",
                priority: "high",
            });

            expect(updatedTask).toBeDefined();
            expect(updatedTask?.title).toBe("Updated Task");
            expect(updatedTask?.description).toBe("Updated description");
            expect(updatedTask?.status).toBe("in_progress");
            expect(updatedTask?.priority).toBe("high");
        });

        it("should update only some fields", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Original Task",
                    description: "Original description",
                    status: "todo",
                    priority: "low",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            const updatedTask = await repository.update(createdTask.id, {
                title: "Updated Title",
            });

            expect(updatedTask?.title).toBe("Updated Title");
            expect(updatedTask?.description).toBe("Original description");
            expect(updatedTask?.status).toBe("todo");
        });

        it("should return undefined when updating non-existent task", async () => {
            const updatedTask = await repository.update(9999, {
                title: "Updated Task",
            });

            expect(updatedTask).toBeUndefined();
        });
    });

    // ========== delete ==========
    describe("delete", () => {
        it("should delete a task", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Task to Delete",
                    description: "This will be deleted",
                    status: "todo",
                    priority: "low",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            await repository.delete(createdTask.id);

            const deletedTask = await repository.getTaskById(createdTask.id);
            expect(deletedTask).toBeUndefined();
        });

        it("should handle deleting non-existent task gracefully", async () => {
            // Should not throw an error when deleting non-existent task
            const result = await repository.delete(9999);
            expect(result).toBeDefined();
        });

        it("should delete task and clean up assignments", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Task with assignments",
                    status: "todo",
                    priority: "medium",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            // Create task assignments
            await db.insert(taskAssignments).values([
                {
                    taskId: createdTask.id,
                    userId: testUser1.id,
                },
                {
                    taskId: createdTask.id,
                    userId: testUser2.id,
                },
            ]);

            await repository.delete(createdTask.id);

            // Verify task is deleted
            const deletedTask = await repository.getTaskById(createdTask.id);
            expect(deletedTask).toBeUndefined();

            // Verify assignments are also deleted (cascade)
            const remainingAssignments = await db
                .select()
                .from(taskAssignments)
                .where(eq(taskAssignments.taskId, createdTask.id));

            expect(remainingAssignments).toHaveLength(0);
        });
    });

    // ========== Edge Cases ==========
    describe("Edge Cases", () => {
        it("should handle task with very long title", async () => {
            const longTitle = "A".repeat(500);
            const newTaskData = {
                title: longTitle,
                status: "todo" as const,
                priority: "low" as const,
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            };

            const createdTask = await repository.create(newTaskData);

            expect(createdTask?.title).toBe(longTitle);
        });

        it("should handle multiple tasks with same title", async () => {
            const taskData = {
                title: "Duplicate Title",
                status: "todo" as const,
                priority: "medium" as const,
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-01-15",
            };

            const task1 = await repository.create(taskData);
            const task2 = await repository.create(taskData);

            expect(task1?.id).not.toBe(task2?.id);
            expect(task1?.title).toBe(task2?.title);
        });

        it("should preserve task order by creation", async () => {
            const tasks_to_create = [
                {
                    title: "First Task",
                    status: "todo" as const,
                    priority: "high" as const,
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                },
                {
                    title: "Second Task",
                    status: "todo" as const,
                    priority: "medium" as const,
                    projectId: testProject1.id,
                    startDate: "2025-01-06",
                    dueDate: "2025-01-16",
                },
                {
                    title: "Third Task",
                    status: "todo" as const,
                    priority: "low" as const,
                    projectId: testProject1.id,
                    startDate: "2025-01-07",
                    dueDate: "2025-01-17",
                },
            ];

            for (const taskData of tasks_to_create) {
                await repository.create(taskData);
            }

            const allTasks = await repository.getAllTasks();

            expect(allTasks).toHaveLength(3);
            expect(allTasks[0].title).toBe("First Task");
            expect(allTasks[1].title).toBe("Second Task");
            expect(allTasks[2].title).toBe("Third Task");
        });

        it("should handle task dates correctly", async () => {
            const newTaskData = {
                title: "Task with dates",
                status: "todo" as const,
                priority: "medium" as const,
                projectId: testProject1.id,
                startDate: "2025-01-05",
                dueDate: "2025-12-31",
            };

            const createdTask = await repository.create(newTaskData);

            expect(createdTask?.startDate).toBe("2025-01-05");
            expect(createdTask?.dueDate).toBe("2025-12-31");
        });

        it("should retrieve task with all relations populated", async () => {
            const [createdTask] = await db
                .insert(tasks)
                .values({
                    title: "Task with relations",
                    status: "todo",
                    priority: "high",
                    projectId: testProject1.id,
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                })
                .returning();

            const foundTask = await repository.getTaskById(createdTask.id, true);

            expect((foundTask as any).project).toBeDefined();
            expect((foundTask as any).comments).toBeDefined();
            expect((foundTask as any).assignments).toBeDefined();
        });
    });
});
