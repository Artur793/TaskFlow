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
            .references(() => tasks.id, { onDelete: "cascade" })
            .notNull(),
        userId: integer("user_id")
            .references(() => users.id)
            .notNull(),
        assignedAt: timestamp("assigned_at").defaultNow().notNull(),
    },
    (table) => ({
        // composite primary key : ensures uniqueness of (taskId , userId)
        pk: primaryKey({ columns: [table.taskId, table.userId] }),
    })
);

export const taskAssignmentRelations = relations(
    taskAssignments,
    ({ one }) => ({
        // Each assigment belongs to one user (connects an assignment to its user)
        user: one(users, {
            fields: [taskAssignments.userId],
            references: [users.id],
        }),
       // Each assigment belongs to one task (connects an assignment to its task
        task: one(tasks, {
            fields: [taskAssignments.taskId],
            references: [tasks.id],
        }),
    })
);
