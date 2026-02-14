import { apiFetch } from "./http";

export type Notification = {
    id: number;
    userId: number;
    type: "project_add" | "task_assign" | "task_comment" | string;
    title: string;
    content: string;
    relatedEntityType?: string | null;
    relatedEntityId?: number | null;
    isRead: boolean;
    createdAt: string;
    updatedAt: string;
};

export type UserNotificationPreferences = {
    id: number;
    userId: number;
    notifyOnProjectAdd: boolean;
    notifyOnTaskAssign: boolean;
    notifyOnTaskComment: boolean;
    notifyOnTaskDue: boolean;
    allNotificationsEnabled: boolean;
    emailNotificationsEnabled: boolean;
    createdAt: string;
    updatedAt: string;
};

export function getNotifications(days?: number) {
    const query = days ? `?days=${days}` : "";
    return apiFetch<Notification[]>(`/notifications${query}`);
}

export function getUnreadCount() {
    return apiFetch<{ unreadCount: number }>("/notifications/unread-count");
}

export function markNotificationAsRead(id: number) {
    return apiFetch<Notification>(`/notifications/${id}/read`, { method: "PATCH" });
}

export function markEntityNotificationsAsRead(id: number) {
    return apiFetch<{ updated: Notification[] }>(`/notifications/${id}/read-all-entity`, {
        method: "PATCH",
    });
}

export function markAllNotificationsAsRead() {
    return apiFetch<{ success: boolean }>("/notifications/read-all", {
        method: "PATCH",
    });
}

export function deleteNotification(id: number) {
    return apiFetch<void>(`/notifications/${id}`, { method: "DELETE" });
}

export function deleteAllNotifications() {
    return apiFetch<void>("/notifications", { method: "DELETE" });
}

export function getUserNotificationPreferences() {
    return apiFetch<UserNotificationPreferences>("/user-notification-preferences");
}

export function updateUserNotificationPreferences(data: Partial<UserNotificationPreferences>) {
    return apiFetch<UserNotificationPreferences>("/user-notification-preferences", {
        method: "PATCH",
        body: JSON.stringify(data),
    });
}

export function toggleAllNotifications(enabled: boolean) {
    return apiFetch<{ success: boolean }>("/user-notification-preferences/toggle-all", {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
    });
}

export function toggleEmailNotifications(enabled: boolean) {
    return apiFetch<{ success: boolean }>("/user-notification-preferences/toggle-email", {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
    });
}
