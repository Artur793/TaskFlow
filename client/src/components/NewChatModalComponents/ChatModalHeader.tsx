import React from "react";
import { X, MessageSquarePlus, Users } from "lucide-react";

interface ChatModalHeaderProps {
    onClose: () => void;
    mode: "DIRECT" | "GROUP";
    setMode: (mode: "DIRECT" | "GROUP") => void;
    colors: {
        sidebarBg: string;
        sidebarBorder: string;
        sidebarText: string;
        info: string;
    };
}

export const ChatModalHeader: React.FC<ChatModalHeaderProps> = ({
    onClose,
    mode,
    setMode,
    colors,
}) => {
    return (
        <div
            className="border-b"
            style={{ backgroundColor: colors.sidebarBg, borderColor: colors.sidebarBorder }}
        >
            {/* Header Title */}
            <div className="flex justify-between items-center px-6 py-4">
                <h3 className="text-lg font-semibold" style={{ color: colors.sidebarText }}>
                    Neuer Chat
                </h3>
                <button
                    onClick={onClose}
                    style={{ color: colors.sidebarText }}
                    className="opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex px-6 gap-6">
                <button
                    onClick={() => setMode("DIRECT")}
                    className="pb-3 text-sm font-medium border-b-2 transition-all flex items-center gap-2 cursor-pointer"
                    style={{
                        color: colors.sidebarText,
                        borderColor: mode === "DIRECT" ? colors.info : "transparent",
                        opacity: mode === "DIRECT" ? 1 : 0.6,
                    }}
                >
                    <MessageSquarePlus size={16} />
                    Direktnachricht
                </button>
                <button
                    onClick={() => setMode("GROUP")}
                    className="pb-3 text-sm font-medium border-b-2 transition-all flex items-center gap-2 cursor-pointer"
                    style={{
                        color: colors.sidebarText,
                        borderColor: mode === "GROUP" ? colors.info : "transparent",
                        opacity: mode === "GROUP" ? 1 : 0.6,
                    }}
                >
                    <Users size={16} />
                    Neue Gruppe
                </button>
            </div>
        </div>
    );
};