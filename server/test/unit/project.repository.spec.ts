import { ProjectRepository } from "../../src/database/repository/project.repository";
import { projects } from "../../src/database/schema/projects.schema";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import { eq } from "drizzle-orm";

describe("ProjectRepository (unit)", () => {
    let repository: ProjectRepository;
    let db: any;

    beforeEach(() => {
        db = {
            query: {
                projects: {
                    findMany: jest.fn(),
                    findFirst: jest.fn(),
                },
            },
            select: jest.fn(),
            insert: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        };

        repository = new ProjectRepository(db);
    });

    // ---------------------------
    // getAllProjects
    // ---------------------------
    describe("getAllProjects", () => {
        it("returns projects without relations", async () => {
            const rows = [{ id: 1 }];
            db.query.projects.findMany.mockResolvedValue(rows);

            const result = await repository.getAllProjects(false);

            expect(db.query.projects.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    with: undefined,
                }),
            );
            expect(result).toEqual(rows);
        });

        it("applies search term", async () => {
            db.query.projects.findMany.mockResolvedValue([]);

            await repository.getAllProjects(true, "test");

            expect(db.query.projects.findMany).toHaveBeenCalled();
        });
    });

    // ---------------------------
    // getProjectById
    // ---------------------------
    describe("getProjectById", () => {
        it("calls findFirst with correct id", async () => {
            const project = { id: 1 };
            db.query.projects.findFirst.mockResolvedValue(project);

            const result = await repository.getProjectById(1);

            expect(db.query.projects.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: eq(projects.id, 1),
                }),
            );
            expect(result).toBe(project);
        });
    });

    // ---------------------------
    // getProjectsByUserId
    // ---------------------------
    describe("getProjectsByUserId", () => {
        it("returns nested projects with tasks", async () => {
            const rows = [
                {
                    projectId: 1,
                    title: "Project",
                    description: null,
                    startDate: null,
                    dueDate: null,
                    createdByUserId: 10,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    taskId: 5,
                    taskTitle: "Task",
                    taskStatus: "open",
                    taskPriority: "high",
                    taskStartDate: null,
                    taskDueDate: null,
                    taskDescription: null,
                    taskCreatedAt: new Date(),
                    taskUpdatedAt: new Date(),
                },
            ];

            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                orderBy: jest.fn().mockResolvedValue(rows),
            });

            const result = await repository.getProjectsByUserId(10);

            expect(result).toHaveLength(1);
            expect(result[0].tasks).toHaveLength(1);
        });
    });

    // ---------------------------
    // getProjectAuthor
    // ---------------------------
    describe("getProjectAuthor", () => {
        it("returns author or null", async () => {
            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                innerJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockResolvedValue([{ id: 1 }]),
            });

            const result = await repository.getProjectAuthor(1);

            expect(result).toEqual({ id: 1 });
        });
    });

    // ---------------------------
    // getUsersForProject
    // ---------------------------
    describe("getUsersForProject", () => {
        it("returns null if project not found", async () => {
            db.query.projects.findFirst.mockResolvedValue(null);

            const result = await repository.getUsersForProject(1);

            expect(result).toBeNull();
        });

        it("returns unique users", async () => {
            db.query.projects.findFirst.mockResolvedValue({ id: 1, createdByUserId: 2 });

            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockResolvedValue([
                    { id: 1 },
                    { id: 1 }, // duplicate
                    { id: 2 },
                ]),
            });

            const result = await repository.getUsersForProject(1);

            expect(result).toHaveLength(2);
        });
    });

    // ---------------------------
    // isUserMemberOrOwner
    // ---------------------------
    describe("isUserMemberOrOwner", () => {
        it("returns true if found", async () => {
            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockResolvedValue([{ id: 1 }]),
            });

            const result = await repository.isUserMemberOrOwner(1, 2);

            expect(result).toBe(true);
        });

        it("returns false if not found", async () => {
            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                limit: jest.fn().mockResolvedValue([]),
            });

            const result = await repository.isUserMemberOrOwner(1, 2);

            expect(result).toBe(false);
        });
    });

    // ---------------------------
    // create_Project
    // ---------------------------
    describe("create_Project", () => {
        it("creates project and member", async () => {
            const project = { id: 1 };

            db.insert.mockReturnValueOnce({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([project]),
            });

            db.insert.mockReturnValueOnce({
                values: jest.fn(),
            });

            const result = await repository.create_Project({
                title: "Test",
                createdByUserId: 2,
            } as any);

            expect(result).toEqual(project);
            expect(db.insert).toHaveBeenCalledWith(projectMembers);
        });
    });

    // ---------------------------
    // update_Project
    // ---------------------------
    describe("update_Project", () => {
        it("updates and returns project", async () => {
            const project = { id: 1 };

            db.update.mockReturnValue({
                set: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([project]),
            });

            const result = await repository.update_Project(1, { title: "Updated" } as any);

            expect(result).toEqual(project);
        });
    });

    // ---------------------------
    // delete_Project
    // ---------------------------
    describe("delete_Project", () => {
        it("deletes project", async () => {
            db.delete.mockReturnValue({
                where: jest.fn(),
            });

            await repository.delete_Project(1);

            expect(db.delete).toHaveBeenCalledWith(projects);
        });
    });
});
