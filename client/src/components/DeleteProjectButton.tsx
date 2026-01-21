// client/src/components/DeleteProjectButton.tsx
import { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { deleteProject } from "../api/projects.api";

interface DeleteProjectButtonProps {
    projectId: number;
    projectName: string;
    onDeleteSuccess?: (deletedId: number) => void;
    redirectAfterDelete?: boolean;
}

export default function DeleteProjectButton({
    projectId,
    projectName,
    onDeleteSuccess,
    redirectAfterDelete = false,
}: DeleteProjectButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    const navigate = useNavigate();

    // Klick auf den Mülleimer -> Modal öffnen
    const handleTrashClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setShowConfirmModal(true);
    };

    // Bestätigung im Modal -> Löschvorgang starten
    const handleConfirmDelete = async () => {
        setIsDeleting(true);

        try {
            await deleteProject(projectId);

            // Modal schließen
            setShowConfirmModal(false);

            // Callbacks ausführen
            if (onDeleteSuccess) {
                onDeleteSuccess(projectId);
            }

            if (redirectAfterDelete) {
                navigate("/projects");
            }
        } catch (error) {
            console.error(error);
            setShowConfirmModal(false);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
            {/* 1. Der Mülleimer-Button */}
            <button
                onClick={handleTrashClick}
                disabled={isDeleting}
                className="p-2 text-red-600 hover:text-red-700 rounded-full transition-all duration-200 cursor-pointer hover:bg-red-50 hover:scale-110 hover:shadow-md"
                title="Projekt löschen"
            >
                <Trash2 size={20} className={isDeleting ? "opacity-50" : ""} />
            </button>

            {/* 2. Das Bestätigungs-Modal */}
            {showConfirmModal &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm cursor-default"
                        onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setShowConfirmModal(false);
                        }}
                    >
                        <div
                            className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden transform transition-all p-6"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-bold text-gray-900 mb-2">
                                Projekt wirklich löschen?
                            </h3>

                            <p className="text-gray-600 mb-6">
                                Möchten Sie das Projekt{" "}
                                <span className="font-semibold text-gray-900">"{projectName}"</span>{" "}
                                endgültig entfernen? Alle zugehörigen Aufgaben gehen dabei verloren.
                            </p>

                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setShowConfirmModal(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 cursor-pointer"
                                    disabled={isDeleting}
                                >
                                    Abbrechen
                                </button>

                                <button
                                    onClick={handleConfirmDelete}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 flex items-center gap-2 cursor-pointer"
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? "Lösche..." : "Ja, löschen"}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
