import type { Notification } from "../database/schema/notifications.schema";
import { type UserNotificationPreference } from "../database/schema/userNotificationPreferences.schema";
import { NotificationRepository } from "../database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../database/repository/userNotificationPreference.repository";
import { EmailService } from "./email.service";
import { UserRepository } from "../database/repository/user.repository";

export type NotificationType =
    | "project_add"
    | "task_assign"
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

        // NOTE: We only create one notification per user + type + related entity.
        // This means e.g. only one task_comment notification per user per task,
        // to reduce noise even if many comments are written on the same task.
        if (input.relatedEntityId != null) {
            const exists = await this.notificationRepo.existsForEntityAndType({
                userId: input.userId,
                type: input.type,
                relatedEntityId: input.relatedEntityId,
            });

            if (exists) {
                return null;
            }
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

    private mapTypeToPreferenceField(type: NotificationType): keyof UserNotificationPreference {
        switch (type) {
            case "project_add":
                return "notifyOnProjectAdd";
            case "task_assign":
                return "notifyOnTaskAssign";
            case "task_comment":
                return "notifyOnTaskComment";
            case "task_due_7days":
            case "task_due_2days":
                return "notifyOnTaskDue";
        }
    }
}
