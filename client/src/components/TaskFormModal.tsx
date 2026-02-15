// src/components/TaskFormModal.tsx
import React, { useState, useEffect } from "react";
import { useColor } from "../providers/useColor";
import type { User } from "../providers/AuthProvider";

export interface TaskFormData {
    title: string;
    description: string;
    status: "todo" | "in_progress" | "done" | "unsuccessful";
    priority: "low" | "medium" | "high";
    startDate: string;
    dueDate: string;
    assigneeId: number | null;
}

interface TaskFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: TaskFormData) => Promise<void>;
    projectStartDate: string;
    projectDueDate: string;
    users: User[];
    initialAssigneeId?: number;
}

export default function TaskFormModal({
    isOpen,
    onClose,
    onSubmit,
    projectStartDate,
    projectDueDate,
    users,
    initialAssigneeId,
}: TaskFormModalProps) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState<"todo" | "in_progress" | "done" | "unsuccessful">("todo");
    const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
    const [startDate, setStartDate] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [assigneeId, setAssigneeId] = useState<number | null>(initialAssigneeId ?? null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const colors = useColor();

    useEffect(() => {
        if (isOpen) {
            setTitle("");
            setDescription("");
            setStatus("todo");
            setPriority("medium");
            setStartDate("");
            setDueDate("");
            setErrorMessage(null);
            setAssigneeId(initialAssigneeId ?? null);
        }
    }, [isOpen, initialAssigneeId]);

    if (!isOpen) return null;

    // Hilfsvariablen für Datums-Grenzen (nur YYYY-MM-DD)
    const minProjectDate = projectStartDate ? projectStartDate.split("T")[0] : "";
    const maxProjectDate = projectDueDate ? projectDueDate.split("T")[0] : "";

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validierung zur Sicherheit (falls Browser min/max ignoriert)
        if (new Date(dueDate) < new Date(startDate)) {
            setErrorMessage("Das Enddatum darf nicht vor dem Startdatum liegen.");
            return;
        }

        if (
            new Date(startDate) < new Date(projectStartDate) ||
            new Date(dueDate) > new Date(projectDueDate)
        ) {
            setErrorMessage(
                `Die Aufgabe muss zwischen dem Projektzeitraum (${new Date(projectStartDate).toLocaleDateString()} - ${new Date(projectDueDate).toLocaleDateString()}) liegen.`,
            );
            return;
        }

        setIsSubmitting(true);
        try {
            await onSubmit({
                title,
                description,
                status,
                priority,
                startDate,
                dueDate,
                assigneeId: assigneeId ?? null,
            });
            onClose();
        } catch (error) {
            console.error("Fehler im Modal:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-900">Neue Aufgabe erstellen</h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Fehlermeldung */}
                    {errorMessage && (
                        <div className="text-red-600 text-sm font-medium mb-4">{errorMessage}</div>
                    )}

                    {/* Titel */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Titel
                        </label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Was ist zu tun?"
                        />
                    </div>

                    {/* Beschreibung */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Beschreibung
                        </label>
                        <textarea
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    {/* Status & Priorität */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) =>
                                    setStatus(
                                        e.target.value as
                                            | "todo"
                                            | "in_progress"
                                            | "done"
                                            | "unsuccessful",
                                    )
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                            >
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Bearbeitung</option>
                                <option value="done">Erledigt</option>
                                <option value="unsuccessful">Unvollständig</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Priorität
                            </label>
                            <select
                                value={priority}
                                onChange={(e) =>
                                    setPriority(e.target.value as "low" | "medium" | "high")
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                            >
                                <option value="low">Niedrig</option>
                                <option value="medium">Mittel</option>
                                <option value="high">Hoch</option>
                            </select>
                        </div>
                    </div>

                    {/* Verantwortliche Person */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Verantwortliche Person
                        </label>
                        <select
                            value={assigneeId ?? ""}
                            onChange={(e) =>
                                setAssigneeId(e.target.value ? Number(e.target.value) : null)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                            <option value="">Keine Zuordnung</option>
                            {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.firstName} {u.lastName}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Daten */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Startdatum
                            </label>
                            <input
                                type="date"
                                required
                                value={startDate}
                                min={minProjectDate}
                                max={maxProjectDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Fälligkeitsdatum
                            </label>
                            <input
                                type="date"
                                required
                                value={dueDate}
                                min={startDate || minProjectDate}
                                max={maxProjectDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>
                    
                    {/* Hinweis zum Zeitraum */}
                    <div className="text-xs text-gray-500 text-right px-1">
                        Projektzeitraum: {new Date(projectStartDate).toLocaleDateString()} - {new Date(projectDueDate).toLocaleDateString()}
                    </div>

                    {/* Buttons */}
                    <div className="flex justify-end gap-3 mt-6 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer px-4 py-2 text-sm font-medium rounded-lg"
                            style={{
                                color: colors.contentText,
                                backgroundColor: "#ffffff",
                                border: `1px solid ${colors.border}`,
                            }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.hover)
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.backgroundColor = "#ffffff")
                            }
                        >
                            Abbrechen
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="cursor-pointer px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-50"
                            style={{ backgroundColor: colors.primary }}
                            onMouseEnter={(e) =>
                                !e.currentTarget.disabled && (e.currentTarget.style.opacity = "0.9")
                            }
                            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                        >
                            {isSubmitting ? "Speichern..." : "Aufgabe erstellen"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}