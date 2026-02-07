import { pgTable, text } from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { taskAssignments } from "./taskAssignments.schema";
import { comments } from "./comments.schema";
import { projects } from "./projects.schema";
import { projectMembers } from "./projectMembers.schema";
import { conversationParticipants } from "./conversationParticipants.schema";

export const users = pgTable("users", {
    id: primaryId(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    imageUrl: text("image_url"),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    phoneNumber: text("phone_number"),
    ...timestamps,
});

// Beziehungen
export const userRelations = relations(users, ({ many }) => ({
    taskAssignments: many(taskAssignments),
    comments: many(comments),
    createdProjects: many(projects),
    projectMembers: many(projectMembers),
    chatMemberships: many(conversationParticipants),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
