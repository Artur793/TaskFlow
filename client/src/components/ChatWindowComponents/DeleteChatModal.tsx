import React from "react";

interface DeleteChatModalProps {
    isOpen: boolean;
    chatName: string;
    onClose: () => void;
    onConfirm: () => void;
    colors: {
        pageBg: string;
        contentText: string;
        sidebarBorder: string;
    };
}

export const DeleteChatModal: React.FC<DeleteChatModalProps> = ({
    isOpen,
    chatName,
    onClose,
    onConfirm,
    colors,
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div
                className="w-full max-w-md rounded-xl shadow-2xl transform transition-all scale-100 opacity-100"
                style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
            >
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b" style={{ borderColor: colors.sidebarBorder }}>
                    <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold">Chat mit <span>{chatName}</span> löschen </h3>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6">
                    <p className="text-base leading-relaxed opacity-90">
                        Bist du sicher, dass du den Chat <span className="font-bold">{chatName}</span> löschen möchtest?
                    </p>
                    <p className="text-sm mt-2 text-red-400 opacity-90">
                        Diese Aktion kann nicht rückgängig gemacht werden. Alle Nachrichten werden unwiderruflich gelöscht.
                    </p>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-5 pt-0">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 rounded-lg border font-medium transition-colors hover:bg-black/5 cursor-pointer"
                        style={{ borderColor: colors.sidebarBorder, color: colors.contentText }}
                    >
                        Abbrechen
                    </button>
                    <button
                        onClick={onConfirm}
                        className="px-5 py-2.5 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors shadow-sm cursor-pointer"
                    >
                        Ja, löschen
                    </button>
                </div>
            </div>
        </div>
    );
};