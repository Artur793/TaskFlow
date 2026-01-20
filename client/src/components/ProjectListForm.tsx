// client/src/components/ProjectListForm.tsx
import React, { useState, useEffect } from "react";
import { useColor } from "../providers/useColor";

// Typendefinition für die Daten, die wir sammeln
export interface ProjectFormData {
    title: string;
    description: string;
    startDate: string;
    dueDate: string;
}

interface ProjectListFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: ProjectFormData) => Promise<void>;
}

export default function ProjectListForm({ isOpen, onClose, onSubmit }: ProjectListFormProps) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startDate, setStartDate] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const colors = useColor();

    // Reset Formular wenn Modal geöffnet wird
    useEffect(() => {
        if (isOpen) {
            setTitle("");
            setDescription("");
            setStartDate("");
            setDueDate("");
            setErrorMessage(null);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (new Date(dueDate) < new Date(startDate)) {
            setErrorMessage("Das Fälligkeitsdatum darf nicht vor dem Startdatum liegen.");
            return;
        }

        setIsSubmitting(true);
        try {
            await onSubmit({
                title,
                description,
                startDate,
                dueDate,
            });
            onClose();
        } catch (error) {
            console.error("Fehler beim Erstellen:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        // Der Hintergrund-Overlay (Backdrop)
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            {/* Das Modal-Fenster */}
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-900">Neues Projekt erstellen</h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Fehlermeldung */}
                    {errorMessage && (
                        <div className="text-red-600 text-sm font-medium mb-4">{errorMessage}</div>
                    )}

                    {/* Titel */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Projekttitel
                        </label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="z.B. Website Relaunch"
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
                            placeholder="Kurze Beschreibung des Projekts..."
                        />
                    </div>

                    {/* Datumsfelder nebeneinander */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Startdatum
                            </label>
                            <input
                                type="date"
                                required
                                value={startDate}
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
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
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
                            {isSubmitting ? "Erstelle..." : "Projekt erstellen"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
