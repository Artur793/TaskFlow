import { pgTable, integer, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

import { primaryId, timestamps } from "./common";
import { users } from "./users.schema";

export const userNotificationPreferences = pgTable(
    "user_notification_preferences",
    {
        id: primaryId(),

        userId: integer("user_id")
            .notNull()
            .unique()
            .references(() => users.id, { onDelete: "cascade" }),

        // Per-type toggles (in-app notifications)
        notifyOnProjectAdd: boolean("notify_on_project_add")
            .notNull()
            .default(true),
        notifyOnTaskAssign: boolean("notify_on_task_assign")
            .notNull()
            .default(true),
        notifyOnTaskComment: boolean("notify_on_task_comment")
            .notNull()
            .default(true),
        notifyOnTaskDue: boolean("notify_on_task_due")
            .notNull()
            .default(true), // covers both 7- and 2-day reminders

        // Global toggles
        allNotificationsEnabled: boolean("all_notifications_enabled")
            .notNull()
            .default(true),

        // Reserved for future email integration (not used yet)
        emailNotificationsEnabled: boolean("email_notifications_enabled")
            .notNull()
            .default(true),
        ...timestamps,
    }
);

export const userNotificationPreferencesRelations = relations(
    userNotificationPreferences,
    ({ one }) => ({
        user: one(users, {
            fields: [userNotificationPreferences.userId],
            references: [users.id],
        }),
    })
);

export type UserNotificationPreference = typeof userNotificationPreferences.$inferSelect;
export type NewUserNotificationPreference = typeof userNotificationPreferences.$inferInsert;
