import { pgTable, integer, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./users.schema";
import { projects } from "./projects.schema";

export const projectMembers = pgTable(
    "project_members",
    {
        projectId: integer("project_id")
            .notNull()
            .references(() => projects.id, { onDelete: "cascade" }),
        userId: integer("user_id")
            .notNull()
            .references(() => users.id),
        joinedAt: timestamp("joined_at").defaultNow().notNull(),
    },
    (t) => ({
        // Composite Primary Key: Ein User kann nur einmal im selben Projekt sein
        pk: primaryKey({ columns: [t.projectId, t.userId] }),
    }),
);

// Relationen definieren
export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
    project: one(projects, {
        fields: [projectMembers.projectId],
        references: [projects.id],
    }),
    user: one(users, {
        fields: [projectMembers.userId],
        references: [users.id],
    }),
}));
