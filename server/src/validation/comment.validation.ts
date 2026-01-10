import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { comments } from "../database/schema/comments.schema";


export const selectCommentSchema = createSelectSchema(comments);

export const createCommentSchema = createInsertSchema(comments, {
    taskId: z.number().int().positive(),        // must be a valid task ID
    authorUserId: z.number().int().positive(),  // must be a valid user ID
    content: z.string().min(1, "Comment cannot be empty"), // text must not be empty
    parentCommentId: z.number().int().positive().nullable().optional(),
});

export const updateCommentSchema = createInsertSchema(comments, {
    content: z.string().min(1, "Comment cannot be empty").optional(), // only text can be updated
});

// ------------------------------
// TYPES
// ------------------------------
export type DbComment = z.infer<typeof selectCommentSchema>;
export type CreateComment = z.infer<typeof createCommentSchema>;
export type UpdateComment = z.infer<typeof updateCommentSchema>;
