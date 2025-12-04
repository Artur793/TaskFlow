import {
    pgTable,
    integer,
    timestamp,
    primaryKey,
} from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { users } from "./users.schema";
import { tasks } from "./tasks.schema";

export const taskAssignments = pgTable(
    "task_assignments",
    {
        taskId: integer("task_id")
            .references(() => tasks.id)
            .notNull(),
        userId: integer("user_id")
            .references(() => users.id)
            .notNull(),
        assignedAt: timestamp("assigned_at").defaultNow().notNull(),
    },
    (table) => ({
        pk: primaryKey({ columns: [table.taskId, table.userId] }),
    })
);

export const taskAssignmentRelations = relations(
    taskAssignments,
    ({ one }) => ({
        user: one(users, {
            fields: [taskAssignments.userId],
            references: [users.id],
        }),
        task: one(tasks, {
            fields: [taskAssignments.taskId],
            references: [tasks.id],
        }),
    })
);
