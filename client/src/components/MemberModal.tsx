import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { User } from "../api/team.api";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    user: User;
}

export function Modal({ open, onClose, user }: ModalProps) {
    useEffect(() => {
        if (!open) return;

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };

        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [open, onClose]);

    if (!open) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />

            {/* Modal */}
            <div
                role="dialog"
                aria-modal="true"
                className="
          relative z-10 w-full max-w-md
          rounded-md bg-white
          border border-gray-300
          shadow-lg
        "
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 py-4">
                    <div className="relative">
                        {user.imageUrl ? (
                            <img
                                src={user.imageUrl}
                                alt={`${user.firstName} ${user.lastName}`}
                                className="h-20 w-20 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-semibold bg-blue-200 text-blue-600">
                                {user.firstName?.[0] ?? ""}
                            </div>
                        )}
                    </div>
                </div>

                {/* Text content */}
                <div className="px-6 py-3 pt-0 space-y-3 text-sm text-gray-700">
                    <h1 className="text-xl font-bold text-gray-600">
                        {user.firstName} {user.lastName}
                    </h1>

                    <div className="grid gap-3 grid-cols-1">
                        <h2 className="text-lg font-medium text-gray-600">Email:</h2>
                        <div className="text-gray-700 text-base">
                            &nbsp;&nbsp;&nbsp;{user.email}
                        </div>
                        <h2 className="text-lg font-medium text-gray-600">Phone Number:</h2>
                        <div className="text-gray-700 text-base">
                            &nbsp;&nbsp;&nbsp;{user.phoneNumber ? user.phoneNumber : "--"}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end px-6 py-4">
                    <button
                        onClick={onClose}
                        className="
              rounded-md border border-gray-300
              px-4 py-2 text-sm font-medium text-gray-700
              hover:bg-gray-100
              cursor-pointer
            "
                    >
                        Schließen
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
