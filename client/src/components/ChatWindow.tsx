import React, { useRef, useEffect, useState, useCallback } from "react";
import { Send, MessageSquare, Loader2, MoreVertical, Trash2, Info } from "lucide-react";
import { type Message } from "../api/messages.api";
import { type Conversation, updateConversation } from "../api/conversations.api";
import { DeleteChatModal } from "./ChatWindowComponents/DeleteChatModal"; 
import { ChatInfoModal } from "./ChatWindowComponents/ChatInfoModal";

interface ChatWindowProps {
    conversation: Conversation | undefined;
    messages: Message[];
    currentUserId?: number;
    newMessage: string;
    setNewMessage: (msg: string) => void;
    onSendMessage: () => void;
    onDeleteChat: (conversationId: number) => void;
    onChatUpdated?: (updatedChat: Conversation) => void; 
    isLoading: boolean;
    isConnected: boolean;
    colors: {
        contentText: string;
        pageBg: string;
        sidebarBorder: string;
        inputBg?: string;
        info?: string;
        hover?: string; 
    };
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
    conversation,
    messages,
    currentUserId,
    newMessage,
    setNewMessage,
    onSendMessage,
    onDeleteChat,
    onChatUpdated,
    isLoading,
    isConnected,
    colors,
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoading]);

    const closeMenusAndModals = useCallback(() => {
        setIsMenuOpen(false);
        setIsDeleteModalOpen(false);
    }, []);

    // Menu und Modal schließen, wenn sich der Chat ändert
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        closeMenusAndModals();
    }, [conversation?.id, closeMenusAndModals]);

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    };

    const handleDeleteClick = () => {
        setIsMenuOpen(false);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        if (conversation) {
            onDeleteChat(conversation.id);
            setIsDeleteModalOpen(false);
        }
    };
    const handleInfoClick = () => {
        setIsMenuOpen(false);
        setIsInfoModalOpen(true);
    };

    const handleUpdateName = async (newName: string) => {
        if (!conversation) return;
        try {
            const updated = await updateConversation(conversation.id, { name: newName });
            if (onChatUpdated) {
                onChatUpdated(updated);
            }
        } catch (err) {
            console.error(err);
            alert("Fehler beim Aktualisieren des Namens.");
        }
    };

    if (!conversation) {
        return (
            <div
                className="flex-1 flex flex-col items-center justify-center opacity-50 gap-4"
                style={{ color: colors.contentText, backgroundColor: colors.pageBg }}
            >
                <div className="p-6 bg-gray-100 rounded-full dark:bg-gray-800">
                    <MessageSquare size={48} className="text-gray-400" />
                </div>
                <p className="text-lg">Wähle einen Chat aus der Liste</p>
            </div>
        );
    }

    const canSend = newMessage.trim().length > 0 && isConnected;

    return (
        <div className="flex-1 flex flex-col relative" style={{ backgroundColor: colors.pageBg }}>
            
            {/* Das neue Lösch-Modal einbinden */}
            <DeleteChatModal 
                isOpen={isDeleteModalOpen}
                chatName={conversation.displayName}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                colors={{
                    pageBg: colors.pageBg,
                    contentText: colors.contentText,
                    sidebarBorder: colors.sidebarBorder
                }}
            />

            {/* 2. Chat Info Modal */}
            <ChatInfoModal 
                isOpen={isInfoModalOpen}
                onClose={() => setIsInfoModalOpen(false)}
                conversation={conversation}
                onUpdateName={handleUpdateName}
                colors={{
                    pageBg: colors.pageBg,
                    contentText: colors.contentText,
                    sidebarBorder: colors.sidebarBorder,
                    info: colors.info || "#3B82F6",
                    hover: colors.hover || "rgba(0,0,0,0.05)"
                }}
            />

            {/* Backdrop für Dropdown-Menü */}
            {isMenuOpen && (
                <div 
                    className="fixed inset-0 z-10 cursor-default" 
                    onClick={() => setIsMenuOpen(false)}
                />
            )}

            {/* Header */}
            <div className="h-16 border-b flex items-center justify-between px-6 z-20" style={{ borderColor: colors.sidebarBorder }}>
                <span className="font-semibold text-lg" style={{ color: colors.contentText }}>
                    {conversation.displayName}
                </span>

                <div className="relative">
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="p-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer"
                        style={{ color: colors.contentText }}
                    >
                        <MoreVertical size={20} />
                    </button>

                    {/* Dropdown Menü */}
                    {isMenuOpen && (
                        <div
                            className="absolute right-0 top-full mt-2 w-48 rounded-lg shadow-lg border overflow-hidden py-1 z-50"
                            style={{
                                backgroundColor: colors.pageBg,
                                borderColor: colors.sidebarBorder
                            }}
                        >
                            <button
                                onClick={handleInfoClick}
                                className="w-full text-left px-4 py-3 flex items-center gap-3 rounded-xl hover:bg-black/5 transition-colors text-sm cursor-pointer"
                                style={{ color: colors.contentText }}
                            >
                                <Info size={16} />
                                Chatinfo
                            </button>
                            <button
                                onClick={handleDeleteClick}
                                className="w-full text-left px-4 py-3 flex items-center gap-3 rounded-xl hover:bg-red-100 hover:text-red-600 transition-colors text-sm text-red-500 cursor-pointer"
                            >
                                <Trash2 size={16} />
                                Chat löschen
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {isLoading ? (
                    <div className="flex justify-center items-center h-full">
                        <Loader2 className="animate-spin w-8 h-8 opacity-30" style={{ color: colors.contentText }} />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full opacity-40" style={{ color: colors.contentText }}>
                        <p className="text-sm">Schreibe die erste Nachricht!</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.userId === currentUserId;
                        return (
                            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                                <div
                                    className={`max-w-[70%] rounded-lg px-4 py-2 shadow-sm text-sm ${
                                        isMe
                                            ? "bg-blue-600 text-white rounded-br-none"
                                            : "bg-gray-200 text-gray-800 rounded-bl-none dark:bg-gray-700 dark:text-gray-100"
                                    }`}
                                >
                                    {!isMe && msg.author && (
                                        <span className="block text-[10px] font-bold opacity-70 mb-1">
                                            {msg.author.firstName}
                                        </span>
                                    )}
                                    <p className="whitespace-pre-wrap">{msg.content}</p>
                                    <span
                                        className={`text-[10px] block text-right mt-1 ${
                                            isMe ? "text-blue-100" : "text-gray-500 dark:text-gray-400"
                                        }`}
                                    >
                                        {formatTime(msg.createdAt)}
                                    </span>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t flex gap-3" style={{ borderColor: colors.sidebarBorder }}>
                <input
                    type="text"
                    className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                    placeholder="Nachricht schreiben..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && canSend && onSendMessage()}
                    style={{
                        backgroundColor: colors.inputBg || "white",
                        color: "black",
                        borderColor: colors.sidebarBorder,
                    }}
                />
                <button
                    onClick={onSendMessage}
                    disabled={!canSend}
                    className={`bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg 
                                transition flex items-center justify-center w-12 shadow-sm
                                ${canSend ? 'cursor-pointer' : 'opacity-50'}
                    `}
                >
                    <Send size={20} />
                </button>
            </div>
        </div>
    );
};