// src/components/NotificationBell.tsx
import { useState, useEffect, useRef } from "react";
import { useNotifications } from "../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { Bell } from "lucide-react";
import { useColor } from "../providers/useColor";

interface NotificationBellProps {
    hoverBg?: string;
    transparent?: string;
    textColor?: string;
}

export function NotificationBell({ hoverBg, transparent, textColor }: NotificationBellProps) {
    const { notifications, unreadCount, markAsRead } = useNotifications();
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const colors = useColor();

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

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                className="group relative inline-flex items-center p-2 rounded-md transition-all duration-300"
                onClick={() => setOpen((o) => !o)}
                style={{ transition: "background-color 300ms ease-in-out" }}
                onMouseEnter={(e) =>
                    hoverBg && (e.currentTarget.style.backgroundColor = hoverBg)
                }
                onMouseLeave={(e) =>
                    transparent && (e.currentTarget.style.backgroundColor = transparent)
                }
            >
                <Bell 
                    className="h-5 w-5 transition-all duration-300 group-hover:scale-125 group-hover:brightness-125" 
                    style={{ color: textColor || "#f3f4f6" }} 
                />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div 
                    className="fixed left-44 bottom-28 w-96 rounded-lg shadow-2xl z-[9999] overflow-hidden"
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
                        <div 
                            className="p-4 text-sm"
                            style={{ color: colors.disabledText }}
                        >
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
                                        color: n.isRead ? colors.disabledText : colors.contentText,
                                        borderColor: colors.border,
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = colors.hover;
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = colors.transparent;
                                    }}
                                    onClick={() => void markAsRead(n.id)}
                                >
                                    <div className="font-medium">{n.title}</div>
                                    <div 
                                        className="text-xs mt-1"
                                        style={{ color: colors.disabledText }}
                                    >
                                        {formatDistanceToNow(new Date(n.createdAt), {
                                            addSuffix: true,
                                            locale: de,
                                        })}
                                    </div>
                                    <div 
                                        className="text-xs line-clamp-2 mt-1"
                                        style={{ color: colors.disabledText }}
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
                        <a 
                            href="/notifications" 
                            className="text-xs font-medium hover:underline"
                            style={{ color: colors.primary }}
                        >
                            Alle anzeigen
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}
