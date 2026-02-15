import type { Notification } from "../database/schema/notifications.schema";
import { type UserNotificationPreference } from "../database/schema/userNotificationPreferences.schema";
import { NotificationRepository } from "../database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../database/repository/userNotificationPreference.repository";
import { EmailService } from "./email.service";
import { UserRepository } from "../database/repository/user.repository";

export type NotificationType =
    | "project_add"
    | "project_remove"
    | "task_assign"
    | "task_unassign"
    | "task_comment"
    | "task_due_7days"
    | "task_due_2days";

type CreateNotificationInput = {
    userId: number;
    type: NotificationType;
    title: string;
    content: string;
    relatedEntityType?: string;
    relatedEntityId?: number;
};

export class NotificationService {
    constructor(
        private readonly notificationRepo: NotificationRepository,
        private readonly prefRepo: UserNotificationPreferenceRepository,
        private readonly emailService: EmailService,
        private readonly userRepo: UserRepository 
    ) {}

    async createNotification(input: CreateNotificationInput): Promise<Notification | null> {
        const prefs = await this.prefRepo.getOrCreate(input.userId);

        if (!prefs.allNotificationsEnabled) {
            return null;
        }

        const prefField = this.mapTypeToPreferenceField(input.type);
        if (!prefs[prefField]) {
            return null;
        }

        const notification = await this.notificationRepo.create({
            userId: input.userId,
            type: input.type,
            title: input.title,
            content: input.content,
            relatedEntityType: input.relatedEntityType,
            relatedEntityId: input.relatedEntityId ?? null,
        });

        // Send email if enabled
        if (prefs.emailNotificationsEnabled) {
            const user = await this.userRepo.getUserById(input.userId);
            
            if (user && user.email) {
                await this.emailService.sendNotificationEmail(
                    user.email,
                    `TaskFlow: ${input.title}`,
                    input.content,
                    user.firstName,
                    user.lastName
                );
            }
        }

        return notification;
    }

    async getNotifications(userId: number, days?: number): Promise<Notification[]> {
        await this.notificationRepo.deleteOlderThan(14);
        return this.notificationRepo.getByUserId(userId, days);
    }

    async getUnreadCount(userId: number): Promise<number> {
        return this.notificationRepo.getUnreadCount(userId);
    }

    async markAsRead(notificationId: number): Promise<Notification> {
        return this.notificationRepo.markAsRead(notificationId);
    }

    async markAllAsRead(userId: number): Promise<void> {
        return this.notificationRepo.markAllAsRead(userId);
    }

    async markEntityNotificationsAsRead(options: {
        notificationId: number;
        userId: number;
    }): Promise<Notification[]> {
        const { notificationId, userId } = options;

        // Load notifications for this user and find the clicked one
        const notificationsForUser = await this.notificationRepo.getByUserId(userId);
        const target = notificationsForUser.find(
            (n: Notification) => n.id === notificationId,
        );

        if (!target) {
            throw new Error("Notification not found");
        }

        if (!target.relatedEntityType || target.relatedEntityId == null) {
            // Fallback: just mark the single notification
            const updated = await this.notificationRepo.markAsRead(notificationId);
            return [updated];
        }

        // Mark all notifications for this entity as read
        await this.notificationRepo.markAllForEntityAsRead({
            userId,
            relatedEntityType: target.relatedEntityType,
            relatedEntityId: target.relatedEntityId,
        });

        // Return the updated list for this entity so the frontend can update state
        const updatedNotifications = await this.notificationRepo.getByUserId(userId);
        return updatedNotifications.filter(
            (n: Notification) =>
                n.relatedEntityType === target.relatedEntityType &&
                n.relatedEntityId === target.relatedEntityId,
        );
    }

    async deleteNotification(notificationId: number, userId: number): Promise<void> {
        await this.notificationRepo.deleteByIdForUser(notificationId, userId);
    }

    async deleteAllNotifications(userId: number): Promise<void> {
        await this.notificationRepo.deleteAllForUser(userId);
    }

    private mapTypeToPreferenceField(type: NotificationType): keyof UserNotificationPreference {
        switch (type) {
            case "project_add":
            case "project_remove":
                return "notifyOnProjectAdd";
            case "task_assign":
            case "task_unassign":
                return "notifyOnTaskAssign";
            case "task_comment":
                return "notifyOnTaskComment";
            case "task_due_7days":
            case "task_due_2days":
                return "notifyOnTaskDue";
        }
    }
}
