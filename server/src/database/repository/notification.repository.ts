import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { Database } from "../db";
import {
    notifications,
    type Notification,
    type NewNotification,
} from "../schema/notifications.schema";

export class NotificationRepository {
    constructor(private readonly db: Database) {}

    async create(data: NewNotification): Promise<Notification> {
        const [row] = await this.db.insert(notifications).values(data).returning();
        return row;
    }

    async getByUserId(userId: number, days?: number): Promise<Notification[]> {
        if (days === undefined) {
            return this.db
                .select()
                .from(notifications)
                .where(eq(notifications.userId, userId))
                .orderBy(desc(notifications.createdAt));
        }

        const dateThreshold = new Date();
        dateThreshold.setDate(dateThreshold.getDate() - days);

        return this.db
            .select()
            .from(notifications)
            .where(
                and(eq(notifications.userId, userId), gt(notifications.createdAt, dateThreshold)),
            )
            .orderBy(desc(notifications.createdAt));
    }

    async markAsRead(notificationId: number): Promise<Notification> {
        const [row] = await this.db
            .update(notifications)
            .set({
                isRead: true,
                updatedAt: new Date(),
            })
            .where(eq(notifications.id, notificationId))
            .returning();

        return row;
    }

    async markAllAsRead(userId: number): Promise<void> {
        await this.db
            .update(notifications)
            .set({
                isRead: true,
                updatedAt: new Date(),
            })
            .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    }

    async markAllForEntityAsRead(options: {
        userId: number;
        relatedEntityType: string;
        relatedEntityId: number;
    }): Promise<void> {
        const { userId, relatedEntityType, relatedEntityId } = options;

        await this.db
            .update(notifications)
            .set({
                isRead: true,
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(notifications.userId, userId),
                    eq(notifications.relatedEntityType, relatedEntityType),
                    eq(notifications.relatedEntityId, relatedEntityId),
                    eq(notifications.isRead, false),
                ),
            );
    }

    async getUnreadCount(userId: number): Promise<number> {
        const [row] = await this.db
            .select({ count: sql<number>`count(*)` })
            .from(notifications)
            .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

        return Number(row?.count ?? 0);
    }

    async existsForEntityAndType(options: {
        userId: number;
        type: string;
        relatedEntityId: number;
    }): Promise<boolean> {
        const { userId, type, relatedEntityId } = options;

        const rows = await this.db
            .select({ id: notifications.id })
            .from(notifications)
            .where(
                and(
                    eq(notifications.userId, userId),
                    eq(notifications.type, type),
                    eq(notifications.relatedEntityId, relatedEntityId),
                ),
            )
            .limit(1);

        return rows.length > 0;
    }

    async deleteByIdForUser(notificationId: number, userId: number): Promise<void> {
        await this.db
            .delete(notifications)
            .where(
                and(
                    eq(notifications.id, notificationId),
                    eq(notifications.userId, userId),
                ),
            );
    }

    async deleteAllForUser(userId: number): Promise<void> {
        await this.db
            .delete(notifications)
            .where(eq(notifications.userId, userId));
    }

    async deleteOlderThan(days: number): Promise<void> {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);

        await this.db
            .delete(notifications)
            .where(lt(notifications.createdAt, cutoff));
    }
}
