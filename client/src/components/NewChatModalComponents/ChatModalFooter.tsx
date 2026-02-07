import React from "react";
import { Loader2, ArrowRight } from "lucide-react";

interface ChatModalFooterProps {
    mode: "DIRECT" | "GROUP";
    selectedCount: number;
    canCreate: boolean;
    isCreating: boolean;
    onCreate: () => void;
    colors: {
        background: string;
        border: string;
        text: string;
        info: string;
        disabled: string;
        disabledText: string;
    };
}

export const ChatModalFooter: React.FC<ChatModalFooterProps> = ({
    mode,
    selectedCount,
    canCreate,
    isCreating,
    onCreate,
    colors,
}) => {
    
    // Footer nur für Gruppenchats anzeigen, da Direktnachrichten sofort erstellt werden
    if (mode === "DIRECT") return null;

    return (
        <div
            className="p-4 border-t flex justify-between items-center"
            style={{
                backgroundColor: colors.background,
                borderColor: colors.border,
            }}
        >
            {/* Links: Anzahl Teilnehmer */}
            <div className="text-sm font-medium" style={{ color: colors.text }}>
                {selectedCount}{" "}
                <span className="opacity-60 font-normal">
                    {selectedCount === 1 ? "Teilnehmer" : "Teilnehmer"} ausgewählt
                </span>
            </div>

            {/* Rechts: Erstellen Button */}
            <button
                onClick={onCreate}
                disabled={!canCreate || isCreating}
                className="px-6 py-2 rounded-lg font-medium transition-all shadow-sm flex items-center gap-2"
                style={{
                    backgroundColor: !canCreate ? colors.disabled : colors.info,
                    color: !canCreate ? colors.disabledText : "#fff",
                    opacity: !canCreate ? 0.5 : 1,
                    cursor: !canCreate ? "" : "pointer",
                }}
            >
                {isCreating ? (
                    <Loader2 className="animate-spin" size={18} />
                ) : (
                    <>
                        Erstellen <ArrowRight size={18} />
                    </>
                )}
            </button>
        </div>
    );
};