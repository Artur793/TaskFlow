// client/src/components/NewChatModal.tsx
import React, { useState, useEffect } from "react";
import { X, Search, Loader2, MessageSquarePlus } from "lucide-react";
import { searchUsers, type User } from "../api/users.api";
import { startDirectChat } from "../api/conversations.api";

interface NewChatModalProps {
    isOpen: boolean;
    onClose: () => void;
    onChatCreated: (conversationId: number) => void;
    // Wir fügen colors hier hinzu, genau wie in ChatWindow
    colors: {
        pageBg: string;
        contentText: string;
        sidebarBg: string;
        sidebarText: string;
        sidebarBorder: string;
        inputBg?: string; // Optional, falls im Theme vorhanden
        sidebarActiveBg?: string; // Für Hover-Status nützlich
    };
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
    isOpen,
    onClose,
    onChatCreated,
    colors,
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [results, setResults] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [createdUserId, setCreatedUserId] = useState<number | null>(null);

    // Suche ausführen
    useEffect(() => {
        if (!isOpen) return;

        const doSearch = async () => {
            setIsLoading(true);
            try {
                const data = await searchUsers(searchTerm);
                setResults(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        doSearch();
    }, [searchTerm, isOpen]);

    // Reset Input bei Öffnung
    useEffect(() => {
        if (isOpen) {
            setSearchTerm("");
            setCreatedUserId(null);
        }
    }, [isOpen]);

    const handleUserSelect = async (userId: number) => {
        setIsCreating(true);
        setCreatedUserId(userId);
        try {
            const response = await startDirectChat({ targetUserId: userId });
            onChatCreated(response.id); 
            onClose();
        } catch (error) {
            console.error("Konnte Chat nicht starten", error);
            alert("Fehler beim Starten des Chats.");
        } finally {
            setIsCreating(false);
            setCreatedUserId(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={onClose}
        >
            {/* Modal Box */}
            <div 
                className="rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col max-h-[80vh]"
                style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div 
                    className="px-6 py-4 border-b flex justify-between items-center"
                    style={{ 
                        backgroundColor: colors.sidebarBg, 
                        borderColor: colors.sidebarBorder 
                    }}
                >
                    <h3 
                        className="text-lg font-semibold"
                        style={{ color: colors.sidebarText }}
                    >
                        Neuen Chat starten
                    </h3>
                    <button
                        onClick={onClose}
                        className="opacity-60 hover:opacity-100 cursor-pointer transition-opacity"
                        style={{ color: colors.sidebarText }}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Search Bar */}
                <div 
                    className="p-4 border-b"
                    style={{ borderColor: colors.sidebarBorder }}
                >
                    <div className="relative">
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
                            size={18}
                            style={{ color: colors.contentText }}
                        />
                        <input
                            type="text"
                            placeholder="Nach Name suchen..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                            style={{ 
                                backgroundColor: colors.inputBg || colors.pageBg, // Fallback auf pageBg wenn undefined
                                color: colors.contentText,
                                borderColor: colors.sidebarBorder 
                            }}
                        />
                    </div>
                </div>

                {/* User List */}
                <div className="flex-1 overflow-y-auto p-2 min-h-[300px]">
                    {isLoading && results.length === 0 ? (
                        <div className="flex justify-center items-center h-full opacity-60" style={{ color: colors.contentText }}>
                            <Loader2 className="animate-spin mr-2" size={20} /> Lade Benutzer...
                        </div>
                    ) : results.length === 0 ? (
                        <div className="flex justify-center items-center h-full opacity-60" style={{ color: colors.contentText }}>
                            Keine Benutzer gefunden
                        </div>
                    ) : (
                        results.map((user) => {
                            const isBeingCreated = createdUserId === user.id;

                            return (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between p-3 rounded-lg group cursor-pointer transition-colors"
                                    onClick={() => handleUserSelect(user.id)}
                                    // Wir nutzen hier inline styles für hover simulation über Klassen,
                                    // aber da :hover inline nicht geht, nutzen wir Klassen für Opacity/BG
                                    // und Themes für Farben.
                                    style={{ borderColor: colors.sidebarBorder }}
                                >
                                    <div className="flex items-center gap-3">
                                         <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold shrink-0">
                                            {user.firstName[0]}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-medium" style={{ color: colors.contentText }}>
                                                {user.firstName} {user.lastName}
                                            </span>
                                            <span className="text-sm opacity-60" style={{ color: colors.contentText }}>{user.email}</span>
                                        </div>
                                    </div>

                                    <button
                                        disabled={isCreating}
                                        className="w-9 h-9 flex items-center justify-center rounded-full transition disabled:opacity-50 hover:bg-opacity-10 hover:bg-black text-indigo-600"
                                        title="Chat starten"
                                    >
                                        {isBeingCreated ? (
                                            <Loader2 size={20} className="animate-spin" />
                                        ) : (
                                            <MessageSquarePlus size={20} />
                                        )}
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};