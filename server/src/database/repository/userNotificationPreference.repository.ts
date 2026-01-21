import { eq } from "drizzle-orm";
import { Database } from "../db";
import {
    userNotificationPreferences,
    type UserNotificationPreference,
    type NewUserNotificationPreference,
} from "../schema/userNotificationPreferences.schema";

export class UserNotificationPreferenceRepository {
    constructor(private readonly db: Database) {}

    async getOrCreate(userId: number): Promise<UserNotificationPreference> {
        const rows = await this.db
            .select()
            .from(userNotificationPreferences)
            .where(eq(userNotificationPreferences.userId, userId));

        if (rows.length > 0) {
            return rows[0];
        }

        const [created] = await this.db
            .insert(userNotificationPreferences)
            .values({ userId } as NewUserNotificationPreference)
            .returning();

        return created;
    }

    async update(
        userId: number,
        data: Partial<UserNotificationPreference>,
    ): Promise<UserNotificationPreference> {
        const [updated] = await this.db
            .update(userNotificationPreferences)
            .set({
                ...data,
                updatedAt: new Date(),
            })
            .where(eq(userNotificationPreferences.userId, userId))
            .returning();

        return updated;
    }

    async toggleNotificationType(options: {
        userId: number;
        type: "projectAdd" | "taskAssign" | "taskComment" | "taskDue";
        enabled: boolean;
    }): Promise<void> {
        const { userId, type, enabled } = options;

        const fieldMap: Record<typeof options.type, keyof UserNotificationPreference> =
            {
                projectAdd: "notifyOnProjectAdd",
                taskAssign: "notifyOnTaskAssign",
                taskComment: "notifyOnTaskComment",
                taskDue: "notifyOnTaskDue",
            };

        const field = fieldMap[type];

        await this.db
            .update(userNotificationPreferences)
            .set({
                [field]: enabled,
                updatedAt: new Date(),
            } as Partial<UserNotificationPreference>)
            .where(eq(userNotificationPreferences.userId, userId));
    }

    async toggleAllNotifications(userId: number, enabled: boolean): Promise<void> {
        await this.db
            .update(userNotificationPreferences)
            .set({
                allNotificationsEnabled: enabled,
                notifyOnProjectAdd: enabled,
                notifyOnTaskAssign: enabled,
                notifyOnTaskComment: enabled,
                notifyOnTaskDue: enabled,
                updatedAt: new Date(),
            })
            .where(eq(userNotificationPreferences.userId, userId));
    }

    // For future email notification feature
    async toggleEmailNotifications(
        userId: number,
        enabled: boolean,
    ): Promise<void> {
        await this.db
            .update(userNotificationPreferences)
            .set({
                emailNotificationsEnabled: enabled,
                updatedAt: new Date(),
            })
            .where(eq(userNotificationPreferences.userId, userId));
    }
}
