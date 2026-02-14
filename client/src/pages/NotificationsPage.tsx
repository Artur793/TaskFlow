// src/pages/NotificationsPage.tsx
import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { useNotifications } from "../hooks/useNotifications";
import {
    getUserNotificationPreferences,
    updateUserNotificationPreferences,
    markAllNotificationsAsRead,
    deleteNotification,
    deleteAllNotifications,
    type UserNotificationPreferences,
} from "../api/notifications.api";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { useColor } from "../providers/useColor";

const PAGE_SIZE = 20;

export default function NotificationsPage() {
    const { notifications, isLoading, markEntityAsRead, refetch } = useNotifications();
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [prefs, setPrefs] = useState<UserNotificationPreferences | null>(null);
    const [isSavingPrefs, setIsSavingPrefs] = useState(false);
    const [isMarkAllLoading, setIsMarkAllLoading] = useState(false);
    const navigate = useNavigate();
    const colors = useColor();

    // Load preferences once
    useEffect(() => {
        const loadPrefs = async () => {
            try {
                const data = await getUserNotificationPreferences();
                setPrefs(data);
            } catch (err) {
                console.error("Failed to load notification preferences:", err);
            }
        };
        void loadPrefs();
    }, []);

    // Refetch notifications when entering the page
    useEffect(() => {
        void refetch();
    }, [refetch]);

    const sortedNotifications = useMemo(
        () =>
            [...notifications].sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            ),
        [notifications],
    );

    const visibleNotifications = sortedNotifications.slice(0, visibleCount);
    const hasMore = visibleCount < sortedNotifications.length;
    const hasUnread = sortedNotifications.some((n) => !n.isRead);

    const handleNotificationClick = async (n: (typeof notifications)[number]) => {
        await markEntityAsRead(n.id);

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
            console.warn("No navigation target for notification", n);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            setIsMarkAllLoading(true);
            await markAllNotificationsAsRead();
            // Optimistically update local state
            await refetch();
        } catch (err) {
            console.error("Failed to mark all notifications as read:", err);
        } finally {
            setIsMarkAllLoading(false);
        }
    };

    const handleDeleteNotification = async (id: number) => {
        try {
            await deleteNotification(id);
            await refetch();
        } catch (err) {
            console.error("Failed to delete notification:", err);
        }
    };

    const handleDeleteAllNotifications = async () => {
        try {
            if (hasUnread) {
                const confirmed = window.confirm(
                    "Du hast noch ungelesene Benachrichtigungen. Möchtest du wirklich alle löschen?"
                );
                if (!confirmed) return;
            }

            setIsMarkAllLoading(true);
            await deleteAllNotifications();
            await refetch();
        } catch (err) {
            console.error("Failed to delete all notifications:", err);
        } finally {
            setIsMarkAllLoading(false);
        }
    };

    const handlePrefChange = (field: keyof UserNotificationPreferences, value: boolean) => {
        if (!prefs) return;
        setPrefs({ ...prefs, [field]: value });
    };

    const handleRestoreDefaults = () => {
        if (!prefs) return;
        setPrefs({
            ...prefs,
            allNotificationsEnabled: true,
            notifyOnProjectAdd: true,
            notifyOnTaskAssign: true,
            notifyOnTaskComment: true,
            notifyOnTaskDue: true,
            emailNotificationsEnabled: true,
        });
    };

    const handleSavePreferences = async () => {
        if (!prefs) return;
        try {
            setIsSavingPrefs(true);
            const payload = {
                allNotificationsEnabled: prefs.allNotificationsEnabled,
                notifyOnProjectAdd: prefs.notifyOnProjectAdd,
                notifyOnTaskAssign: prefs.notifyOnTaskAssign,
                notifyOnTaskComment: prefs.notifyOnTaskComment,
                notifyOnTaskDue: prefs.notifyOnTaskDue,
                emailNotificationsEnabled: prefs.emailNotificationsEnabled,
            };
            const saved = await updateUserNotificationPreferences(payload);

            setPrefs(saved);
        } catch (err) {
            console.error("Failed to save notification preferences:", err);
        } finally {
            setIsSavingPrefs(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Benachrichtigungen</h1>
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        disabled={isMarkAllLoading || sortedNotifications.length === 0}
                        className="rounded-md px-3 py-2 text-sm font-medium border transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                        style={{
                            backgroundColor: colors.primary,
                            color: colors.buttonText,
                            borderColor: colors.border,
                        }}
                    >
                        {isMarkAllLoading ? "Wird aktualisiert..." : "Alle als gelesen markieren"}
                    </button>

                    <button
                        type="button"
                        onClick={handleDeleteAllNotifications}
                        disabled={sortedNotifications.length === 0}
                        className="rounded-md px-3 py-2 text-sm font-medium border transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                        style={{
                            backgroundColor: "#ffffff",
                            color: "#b91c1c", // red-700
                            borderColor: "#fecaca", // red-200
                        }}
                    >
                        Alle Benachrichtigungen löschen
                    </button>
                </div>
            </div>

            {/* Preferences */}
            <section className="mt-8">
                <h2 className="text-xl font-semibold mb-4">Benachrichtigungseinstellungen</h2>

                {prefs ? (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={prefs.notifyOnProjectAdd}
                                    onChange={(e) =>
                                        handlePrefChange(
                                            "notifyOnProjectAdd",
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>Projekt-Benachrichtigungen</span>
                            </label>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={prefs.notifyOnTaskAssign}
                                    onChange={(e) =>
                                        handlePrefChange(
                                            "notifyOnTaskAssign",
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>Aufgaben-Zuweisungen</span>
                            </label>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={prefs.notifyOnTaskComment}
                                    onChange={(e) =>
                                        handlePrefChange(
                                            "notifyOnTaskComment",
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>Kommentare zu Aufgaben</span>
                            </label>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={prefs.notifyOnTaskDue}
                                    onChange={(e) =>
                                        handlePrefChange(
                                            "notifyOnTaskDue",
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>Fällige Aufgaben</span>
                            </label>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={prefs.emailNotificationsEnabled}
                                    onChange={(e) =>
                                        handlePrefChange(
                                            "emailNotificationsEnabled",
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>E-Mail-Benachrichtigungen</span>
                            </label>
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={handleSavePreferences}
                                disabled={isSavingPrefs}
                                className="rounded-md px-3 py-2 text-sm font-medium border transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                style={{
                                    backgroundColor: colors.primary,
                                    color: colors.buttonText,
                                    borderColor: colors.border,
                                }}
                            >
                                {isSavingPrefs
                                    ? "Speichern..."
                                    : "Änderungen speichern"}
                            </button>

                            <button
                                type="button"
                                onClick={handleRestoreDefaults}
                                className="rounded-md px-3 py-2 text-sm font-medium border transition-colors"
                                style={{
                                    backgroundColor: colors.cardBg,
                                    color: colors.contentText,
                                    borderColor: colors.border,
                                }}
                            >
                                Standard wiederherstellen
                            </button>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm" style={{color: colors.disabledText}}>
                        Lädt Einstellungen...
                    </p>
                )}
            </section>

            {/* Notifications list */}
            <section>
                {isLoading && sortedNotifications.length === 0 ? (
                    <p className="text-sm" style={{color: colors.disabledText}}>
                        Lädt Benachrichtigungen...
                    </p>
                ) : visibleNotifications.length === 0 ? (
                    <p className="text-sm" style={{color: colors.disabledText}}>
                        Keine Benachrichtigungen vorhanden.
                    </p>
                ) : (
                    <div className="space-y-0">
                        {visibleNotifications.map((n) => (
                            <div
                                key={n.id}
                                className="w-full rounded-md border transition-all"
                                style={{
                                    backgroundColor: n.isRead ? colors.cardBg : colors.sidebarHoverBg,
                                    borderColor: colors.border,
                                    color: colors.contentText,
                                }}
                            >
                                <div className="flex items-start justify-between gap-2 px-2 py-1 text-sm">
                                    <button
                                        type="button"
                                        onClick={() => void handleNotificationClick(n)}
                                        className={`flex-1 text-left ${n.isRead ? "" : "font-medium"}`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                    <span
                        style={{ color: n.isRead ? colors.contentText : "#ffffff" }}
                    >
                        {n.title}
                    </span>

                                            <span
                                                className="text-xs"
                                                style={{ color: colors.disabledText }}
                                            >
                        {formatDistanceToNow(new Date(n.createdAt), {
                            addSuffix: true,
                            locale: de,
                        })}
                    </span>
                                        </div>
                                        {n.content && (
                                            <p
                                                className="text-xs line-clamp-2"
                                                style={{ color: colors.disabledText }}
                                            >
                                                {n.content}
                                            </p>
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => void handleDeleteNotification(n.id)}
                                        className="p-1 text-red-600 hover:text-red-700 transition-all duration-200 cursor-pointer hover:scale-105"
                                        title="Benachrichtigung löschen"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {hasMore && (
                            <div className="mt-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setVisibleCount((prev) => prev + PAGE_SIZE)
                                    }
                                    className="rounded-md px-3 py-2 text-sm font-medium border transition-colors"
                                    style={{
                                        backgroundColor: colors.primary,
                                        color: colors.buttonText,
                                        borderColor: colors.border,
                                    }}
                                >
                                    Mehr laden
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}
