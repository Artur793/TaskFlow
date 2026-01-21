// src/components/NotificationBell.tsx
import { useState } from "react";
import { useNotifications } from "../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { Bell } from "lucide-react";

export function NotificationBell() {
    const { notifications, unreadCount, markAsRead } = useNotifications();
    const [open, setOpen] = useState(false);

    const recent = notifications.slice(0, 5);

    return (
        <div className="relative">
            <button
                type="button"
                className="relative inline-flex items-center"
                onClick={() => setOpen((o) => !o)}
            >
                <Bell className="h-5 w-5 text-gray-100" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 rounded-md border bg-white shadow-lg z-50">
                    <div className="p-2 border-b font-medium">Benachrichtigungen</div>
                    {recent.length === 0 ? (
                        <div className="p-3 text-sm text-gray-500">
                            Keine neuen Benachrichtigungen.
                        </div>
                    ) : (
                        <ul className="max-h-80 overflow-y-auto">
                            {recent.map((n) => (
                                <li
                                    key={n.id}
                                    className={`cursor-pointer px-3 py-2 text-sm hover:bg-gray-50 ${
                                        n.isRead ? "text-gray-500" : "font-medium"
                                    }`}
                                    onClick={() => void markAsRead(n.id)}
                                >
                                    <div>{n.title}</div>
                                    <div className="text-xs text-gray-500">
                                        {formatDistanceToNow(new Date(n.createdAt), {
                                            addSuffix: true,
                                            locale: de,
                                        })}
                                    </div>
                                    <div className="text-xs text-gray-600 line-clamp-2">
                                        {n.content}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="border-t p-2 text-right">
                        <a
                            href="/notifications"
                            className="text-xs text-blue-600 hover:underline"
                        >
                            Alle anzeigen
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}
