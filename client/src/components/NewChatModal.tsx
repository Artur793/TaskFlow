import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { searchUsers, type User } from "../api/users.api";
import { createDirectChat, createGroupChat } from "../api/conversations.api";
import { useAuth } from "../hooks/useAuth"; 

// Sub-Komponenten
import { ChatModalHeader } from "./NewChatModalComponents/ChatModalHeader";
import { UserList } from "./NewChatModalComponents/UserList";
import { ChatModalFooter } from "./NewChatModalComponents/ChatModalFooter";

interface NewChatModalProps {
    isOpen: boolean;
    onClose: () => void;
    onChatCreated: (conversationId: number) => void;
    colors: {
        pageBg: string; // Wird hier auch als Footer Background genutzt
        contentText: string;
        sidebarBg: string;
        sidebarText: string;
        sidebarBorder: string;
        sidebarActiveBg: string;
        inputBg: string;
        info: string;
        disabled: string; // Neu benötigt für Footer
        disabledText: string; // Neu benötigt für Footer
        hover: string;
    };
}

type Mode = "DIRECT" | "GROUP";

export const NewChatModal: React.FC<NewChatModalProps> = ({
    isOpen,
    onClose,
    onChatCreated,
    colors,
}) => {
    // 1. Auth Context 
    const { user: currentUser } = useAuth();

    // 2. UI State
    const [mode, setMode] = useState<Mode>("DIRECT");
    const [searchTerm, setSearchTerm] = useState("");
    
    // 3. Data State
    const [results, setResults] = useState<User[]>([]);
    
    // 4. Group State
    const [groupName, setGroupName] = useState("");
    const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

    // 5. Loading State
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [clickedUserId, setClickedUserId] = useState<number | null>(null);

    // -- Suche Logik --
    useEffect(() => {
        if (!isOpen) return;

        const doSearch = async () => {
            setIsLoading(true);
            try {
                const data = await searchUsers(searchTerm);
                const filteredData = data.filter(u => u.id !== currentUser?.id);
                setResults(filteredData);
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };
        doSearch();
    }, [searchTerm, isOpen, currentUser]);

    // -- Reset bei Öffnen --
    useEffect(() => {
        if (isOpen) {
            setSearchTerm("");
            setGroupName("");
            setSelectedUserIds([]);
            setMode("DIRECT");
        }
    }, [isOpen]);

    // -- Handler: User Klick --
    const handleUserClick = async (user: User) => {
        if (mode === "DIRECT") {
            setIsCreating(true);
            setClickedUserId(user.id);
            try {
                const response = await createDirectChat({ targetUserId: user.id });
                onChatCreated(response.id);
                onClose();
            } catch (error) {
                console.error(error);
            } finally {
                setIsCreating(false);
                setClickedUserId(null);
            }
        } else {
            // Gruppe: Mehrfachauswahl umschalten
            setSelectedUserIds((prev) => {
                if (prev.includes(user.id)) return prev.filter((id) => id !== user.id);
                return [...prev, user.id];
            });
        }
    };

    // -- Handler: Gruppe erstellen --
    const handleCreateGroup = async () => {
        if (!groupName.trim() || selectedUserIds.length === 0) return;

        setIsCreating(true);
        try {
            const response = await createGroupChat({
                name: groupName,
                participantIds: selectedUserIds,
            });
            onChatCreated(response.id);
            onClose();
        } catch (error) {
            console.error("Fehler beim Erstellen der Gruppe", error);
            alert("Konnte Gruppe nicht erstellen.");
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <div 
                className="rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col h-162.5 max-h-[85vh] transition-all"
                style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* 1. Header */}
                <ChatModalHeader 
                    onClose={onClose}
                    mode={mode}
                    setMode={setMode}
                    colors={colors}
                />

                {/* 2. Content Area */}
                <div className="flex-1 overflow-hidden flex flex-col relative">
                    
                    {/* Gruppe: Name Input (Nur Unterstrich Design) */}
                    {mode === "GROUP" && (
                        <div className="px-6 pt-6 pb-2">
                             <input
                                type="text"
                                placeholder="Name der Gruppe..."
                                className="w-full py-2 text-lg font-medium bg-transparent border-b focus:outline-none transition-colors placeholder-opacity-50"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                style={{ 
                                    borderColor: colors.sidebarBorder, 
                                    color: colors.contentText,
                                    borderBottomWidth: "2px"
                                }}
                                // Kleiner Trick für Focus-Farbe via inline styles:
                                onFocus={(e) => e.target.style.borderColor = colors.info}
                                onBlur={(e) => e.target.style.borderColor = colors.sidebarBorder}
                            />
                        </div>
                    )}

                    {/* Search Bar */}
                    <div className="px-4 py-3 border-b" style={{ borderColor: colors.sidebarBorder }}>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={18} style={{ color: colors.contentText }} />
                            <input
                                type="text"
                                placeholder="Personen suchen..."
                                className="w-full pl-10 pr-4 py-2 rounded-lg border focus:outline-none focus:ring-1"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ 
                                    backgroundColor: colors.inputBg,
                                    color: colors.contentText,
                                    borderColor: colors.sidebarBorder 
                                }}
                            />
                        </div>
                    </div>

                    {/* 3. User List */}
                    <UserList 
                        isLoading={isLoading}
                        results={results}
                        mode={mode}
                        selectedUserIds={selectedUserIds}
                        isCreating={isCreating}
                        clickedUserId={clickedUserId}
                        onUserClick={handleUserClick}
                        colors={colors}
                    />
                </div>

                {/* 4. Footer (Neu) */}
                <ChatModalFooter 
                    mode={mode}
                    selectedCount={selectedUserIds.length}
                    onCreate={handleCreateGroup}
                    canCreate={groupName.trim().length > 0 && selectedUserIds.length > 0}
                    isCreating={isCreating}
                    colors={{
                        background: colors.pageBg,
                        border: colors.sidebarBorder,
                        text: colors.contentText,
                        info: colors.info,
                        disabled: colors.disabled,
                        disabledText: colors.disabledText
                    }}
                />
            </div>
        </div>
    );
}