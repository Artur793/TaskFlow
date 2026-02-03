import { pgTable, text, integer, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { projects } from "./projects.schema";
import { messages } from "./messages.schema";
import { conversationParticipants } from "./conversationParticipants.schema"; 

// Definiert, um welche Art von Chat es sich handelt
export const conversationTypeEnum = pgEnum("conversation_type", [
    "DIRECT",
    "PROJECT",
    "GROUP"
]);

export const conversations = pgTable("conversations", {
    id: primaryId(),
    type: conversationTypeEnum("type").notNull(),
    projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }), 
    name: text("name"),
    
    ...timestamps,
});

// --- RELATIONEN ---
export const conversationRelations = relations(conversations, ({ many, one }) => ({
    messages: many(messages),
    participants: many(conversationParticipants),
    project: one(projects, {
        fields: [conversations.projectId],
        references: [projects.id],
    }),
}));