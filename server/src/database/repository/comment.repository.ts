import { eq } from "drizzle-orm";
import { comments } from "../schema/comments.schema";
import { Database } from "../db";
import {
    CreateComment,
    UpdateComment,
} from "../../validation/comment.validation";

export class CommentRepository {
    constructor(private readonly database: Database) {}

    async getByTaskId(taskId: number) {
        return this.database.query.comments.findMany({
            where: eq(comments.taskId, taskId),
            with: {
                author: true,
                task: true,
                replies: {
                    with: {
                        author: true,
                    }
                }
            },
            orderBy: (comments, { asc }) => [asc(comments.createdAt)],
        });
    }

    async getById(id: number) {
        return this.database.query.comments.findFirst({
            where: eq(comments.id, id),
            with: { author: true },
        });
    }

    async create(data: CreateComment) {
        const [comment] = await this.database
            .insert(comments)
            .values(data)
            .returning();
        return comment;
    }

    async update(id: number, data: UpdateComment) {
        const [updated] = await this.database
            .update(comments)
            .set(data)
            .where(eq(comments.id, id))
            .returning();
        return updated;
    }

    async delete(id: number) {
        return this.database.delete(comments).where(eq(comments.id, id));
    }
}
