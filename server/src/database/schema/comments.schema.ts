import { pgTable, text, integer, foreignKey } from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { tasks } from "./tasks.schema";
import { users } from "./users.schema";

export const comments = pgTable(
    "comments",
    {
        id: primaryId(),

        taskId: integer("task_id")
            .references(() => tasks.id, { onDelete: "cascade" })
            .notNull(),

        authorUserId: integer("author_user_id")
            .references(() => users.id)
            .notNull(),

        parentCommentId: integer("parent_comment_id"), // nullable by default

        content: text("content").notNull(),

        ...timestamps,
    },
    (table) => ({
        parentFk: foreignKey({
            columns: [table.parentCommentId],
            foreignColumns: [table.id],
        }).onDelete("cascade"),
    }),
);

export const commentRelations = relations(comments, ({ one, many }) => ({
    task: one(tasks, {
        fields: [comments.taskId],
        references: [tasks.id],
    }),
    author: one(users, {
        fields: [comments.authorUserId],
        references: [users.id],
    }),

    parent: one(comments, {
        fields: [comments.parentCommentId],
        references: [comments.id],
        relationName: "comment_replies",
    }),

    replies: many(comments, {
        relationName: "comment_replies",
    }),
}));
