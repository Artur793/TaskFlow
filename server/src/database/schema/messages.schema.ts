import { pgTable, text, integer, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { primaryId, timestamps } from "./common";
import { users } from "./users.schema";
import { conversations } from "./conversations.schema";

export const messages = pgTable("messages", {
    id: primaryId(),
    content: text("content").notNull(),
    userId: integer("user_id").references(() => users.id).notNull(),
    conversationId: integer("conversation_id")
        .references(() => conversations.id, { onDelete: "cascade" }) 
        .notNull(),
    isRead: boolean("is_read").default(false), 
    ...timestamps,
});

export const messagesRelations = relations(messages, ({ one }) => ({
    author: one(users, {
        fields: [messages.userId],
        references: [users.id],
    }),
    conversation: one(conversations, {
        fields: [messages.conversationId],
        references: [conversations.id],
    }),
}));