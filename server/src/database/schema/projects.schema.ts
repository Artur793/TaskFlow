import { pgTable, text, date, integer } from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { users } from "./users.schema";
import { tasks } from "./tasks.schema";
import { projectMembers } from "./projectMembers.schema"; // Importieren

export const projects = pgTable("projects", {
    id: primaryId(),
    title: text("title").notNull(),
    startDate: date("start_date").notNull(),
    dueDate: date("due_date").notNull(),
    description: text("description"),
    createdByUserId: integer("created_by_user_id")
        .references(() => users.id)
        .notNull(),
    ...timestamps,
});

// Relationen
export const projectRelations = relations(projects, ({ many, one }) => ({
    tasks: many(tasks),
    owner: one(users, {
        fields: [projects.createdByUserId],
        references: [users.id],
    }),
    // NEU: Relation zu den Mitgliedern hinzufügen
    members: many(projectMembers),
}));

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
