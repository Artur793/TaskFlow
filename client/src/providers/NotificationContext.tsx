import React from "react";
import type { Notification } from "../api/notifications.api";

export type NotificationContextValue = {
    notifications: Notification[];
    unreadCount: number;
    isLoading: boolean;
    refetch: () => Promise<void>;
    markAsRead: (id: number) => Promise<void>;
    markEntityAsRead: (id: number) => Promise<void>;
};

export const NotificationContext = React.createContext<NotificationContextValue | null>(null);
