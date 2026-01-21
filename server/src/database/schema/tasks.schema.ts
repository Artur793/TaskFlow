import { pgTable, serial, text, integer, date, timestamp } from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { projects } from "./projects.schema";
import { comments } from "./comments.schema";
import { taskAssignments } from "./taskAssignments.schema";

export const tasks = pgTable("tasks", {
    id: primaryId(),
    projectId: integer("project_id")
        .references(() => projects.id, { onDelete: "cascade" })
        .notNull(),
    title: text("title").notNull(),
    status: text("status").notNull(),
    startDate: date("start_date").notNull(),
    dueDate: date("due_date").notNull(),
    priority: text("priority").notNull(),
    description: text("description"),
    ...timestamps,
});

// Relationen
export const taskRelations = relations(tasks, ({ many, one }) => ({
    // Each task belongs to one project
    project: one(projects, {
        fields: [tasks.projectId],
        references: [projects.id],
    }),
    // A task can have many comments linked to it
    comments: many(comments),
    // A task can have many taskAssignments , which connect tasks to users
    assignments: many(taskAssignments),
}));

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
