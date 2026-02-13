// src/components/NotificationBell.tsx
import { useState, useEffect, useRef } from "react";
import { useNotifications } from "../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { Bell } from "lucide-react";
import { useColor } from "../providers/useColor";
import { useNavigate } from "react-router-dom";

interface NotificationBellProps {
    hoverBg?: string;
    transparent?: string;
    textColor?: string;
}

export function NotificationBell({ hoverBg, transparent, textColor }: NotificationBellProps) {
    const { notifications, unreadCount, markEntityAsRead } = useNotifications();
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const colors = useColor();
    const navigate = useNavigate();

    const recent = notifications.slice(0, 5);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        if (open) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [open]);

    const handleNotificationClick = async (n: (typeof notifications)[number]) => {
        // First mark related notifications as read
        await markEntityAsRead(n.id);

        // Then navigate based on type / related entity
        if (n.relatedEntityType === "project" && n.relatedEntityId != null) {
            navigate(`/project/${n.relatedEntityId}`);
        } else if (n.relatedEntityType === "task" && n.relatedEntityId != null) {
            navigate(`/task/${n.relatedEntityId}`);
        } else if (n.type === "project_add" && n.relatedEntityId != null) {
            navigate(`/project/${n.relatedEntityId}`);
        } else if (
            (n.type === "task_assign" || n.type === "task_comment") &&
            n.relatedEntityId != null
        ) {
            navigate(`/task/${n.relatedEntityId}`);
        } else {
            // No known target – keep user here; you can later hook in a toast
            console.warn("No navigation target for notification", n);
        }

        setOpen(false);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                className="group relative inline-flex items-center justify-center w-7 h-7 rounded-md transition-all duration-300 cursor-pointer"
                onClick={() => setOpen((o) => !o)}
                style={{ transition: "background-color 300ms ease-in-out" }}
                onMouseEnter={(e) => hoverBg && (e.currentTarget.style.backgroundColor = hoverBg)}
                onMouseLeave={(e) =>
                    transparent && (e.currentTarget.style.backgroundColor = transparent)
                }
            >
                <Bell
                    className="h-5 w-5 transition-all duration-300 group-hover:scale-110 group-hover:brightness-125"
                    style={{ color: textColor || "#f3f4f6" }}
                />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 flex h-4 min-w-4 -translate-y-1/3 translate-x-1/3 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div
                    className="absolute left-full ml-6 bottom-0 w-96 rounded-lg shadow-2xl z-50 overflow-hidden"
                    style={{
                        backgroundColor: colors.cardBg,
                        border: `1px solid ${colors.border}`,
                    }}
                >
                    <div
                        className="p-4 border-b font-semibold"
                        style={{
                            borderColor: colors.border,
                            background: `linear-gradient(135deg, ${colors.primary}${colors.gradientOpacityLight}, ${colors.primary}${colors.gradientOpacityLighter})`,
                            color: colors.contentText,
                        }}
                    >
                        Benachrichtigungen
                    </div>
                    {recent.length === 0 ? (
                        <div className="p-4 text-sm" style={{ color: colors.disabledText }}>
                            Keine neuen Benachrichtigungen.
                        </div>
                    ) : (
                        <ul className="max-h-96 overflow-y-auto">
                            {recent.map((n) => (
                                <li
                                    key={n.id}
                                    className={`cursor-pointer px-4 py-3 text-sm border-b transition-all duration-200 ${
                                        n.isRead ? "" : "font-medium"
                                    }`}
                                    style={{
                                        backgroundColor: n.isRead ? colors.cardBg : colors.sidebarHoverBg,
                                        color: n.isRead ? colors.contentText : "#ffffff",
                                        borderColor: colors.border,
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = n.isRead
                                            ? colors.cardHoverBg
                                            : colors.sidebarHoverBg;
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = n.isRead
                                            ? colors.cardBg
                                            : colors.sidebarHoverBg;
                                    }}
                                    onClick={() => void handleNotificationClick(n)}
                                >
                                    <div
                                        className="font-medium"
                                        style={{color: n.isRead ? colors.contentText : "#ffffff"}}
                                    >
                                        {n.title}
                                    </div>
                                    <div
                                        className="text-xs mt-1"
                                        style={{color: colors.disabledText}}
                                    >
                                        {formatDistanceToNow(new Date(n.createdAt), {
                                            addSuffix: true,
                                            locale: de,
                                        })}
                                    </div>
                                    <div
                                        className="text-xs line-clamp-2 mt-1"
                                        style={{color: colors.disabledText}}
                                    >
                                        {n.content}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div
                        className="border-t p-3 text-right"
                        style={{
                            borderColor: colors.border,
                            backgroundColor: colors.cardBg,
                        }}
                    >
                        <button
                            type="button"
                            className="text-xs font-medium hover:underline"
                            style={{color: colors.primary}}
                            onClick={() => {
                                setOpen(false);
                                navigate("/notifications");
                            }}
                        >
                            Alle anzeigen
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
