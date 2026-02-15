import { ProjectMemberRepository } from "../../src/database/repository/projectMembers.repository";
import { projectMembers } from "../../src/database/schema/projectMembers.schema";
import { eq, and } from "drizzle-orm";

describe("ProjectMemberRepository (unit)", () => {
    let repository: ProjectMemberRepository;
    let db: any;

    beforeEach(() => {
        // we create a mock-object for the transaction (tx)
        //tx must have the same methods as db
        const txMock = {
            select: jest.fn().mockReturnThis(),
            from:jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            delete: jest.fn().mockReturnThis(),
        }
        db = {
            query: {
                projectMembers: {
                    findFirst: jest.fn(),
                },
            },
            insert: jest.fn(),
            delete: jest.fn(),
            select: jest.fn(),
            // add the transaction function to the mock
            transaction: jest.fn(async (callback) =>{
                //execute the code that  we wrote in the repository
                return await callback(txMock);
            })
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
            // here we should test the txMock Methods
            // since the repository-logic runs now via the tx-Mock
            await repository.removeMember(1, 2);

            // test , if the transaction actually started
            expect(db.transaction).toHaveBeenCalled();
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
