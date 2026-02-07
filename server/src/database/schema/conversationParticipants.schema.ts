import { pgTable, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { users } from "./users.schema";
import { conversations } from "./conversations.schema";

export const conversationParticipants = pgTable("conversation_participants", {
    id: primaryId(),
    conversationId: integer("conversation_id")
        .references(() => conversations.id, { onDelete: "cascade" }) 
        .notNull(),
    userId: integer("user_id")
        .references(() => users.id, { onDelete: "cascade" })
        .notNull(),
    ...timestamps,
});

export const conversationParticipantRelations = relations(conversationParticipants, ({ one }) => ({
    conversation: one(conversations, {
        fields: [conversationParticipants.conversationId],
        references: [conversations.id],
    }),
    user: one(users, {
        fields: [conversationParticipants.userId],
        references: [users.id],
    }),
}));