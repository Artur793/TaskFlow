import React from "react";
import { MessageSquarePlus, Loader2 } from "lucide-react";
import { type Conversation } from "../api/conversations.api";

interface ConversationListProps {
    conversations: Conversation[];
    activeConvId: number | null;
    isLoading: boolean;
    onSelect: (id: number) => void;
    onAddClick: () => void;
    colors: {
        sidebarBorder: string;
        sidebarBg: string;
        sidebarText: string;
        sidebarActiveBg: string;
    };
}

export const ConversationList: React.FC<ConversationListProps> = ({
    conversations,
    activeConvId,
    isLoading,
    onSelect,
    onAddClick,
    colors,
}) => {
    return (
        <div
            className="w-1/3 min-w-62.5 border-r flex flex-col transition-colors duration-300"
            style={{
                borderColor: colors.sidebarBorder,
                backgroundColor: colors.sidebarBg,
            }}
        >
            {/* Header */}
            <div
                className="p-4 border-b flex justify-between items-center"
                style={{ borderColor: colors.sidebarBorder }}
            >
                <h2 className="font-semibold" style={{ color: colors.sidebarText }}>
                    Nachrichten
                </h2>
                <button
                    onClick={onAddClick}
                    className="opacity-70 hover:opacity-100 transition cursor-pointer"
                    title="Neuen Chat starten"
                    style={{ color: colors.sidebarText }}
                >
                    <MessageSquarePlus size={20} />
                </button>
            </div>

            {/* Liste */}
            <div className="flex-1 overflow-y-auto">
                {isLoading ? (
                    <div className="flex justify-center p-4">
                        <Loader2 className="animate-spin opacity-50" style={{ color: colors.sidebarText }} />
                    </div>
                ) : (
                    conversations.map((conv) => (
                        <div
                            key={conv.id}
                            onClick={() => onSelect(conv.id)}
                            className="p-4 border-b cursor-pointer transition-colors relative"
                            style={{
                                borderColor: colors.sidebarBorder,
                                backgroundColor:
                                    activeConvId === conv.id ? colors.sidebarActiveBg : "transparent",
                                color: colors.sidebarText,
                            }}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <h3 className="font-medium text-sm truncate pr-2">
                                    {conv.displayName || "Unbenannt"}
                                </h3>
                                {conv.lastMessage && (
                                    <span className="text-[10px] opacity-60 whitespace-nowrap">
                                        {new Date(conv.lastMessage.createdAt).toLocaleDateString()}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs truncate opacity-70">
                                {conv.lastMessage ? conv.lastMessage.content : <i>Keine Nachrichten</i>}
                            </p>
                        </div>
                    ))
                )}
                {!isLoading && conversations.length === 0 && (
                    <p className="p-4 text-xs text-center opacity-50" style={{ color: colors.sidebarText }}>
                        Keine Chats vorhanden. Starte einen neuen!
                    </p>
                )}
            </div>
        </div>
    );
};