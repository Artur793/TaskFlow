import { pgTable, integer, varchar, text, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

import { primaryId, timestamps } from "./common";
import { users } from "./users.schema";

export const notifications = pgTable("notifications", {
    id: primaryId(),

    // Recipient of the notification
    userId: integer("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 50 }).notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    relatedEntityType: varchar("related_entity_type", { length: 50 }),
    relatedEntityId: integer("related_entity_id"),
    isRead: boolean("is_read").notNull().default(false),
    ...timestamps,
});

export const notificationRelations = relations(notifications, ({ one }) => ({
    user: one(users, {
        fields: [notifications.userId],
        references: [users.id],
    }),
}));

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
