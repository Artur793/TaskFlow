import { ProjectMemberRepository } from "../../src/database/repository/projectMembers.repository";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import { eq, and } from "drizzle-orm";

describe("ProjectMemberRepository (unit)", () => {
    let repository: ProjectMemberRepository;
    let db: any;

    beforeEach(() => {
        db = {
            query: {
                projectMembers: {
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            delete: jest.fn(),
            select: jest.fn(),
        };

        repository = new ProjectMemberRepository(db);
    });

    // ---------------------------
    // addMember
    // ---------------------------
    describe("addMember", () => {
        it("returns existing member if already exists", async () => {
            const existing = { projectId: 1, userId: 2 };
            db.query.projectMembers.findFirst.mockResolvedValue(existing);

            const result = await repository.addMember(1, 2);

            expect(db.insert).not.toHaveBeenCalled();
            expect(result).toBe(existing);
        });

        it("inserts new member if not existing", async () => {
            db.query.projectMembers.findFirst.mockResolvedValue(null);

            const inserted = { projectId: 1, userId: 2 };

            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue([inserted]),
            });

            const result = await repository.addMember(1, 2);

            expect(db.insert).toHaveBeenCalledWith(projectMembers);
            expect(result).toEqual(inserted);
        });
    });

    // ---------------------------
    // removeMember
    // ---------------------------
    describe("removeMember", () => {
        it("deletes member with correct condition", async () => {
            const whereMock = jest.fn();
            db.delete.mockReturnValue({ where: whereMock });

            await repository.removeMember(1, 2);

            expect(db.delete).toHaveBeenCalledWith(projectMembers);
            expect(whereMock).toHaveBeenCalledWith(
                and(eq(projectMembers.projectId, 1), eq(projectMembers.userId, 2)),
            );
        });
    });

    // ---------------------------
    // isMember
    // ---------------------------
    describe("isMember", () => {
        it("checks if user is member", async () => {
            const member = { projectId: 1, userId: 2 };
            db.query.projectMembers.findFirst.mockResolvedValue(member);

            const result = await repository.isMember(1, 2);

            expect(db.query.projectMembers.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: and(eq(projectMembers.projectId, 1), eq(projectMembers.userId, 2)),
                }),
            );
            expect(result).toBe(member);
        });
    });

    // ---------------------------
    // getMembersByProjectId
    // ---------------------------
    describe("getMembersByProjectId", () => {
        it("returns project members", async () => {
            const rows = [{ userId: 1 }, { userId: 2 }];

            db.select.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                innerJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockResolvedValue(rows),
            });

            const result = await repository.getMembersByProjectId(1);

            expect(result).toEqual(rows);
        });
    });
});
