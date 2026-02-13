import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
    getNotifications,
    getUnreadCount,
    markNotificationAsRead,
    markEntityNotificationsAsRead,
    type Notification,
} from "../api/notifications.api";
import { NotificationContext } from "./NotificationContext.tsx";

type NotificationContextValue = {
    notifications: Notification[];
    unreadCount: number;
    isLoading: boolean;
    refetch: () => Promise<void>;
    markAsRead: (id: number) => Promise<void>;
    markEntityAsRead: (id: number) => Promise<void>;
};

export function NotificationProvider({ children }: { children: ReactNode }) {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true);
            const [notifList, unread] = await Promise.all([getNotifications(14), getUnreadCount()]);
            setNotifications(notifList);
            setUnreadCount(unread.unreadCount);
        } catch (err) {
            console.error("Failed to fetch notifications:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    useEffect(() => {
        const id = setInterval(() => {
            void fetchData();
        }, 10000);
        return () => clearInterval(id);
    }, [fetchData]);

    const markAsRead = async (id: number) => {
        try {
            const updated = await markNotificationAsRead(id);
            setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
            setUnreadCount((prev) => (prev > 0 ? prev - 1 : 0));
        } catch (err) {
            console.error("Failed to mark notification as read:", err);
        }
    };

    const markEntityAsRead = async (id: number) => {
        try {
            const { updated } = await markEntityNotificationsAsRead(id);

            const updatedIds = new Set<number>(updated.map((n: Notification) => n.id));

            setNotifications((prev) =>
                prev.map((n: Notification) =>
                    updatedIds.has(n.id) ? { ...n, isRead: true } : n,
                ),
            );

            // Refresh unread count in the background
            void (async () => {
                try {
                    const res = await getUnreadCount();
                    setUnreadCount(res.unreadCount);
                } catch (err) {
                    console.error("Failed to refresh unread count:", err);
                }
            })();
        } catch (err) {
            console.error("Failed to mark entity notifications as read:", err);
        }
    };


    const value: NotificationContextValue = {
        notifications,
        unreadCount,
        isLoading,
        refetch: fetchData,
        markAsRead,
        markEntityAsRead,
    };

    return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
