import { eq, or, ilike } from "drizzle-orm";
import { users } from "../schema/users.schema";
import { Database } from "../db";
import { CreateUser, UpdateUser } from "../../validation/user.validation";

export class UserRepository {
    constructor(private readonly db: Database) {
    }

    async getAllUsers(includeRelations = false, searchTerm = "") {
        let whereCondition = undefined;

        if(searchTerm) {
            const term = `%${searchTerm}%`;
            whereCondition = or(
                ilike(users.firstName, term),
                ilike(users.lastName, term),
                ilike(users.email, term)
            )
        }
        
        return this.db.query.users.findMany({
            where: whereCondition,
            with: includeRelations
                ? {
                taskAssignments: {
                    with: { task:true },
                },
                    comments: true,
                    createdProjects: true,
                }
                : undefined,
        });
    }

    async getUserById(id: number, includeRelations = false) {
        return this.db.query.users.findFirst({
            where: eq(users.id, id),
            with: includeRelations
                ? {
                    taskAssignments: {
                        with: { task: true },
                    },
                    comments: true,
                    createdProjects: true,
                }
                : undefined,
        });
    }

    async getUserByEmail(email: string) {
        return this.db.query.users.findFirst({
            where: eq(users.email, email),
        });
    }

    async createUser(data: CreateUser) {
        const [user] = await this.db.insert(users)
            .values(data)
            .returning();
        return user;
    }

    async updateUser(id: number, data: UpdateUser) {
        const [user] = await this.db.update(users)
            .set(data)
            .where(eq(users.id, id))
            .returning();
        return user;
    }

    async deleteUser(id: number) {
        return this.db.delete(users).where(eq(users.id, id));
    }
}