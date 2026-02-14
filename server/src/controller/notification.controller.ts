import { Request, Response } from "express";
import { NotificationService } from "../services/notification.service";
import { UserNotificationPreferenceRepository } from "../database/repository/userNotificationPreference.repository";

export class NotificationController {
    constructor(
        private readonly notificationService: NotificationService,
        private readonly prefRepo: UserNotificationPreferenceRepository,
    ) {}

    // GET /notifications?days=14
    getNotifications = async (req: Request, res: Response) => {
        const userId = req.user!.id; // from auth middleware

        const daysParam = req.query.days;
        const days = typeof daysParam === "string" ? Number.parseInt(daysParam, 10) : undefined;

        const notifications = await this.notificationService.getNotifications(
            userId,
            Number.isNaN(days) ? undefined : days,
        );

        res.json(notifications);
    };

    // GET /notifications/unread-count
    getUnreadCount = async (req: Request, res: Response) => {
        const userId = req.user!.id;

        const unreadCount = await this.notificationService.getUnreadCount(userId);
        res.json({ unreadCount });
    };

    // PATCH /notifications/:id/read
    markAsRead = async (req: Request, res: Response) => {
        const notificationId = Number.parseInt(req.params.id, 10);

        const notification = await this.notificationService.markAsRead(notificationId);
        res.json(notification);
    };

    // PATCH /notifications/:id/read-entity
    markEntityNotificationsAsRead = async (req: Request, res: Response) => {
        const userId = req.user!.id;
        const notificationId = Number.parseInt(req.params.id, 10);

        const updatedList = await this.notificationService.markEntityNotificationsAsRead({
            notificationId,
            userId,
        });

        res.json({ updated: updatedList });
    };

    // PATCH /notifications/read-all
    markAllAsRead = async (req: Request, res: Response) => {
        const userId = req.user!.id;

        await this.notificationService.markAllAsRead(userId);
        res.json({ success: true });
    };

    // DELETE /notifications/:id
    deleteNotification = async (req: Request, res: Response) => {
        const userId = req.user!.id;
        const notificationId = Number.parseInt(req.params.id, 10);

        await this.notificationService.deleteNotification(notificationId, userId);
        res.status(204).send();
    };

    // DELETE /notifications
    deleteAllNotifications = async (req: Request, res: Response) => {
        const userId = req.user!.id;

        await this.notificationService.deleteAllNotifications(userId);
        res.status(204).send();
    };

    // GET /user-notification-preferences
    getPreferences = async (req: Request, res: Response) => {
        const userId = req.user!.id;

        const prefs = await this.prefRepo.getOrCreate(userId);
        res.json(prefs);
    };

    // PATCH /user-notification-preferences
    updatePreferences = async (req: Request, res: Response) => {
        const userId = req.user!.id;

        const prefs = await this.prefRepo.update(userId, req.body);
        res.json(prefs);
    };

    // PATCH /user-notification-preferences/toggle-all
    toggleAllNotifications = async (req: Request, res: Response) => {
        const userId = req.user!.id;
        const { enabled } = req.body as { enabled: boolean };

        await this.prefRepo.toggleAllNotifications(userId, enabled);
        res.json({ success: true });
    };

    // PATCH /user-notification-preferences/toggle-email
    toggleEmailNotifications = async (req: Request, res: Response) => {
        const userId = req.user!.id;
        const { enabled } = req.body as { enabled: boolean };

        await this.prefRepo.toggleEmailNotifications(userId, enabled);
        res.json({ success: true });
    };
}
