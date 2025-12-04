import {
    pgTable,
    serial,
    text,
    integer,
    date,
    timestamp
} from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { projects } from "./projects.schema";
import { comments } from "./comments.schema";
import { taskAssignments } from "./taskAssignments.schema";

export const tasks = pgTable("tasks", {
    id: primaryId(),
    projectId: integer("project_id")
        .references(() => projects.id)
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
    project: one(projects, {
        fields: [tasks.projectId],
        references: [projects.id],
    }),
    comments: many(comments),
    assignments: many(taskAssignments),
}));
