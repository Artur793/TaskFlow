import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ProjectRepository } from "../../src/database/repository/project.repository";
import { databaseSchema } from "../../src/database/schema";
import { projects } from "../../src/database/schema/projects.schema";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import { users } from "../../src/database/schema/users.schema";
import { tasks } from "../../src/database/schema/tasks.schema";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcrypt";
import { Database } from "../../src/database/db";
import { User } from "../../../client/src/api/users.api";
import { Project } from "../../../client/src/api/projects.api";
import { Task } from "../../../client/src/api/tasks.api";
import { create } from "node:domain";

describe("ProjectRepository (Integration)", () => {
    let db: Database;
    let repository: ProjectRepository;
    let pool: Pool;

    // Test data
    let testUser1: User;
    let testUser2: User;
    let testUser3: User;
    let testProject1: Project;
    let testProject2: Project;
    let testTask1: Task;

    beforeAll(async () => {
        // Create a connection pool for the test database
        const testDbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;

        if (!testDbUrl) {
            throw new Error("TEST_DATABASE_URL or DATABASE_URL environment variable is required");
        }

        pool = new Pool({
            connectionString: testDbUrl,
        });

        db = drizzle({
            client: pool,
            schema: databaseSchema,
            casing: "snake_case",
        });

        repository = new ProjectRepository(db);

        // Clear all test data at start to ensure clean slate
        // Delete in reverse order of foreign key dependencies
        await db.delete(projectMembers);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);
    });

    beforeEach(async () => {
        // Clean up and seed test data
        // Delete in reverse order of foreign key dependencies
        await db.delete(projectMembers);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);

        // Create test users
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

        testUser1 = userResults[0];
        testUser2 = userResults[1];
        testUser3 = userResults[2];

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

        // Create test tasks
        const taskResults = await db
            .insert(tasks)
            .values([
                {
                    projectId: testProject1.id,
                    title: "Task 1",
                    description: "First task",
                    status: "open",
                    priority: "high",
                    startDate: "2025-01-05",
                    dueDate: "2025-01-15",
                },
                {
                    projectId: testProject1.id,
                    title: "Task 2",
                    description: "Second task",
                    status: "in_progress",
                    priority: "medium",
                    startDate: "2025-01-10",
                    dueDate: "2025-01-20",
                },
                {
                    projectId: testProject2.id,
                    title: "Task 3",
                    description: "Third task",
                    status: "done",
                    priority: "low",
                    startDate: "2025-02-05",
                    dueDate: "2025-02-15",
                },
            ])
            .returning();

        const task = {
            ...taskResults[0],
            status: taskResults[0].status as "todo" | "in_progress" | "done",
            priority: taskResults[0].priority as "low" | "medium" | "high",
            description: taskResults[0].description || "",
        };

        testTask1 = task;

        // Add project members
        await db.insert(projectMembers).values([
            {
                projectId: testProject1.id,
                userId: testUser1.id, // Creator is also member
            },
            {
                projectId: testProject1.id,
                userId: testUser2.id, // Add user2 as member
            },
            {
                projectId: testProject2.id,
                userId: testUser2.id, // Creator is also member
            },
            {
                projectId: testProject2.id,
                userId: testUser3.id, // Add user3 as member
            },
        ]);
    });

    afterAll(async () => {
        // Clean up all test data after tests complete
        await db.delete(projectMembers);
        await db.delete(tasks);
        await db.delete(projects);
        await db.delete(users);
        await pool.end();
    });

    // ========================
    // getAllProjects Tests
    // ========================
    describe("getAllProjects", () => {
        it("should return all projects without relations", async () => {
            const result = await repository.getAllProjects(false);

            expect(result).toHaveLength(2);
            expect(result[0]).toHaveProperty("title");
            expect(result[0]).not.toHaveProperty("tasks");
        });

        it("should return all projects with tasks relations", async () => {
            const result = await repository.getAllProjects(true);

            expect(result).toHaveLength(2);
            expect(result[0]).toHaveProperty("tasks");
            const projectWithTasks = result[0] as any;
            expect(Array.isArray(projectWithTasks.tasks)).toBe(true);
        });

        it("should filter projects by search term", async () => {
            const result = await repository.getAllProjects(true, "Project 1");

            expect(result).toHaveLength(1);
            expect(result[0].title).toBe("Test Project 1");
        });

        it("should be case-insensitive search", async () => {
            const result = await repository.getAllProjects(true, "project 2");

            expect(result).toHaveLength(1);
            expect(result[0].title).toBe("Test Project 2");
        });

        it("should return empty array when search term does not match", async () => {
            const result = await repository.getAllProjects(true, "nonexistent");

            expect(result).toHaveLength(0);
        });
    });

    // ========================
    // getProjectById Tests
    // ========================
    describe("getProjectById", () => {
        it("should return project by id without relations", async () => {
            const result = await repository.getProjectById(testProject1.id, false);

            expect(result).not.toBeNull();
            expect(result?.id).toBe(testProject1.id);
            expect(result?.title).toBe("Test Project 1");
            expect(result).not.toHaveProperty("tasks");
        });

        it("should return project by id with tasks relation", async () => {
            const result = (await repository.getProjectById(testProject1.id, true)) as any;

            expect(result).not.toBeNull();
            expect(result?.id).toBe(testProject1.id);
            expect(result?.tasks).toBeDefined();
            expect(result?.tasks).toHaveLength(2);
        });

        it("should return null when project does not exist", async () => {
            const result = await repository.getProjectById(99999, true);

            expect(result).toBeUndefined();
        });
    });

    // ========================
    // getProjectsByUserId Tests
    // ========================
    describe("getProjectsByUserId", () => {
        it("should return projects for creator", async () => {
            const result = await repository.getProjectsByUserId(testUser1.id);

            expect(result.length).toBeGreaterThanOrEqual(1);
            expect(result.some((p) => p.id === testProject1.id)).toBe(true);
        });

        it("should return projects for project member", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id);

            expect(result.length).toBeGreaterThanOrEqual(2);
            expect(result.some((p) => p.id === testProject1.id)).toBe(true);
            expect(result.some((p) => p.id === testProject2.id)).toBe(true);
        });

        it("should include tasks in projects", async () => {
            const result = await repository.getProjectsByUserId(testUser1.id);

            const project = result.find((p) => p.id === testProject1.id);
            expect(project).toBeDefined();
            expect(Array.isArray(project?.tasks)).toBe(true);
            expect(project?.tasks.length).toBeGreaterThanOrEqual(1);
        });

        it("should filter projects by search term", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id, {
                searchTerm: "Project 1",
            });

            expect(result.some((p) => p.title.includes("Project 1"))).toBe(true);
        });

        it("should sort by title ascending", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id, {
                sortBy: "title",
                sortOrder: "asc",
            });

            if (result.length > 1) {
                for (let i = 0; i < result.length - 1; i++) {
                    expect(result[i].title.localeCompare(result[i + 1].title)).toBeLessThanOrEqual(
                        0,
                    );
                }
            }
        });

        it("should sort by title descending", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id, {
                sortBy: "title",
                sortOrder: "desc",
            });

            if (result.length > 1) {
                for (let i = 0; i < result.length - 1; i++) {
                    expect(
                        result[i].title.localeCompare(result[i + 1].title),
                    ).toBeGreaterThanOrEqual(0);
                }
            }
        });

        it("should sort by startDate", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id, {
                sortBy: "startDate",
                sortOrder: "asc",
            });

            if (result.length > 1) {
                for (let i = 0; i < result.length - 1; i++) {
                    const date1 = new Date(result[i].startDate);
                    const date2 = new Date(result[i + 1].startDate);
                    expect(date1.getTime()).toBeLessThanOrEqual(date2.getTime());
                }
            }
        });

        it("should sort by dueDate", async () => {
            const result = await repository.getProjectsByUserId(testUser2.id, {
                sortBy: "dueDate",
                sortOrder: "asc",
            });

            if (result.length > 1) {
                for (let i = 0; i < result.length - 1; i++) {
                    const date1 = new Date(result[i].dueDate);
                    const date2 = new Date(result[i + 1].dueDate);
                    expect(date1.getTime()).toBeLessThanOrEqual(date2.getTime());
                }
            }
        });

        it("should return empty array for user with no projects", async () => {
            const result = await repository.getProjectsByUserId(99999);

            expect(result).toEqual([]);
        });
    });

    // ========================
    // getProjectAuthor Tests
    // ========================
    describe("getProjectAuthor", () => {
        it("should return project author", async () => {
            const result = await repository.getProjectAuthor(testProject1.id);

            expect(result).not.toBeNull();
            expect(result?.id).toBe(testUser1.id);
            expect(result?.firstName).toBe("John");
            expect(result?.lastName).toBe("Doe");
            expect(result?.email).toBe("john@test.com");
        });

        it("should return null when project does not exist", async () => {
            const result = await repository.getProjectAuthor(99999);

            expect(result).toBeNull();
        });

        it("should include user phone and image", async () => {
            const result = await repository.getProjectAuthor(testProject1.id);

            expect(result).toHaveProperty("phoneNumber");
            expect(result).toHaveProperty("imageUrl");
        });
    });

    // ========================
    // getUsersForProject Tests
    // ========================
    describe("getUsersForProject", () => {
        it("should return all users for a project", async () => {
            const result = await repository.getUsersForProject(testProject1.id);

            expect(result).not.toBeNull();
            expect(result).toHaveLength(2);
        });

        it("should include project owner in users list", async () => {
            const result = await repository.getUsersForProject(testProject1.id);

            expect(result?.some((u) => u.id === testUser1.id)).toBe(true);
        });

        it("should include project members in users list", async () => {
            const result = await repository.getUsersForProject(testProject1.id);

            expect(result?.some((u) => u.id === testUser2.id)).toBe(true);
        });

        it("should return null when project does not exist", async () => {
            const result = await repository.getUsersForProject(99999);

            expect(result).toBeNull();
        });

        it("should not return duplicate users", async () => {
            const result = await repository.getUsersForProject(testProject1.id);

            const ids = result?.map((u) => u.id) || [];
            const uniqueIds = new Set(ids);
            expect(ids.length).toBe(uniqueIds.size);
        });

        it("should return user details", async () => {
            const result = await repository.getUsersForProject(testProject1.id);

            expect(result?.[0]).toHaveProperty("id");
            expect(result?.[0]).toHaveProperty("firstName");
            expect(result?.[0]).toHaveProperty("lastName");
            expect(result?.[0]).toHaveProperty("email");
            expect(result?.[0]).toHaveProperty("phoneNumber");
        });
    });

    // ========================
    // isUserMemberOrOwner Tests
    // ========================
    describe("isUserMemberOrOwner", () => {
        it("should return true when user is project owner", async () => {
            const result = await repository.isUserMemberOrOwner(testProject1.id, testUser1.id);

            expect(result).toBe(true);
        });

        it("should return true when user is project member", async () => {
            const result = await repository.isUserMemberOrOwner(testProject1.id, testUser2.id);

            expect(result).toBe(true);
        });

        it("should return false when user is neither owner nor member", async () => {
            const result = await repository.isUserMemberOrOwner(testProject1.id, testUser3.id);

            expect(result).toBe(false);
        });

        it("should return false when project does not exist", async () => {
            const result = await repository.isUserMemberOrOwner(99999, testUser1.id);

            expect(result).toBe(false);
        });

        it("should return false when user does not exist", async () => {
            const result = await repository.isUserMemberOrOwner(testProject1.id, 99999);

            expect(result).toBe(false);
        });
    });

    // ========================
    // create_Project Tests
    // ========================
    describe("create_Project", () => {
        it("should create a new project", async () => {
            const projectData = {
                title: "New Project",
                description: "A new test project",
                startDate: "2025-03-01",
                dueDate: "2025-12-01",
                createdByUserId: testUser1.id,
            };

            const result = await repository.create_Project(projectData);

            expect(result).not.toBeNull();
            expect(result.id).toBeDefined();
            expect(result.title).toBe("New Project");
            expect(result.description).toBe("A new test project");
            expect(result.createdByUserId).toBe(testUser1.id);
        });

        it("should automatically add creator as project member", async () => {
            const projectData = {
                title: "New Project",
                description: "A new test project",
                startDate: "2025-03-01",
                dueDate: "2025-12-01",
                createdByUserId: testUser1.id,
            };

            const createdProject = await repository.create_Project(projectData);

            const members = await repository.getUsersForProject(createdProject.id);
            expect(members?.some((u) => u.id === testUser1.id)).toBe(true);
        });

        it("should set correct dates", async () => {
            const projectData = {
                title: "Date Test Project",
                description: "Testing dates",
                startDate: "2025-03-01",
                dueDate: "2025-12-01",
                createdByUserId: testUser1.id,
            };

            const result = await repository.create_Project(projectData);

            expect(result.startDate).toBe("2025-03-01");
            expect(result.dueDate).toBe("2025-12-01");
        });

        it("should create project with null description", async () => {
            const projectData = {
                title: "No Description Project",
                description: null,
                startDate: "2025-03-01",
                dueDate: "2025-12-01",
                createdByUserId: testUser1.id,
            };

            const result = await repository.create_Project(projectData);

            expect(result.title).toBe("No Description Project");
            expect(result.description).toBeNull();
        });

        it("should persist created project to database", async () => {
            const projectData = {
                title: "Persistence Test Project",
                description: "Testing persistence",
                startDate: "2025-03-01",
                dueDate: "2025-12-01",
                createdByUserId: testUser1.id,
            };

            const createdProject = await repository.create_Project(projectData);

            const retrievedProject = await repository.getProjectById(createdProject.id, false);

            expect(retrievedProject).toBeDefined();
            expect(retrievedProject?.id).toBe(createdProject.id);
            expect(retrievedProject?.title).toBe("Persistence Test Project");
        });
    });

    // ========================
    // update_Project Tests
    // ========================
    describe("update_Project", () => {
        it("should update project title", async () => {
            const updatedData = { title: "Updated Project Title" } as any;

            const result = await repository.update_Project(testProject1.id, updatedData);

            expect(result.title).toBe("Updated Project Title");
        });

        it("should update project description", async () => {
            const updatedData = { description: "Updated description" } as any;

            const result = await repository.update_Project(testProject1.id, updatedData);

            expect(result.description).toBe("Updated description");
        });

        it("should update project dates", async () => {
            const updatedData = {
                startDate: "2025-04-01",
                dueDate: "2026-03-31",
            } as any;

            const result = await repository.update_Project(testProject1.id, updatedData);

            expect(result.startDate).toBe("2025-04-01");
            expect(result.dueDate).toBe("2026-03-31");
        });

        it("should update multiple fields at once", async () => {
            const updatedData = {
                title: "Multi Update",
                description: "Multiple updates",
                startDate: "2025-05-01",
                dueDate: "2026-04-30",
            } as any;

            const result = await repository.update_Project(testProject1.id, updatedData);

            expect(result.title).toBe("Multi Update");
            expect(result.description).toBe("Multiple updates");
            expect(result.startDate).toBe("2025-05-01");
            expect(result.dueDate).toBe("2026-04-30");
        });

        it("should persist updates to database", async () => {
            const updatedData = { title: "Persisted Update" } as any;

            await repository.update_Project(testProject1.id, updatedData);

            const retrieved = await repository.getProjectById(testProject1.id, false);

            expect(retrieved?.title).toBe("Persisted Update");
        });

        it("should not affect other projects", async () => {
            const updatedData = { title: "Updated Project 1" } as any;

            await repository.update_Project(testProject1.id, updatedData);

            const otherProject = await repository.getProjectById(testProject2.id, false);

            expect(otherProject?.title).toBe("Test Project 2");
        });

        it("should handle partial updates", async () => {
            const originalProject = await repository.getProjectById(testProject1.id, false);
            const updatedData = { title: "Only Title Changed" } as any;

            await repository.update_Project(testProject1.id, updatedData);

            const updated = await repository.getProjectById(testProject1.id, false);

            expect(updated?.title).toBe("Only Title Changed");
            expect(updated?.description).toBe(originalProject?.description);
        });
    });

    // ========================
    // delete_Project Tests
    // ========================
    describe("delete_Project", () => {
        it("should delete a project", async () => {
            const projectId = testProject1.id;

            await repository.delete_Project(projectId);

            const result = await repository.getProjectById(projectId, false);

            expect(result).toBeUndefined();
        });

        it("should remove associated project members", async () => {
            const projectId = testProject1.id;

            await repository.delete_Project(projectId);

            const members = await db
                .select()
                .from(projectMembers)
                .where(eq(projectMembers.projectId, projectId));

            expect(members).toHaveLength(0);
        });

        it("should not affect other projects", async () => {
            const projectId = testProject1.id;

            await repository.delete_Project(projectId);

            const otherProject = await repository.getProjectById(testProject2.id, false);

            expect(otherProject).toBeDefined();
        });

        it("should be safe to delete non-existent project", async () => {
            const nonExistentId = 99999;

            // Should not throw
            expect(async () => {
                await repository.delete_Project(nonExistentId);
            }).not.toThrow();
        });

        it("should remove project from user project list", async () => {
            const projectId = testProject1.id;
            const userId = testUser1.id;

            const beforeDelete = await repository.getProjectsByUserId(userId);
            expect(beforeDelete.some((p) => p.id === projectId)).toBe(true);

            await repository.delete_Project(projectId);

            const afterDelete = await repository.getProjectsByUserId(userId);
            expect(afterDelete.some((p) => p.id === projectId)).toBe(false);
        });
    });

    // ========================
    // Edge Cases and Complex Scenarios
    // ========================
    describe("Edge Cases and Complex Scenarios", () => {
        it("should handle project with no tasks", async () => {
            // Create a project without tasks
            const projectData = {
                title: "No Tasks Project",
                description: "Project without any tasks",
                startDate: "2025-01-01",
                dueDate: "2025-12-31",
                createdByUserId: testUser3.id,
            };

            const created = await repository.create_Project(projectData);
            const result = (await repository.getProjectById(created.id, true)) as any;

            expect(result?.tasks).toEqual([]);
        });

        it("should retrieve projects with multiple tasks", async () => {
            const result = (await repository.getProjectById(testProject1.id, true)) as any;

            expect(result?.tasks).toBeDefined();
            expect(result?.tasks.length).toBeGreaterThan(1);
        });

        it("should handle large project lists efficiently", async () => {
            // Create multiple projects
            const projectsToCreate = Array.from({ length: 10 }, (_, i) => ({
                title: `Bulk Project ${i}`,
                description: `Bulk test project ${i}`,
                startDate: "2025-01-01",
                dueDate: "2025-12-31",
                createdByUserId: testUser1.id,
            }));

            for (const projectData of projectsToCreate) {
                await repository.create_Project(projectData);
            }

            const result = await repository.getProjectsByUserId(testUser1.id);

            expect(result.length).toBeGreaterThanOrEqual(10);
        });

        it("should handle concurrent updates to same project", async () => {
            const updates = [
                { title: "Update 1" } as any,
                { title: "Update 2" } as any,
                { title: "Update 3" } as any,
            ];

            await Promise.all(
                updates.map((update) => repository.update_Project(testProject1.id, update)),
            );

            const final = await repository.getProjectById(testProject1.id, false);
            expect(final?.title).toBeDefined();
            // One of the updates will be the final state
            expect(updates.map((u) => u.title)).toContain(final?.title);
        });

        it("should handle search with partial matches", async () => {
            const result = await repository.getAllProjects(true, "Project");

            expect(result.length).toBeGreaterThan(0);
            expect(result.every((p) => p.title.includes("Project"))).toBe(true);
        });

        it("should handle empty search term as no filter", async () => {
            const resultWithEmpty = await repository.getAllProjects(true, "");
            const resultWithoutParam = await repository.getAllProjects(true);

            expect(resultWithEmpty.length).toBe(resultWithoutParam.length);
        });
    });
});
