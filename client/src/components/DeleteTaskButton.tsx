// client/src/components/DeleteTaskButton.tsx
import { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import { deleteTask } from "../api/tasks.api";

interface DeleteTaskButtonProps {
    taskId: number;
    taskTitle: string;
    onDeleteSuccess: (deletedId: number) => void;
    size?: number;
}

export default function DeleteTaskButton({
    taskId,
    taskTitle,
    onDeleteSuccess,
    size = 20,
}: DeleteTaskButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    const handleTrashClick = (e: React.MouseEvent | React.PointerEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setShowConfirmModal(true);
    };

    const handleConfirmDelete = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsDeleting(true);

        try {
            await deleteTask(taskId);
            setShowConfirmModal(false);
            onDeleteSuccess(taskId);
        } catch (error) {
            console.error(error);
            alert("Fehler beim Löschen der Aufgabe.");
            setShowConfirmModal(false);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
            <button
                onClick={handleTrashClick}
                onPointerDown={(e) => e.stopPropagation()}
                disabled={isDeleting}
                className="text-red-600 hover:text-red-700 p-2 rounded-full transition-all duration-200 cursor-pointer hover:bg-red-50 hover:scale-110 hover:shadow-md"
                title="Aufgabe löschen"
            >
                <Trash2 size={size} className={isDeleting ? "opacity-50 animate-pulse" : ""} />
            </button>

            {/* Modal im Portal oder direkt rendern */}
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
                            className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden transform transition-all p-6"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-bold text-gray-900 mb-2">
                                Aufgabe löschen?
                            </h3>

                            <p className="text-gray-600 mb-6 text-sm">
                                Möchten Sie{" "}
                                <span className="font-semibold text-gray-900">"{taskTitle}"</span>{" "}
                                wirklich löschen?
                            </p>

                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowConfirmModal(false);
                                    }}
                                    className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
                                    disabled={isDeleting}
                                >
                                    Abbrechen
                                </button>

                                <button
                                    onClick={handleConfirmDelete}
                                    className="px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 flex items-center gap-2 cursor-pointer"
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? "..." : "Löschen"}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
