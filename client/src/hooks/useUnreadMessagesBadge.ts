import { useCallback, useEffect, useState } from "react";
import { getUnreadMessagesCount } from "../api/messages.api";

export function useUnreadMessagesBadge() {
    const [unreadCount, setUnreadCount] = useState(0);

    const refetchUnread = useCallback(async () => {
        try {
            const res = await getUnreadMessagesCount();
            setUnreadCount(res.unreadCount);
        } catch (err) {
            console.error("Failed to fetch unread messages count:", err);
        }
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            void refetchUnread();
        }, 0);

        const intervalId = setInterval(() => {
            void refetchUnread();
        }, 5000);

        return () => {
            clearTimeout(timeoutId);
            clearInterval(intervalId);
        };
    }, [refetchUnread]);

    return { unreadCount, refetchUnread, setUnreadCount };
}
