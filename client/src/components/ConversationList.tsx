import React, { useState } from "react";
import { MessageSquarePlus, Loader2, Search, Users } from "lucide-react";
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
    const [searchTerm, setSearchTerm] = useState("");

    const filteredConversations = conversations.filter((conv) => {
        const name = conv.displayName || "Unbenannt";
        return name.toLowerCase().includes(searchTerm.toLowerCase());
    });

    return (
        <div
            className="w-1/3 min-w-75 border-r flex flex-col transition-colors duration-300"
            style={{
                borderColor: "#e5e7eb",
                backgroundColor: "#ffffff",
            }}
        >
            {/* Header */}
            <div
                className="p-4 flex justify-between items-center"
            >
                <h2 className="font-semibold text-xl text-gray-800">
                    Nachrichten
                </h2>
                <button
                    onClick={onAddClick}
                    className="p-2 rounded-full hover:bg-gray-100 transition cursor-pointer text-gray-600"
                    title="Neuen Chat starten"
                >
                    <MessageSquarePlus size={20} />
                </button>
            </div>

            {/* Suchfeld */}
            <div className="px-3 pb-3">
                <div className="flex items-center bg-gray-100 rounded-lg px-3 py-1.5 border border-transparent focus-within:ring-1 focus-within:ring-[#2F4858]/70 transition-all">
                    <Search size={16} className="text-gray-500 mr-2" />
                    <input
                        type="text"
                        placeholder="Suchen oder neuen Chat beginnen"
                        className="bg-transparent border-none outline-none text-sm w-full text-gray-700 placeholder-gray-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Liste */}
            <div className="flex-1 overflow-y-auto px-2">
                {isLoading ? (
                    <div className="flex justify-center p-4">
                        <Loader2 className="animate-spin opacity-50 text-gray-500" />
                    </div>
                ) : (
                    filteredConversations.map((conv) => {
                        // Prüfen ob Gruppe
                        const isGroup = conv.type === "GROUP"; 
                        const displayName = conv.displayName || "Unbenannt";
                        
                        return (
                            <div
                                key={conv.id}
                                onClick={() => onSelect(conv.id)}
                                className="p-3 mb-1 cursor-pointer transition-colors relative rounded-lg flex items-center gap-3"
                                style={{
                                    backgroundColor:
                                        activeConvId === conv.id ? "#f0f2f5" : "transparent",
                                }}
                            >
                                {/* Avatar Sektion */}
                                <div className="shrink-0">
                                    {isGroup ? (
                                        <div className="w-10 h-10 rounded-full bg-blue-200 text-blue-600 flex items-center justify-center">
                                            <Users size={20} />
                                        </div>
                                    ) : conv.displayImage ? (
                                        <img 
                                            src={conv.displayImage} 
                                            alt={displayName}
                                            className="w-10 h-10 rounded-full object-cover border border-gray-200"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-600 font-semibold text-sm">
                                            {displayName.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                </div>

                                {/* Text Inhalt */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-0.5">
                                        <h3 className="font-medium text-sm truncate pr-2 text-gray-900">
                                            {displayName}
                                        </h3>
                                        {conv.lastMessage && (
                                            <span className="text-[11px] text-gray-500 whitespace-nowrap">
                                                {new Date(conv.lastMessage.createdAt).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs truncate text-gray-500">
                                        {conv.lastMessage ? (
                                            conv.lastMessage.content
                                        ) : (
                                            <span className="italic">Keine Nachrichten</span>
                                        )}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
                
                {/* Leere Zustände */}
                {!isLoading && conversations.length === 0 && (
                    <p className="p-4 text-xs text-center text-gray-400">
                        Keine Chats vorhanden. Starte einen neuen!
                    </p>
                )}
                {!isLoading && conversations.length > 0 && filteredConversations.length === 0 && (
                    <p className="p-4 text-xs text-center text-gray-400">
                        Keine Chats gefunden.
                    </p>
                )}
            </div>
        </div>
    );
};