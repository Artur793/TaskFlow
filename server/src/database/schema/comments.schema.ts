import {
    pgTable,
    text,
    integer,
} from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { tasks } from "./tasks.schema";
import { users } from "./users.schema";

export const comments = pgTable("comments", {
    id: primaryId(),
    taskId: integer("task_id")
        .references(() => tasks.id, { onDelete: "cascade" })
        .notNull(),
    authorUserId: integer("author_user_id")
        .references(() => users.id)
        .notNull(),
    content: text("content").notNull(),
    ...timestamps
});

export const commentRelations = relations(comments, ({ one }) => ({
    task: one(tasks, {
        fields: [comments.taskId],
        references: [tasks.id],
    }),
    author: one(users, {
        fields: [comments.authorUserId],
        references: [users.id],
    }),
}));
