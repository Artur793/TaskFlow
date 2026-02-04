import React, { useRef, useEffect } from "react";
import { Send, MessageSquare, Loader2 } from "lucide-react";
import { type Message } from "../api/messages.api";
import { type Conversation } from "../api/conversations.api";

interface ChatWindowProps {
    conversation: Conversation | undefined;
    messages: Message[];
    currentUserId?: number;
    newMessage: string;
    setNewMessage: (msg: string) => void;
    onSendMessage: () => void;
    isLoading: boolean;
    isConnected: boolean;
    colors: {
        contentText: string;
        pageBg: string;
        sidebarBorder: string;
        inputBg?: string;
    };
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
    conversation,
    messages,
    currentUserId,
    newMessage,
    setNewMessage,
    onSendMessage,
    isLoading,
    isConnected,
    colors,
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-Scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoading]);

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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

    return (
        <div className="flex-1 flex flex-col" style={{ backgroundColor: colors.pageBg }}>
            {/* Header */}
            <div className="h-16 border-b flex items-center px-6" style={{ borderColor: colors.sidebarBorder }}>
                <span className="font-semibold text-lg" style={{ color: colors.contentText }}>
                    {conversation.displayName}
                </span>
                {!isConnected && (
                    <span className="ml-3 text-xs text-red-500 bg-red-100 px-2 py-1 rounded">
                        Offline
                    </span>
                )}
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
                    onKeyDown={(e) => e.key === "Enter" && onSendMessage()}
                    style={{
                        backgroundColor: colors.inputBg || "white",
                        color: "black",
                        borderColor: colors.sidebarBorder,
                    }}
                />
                <button
                    onClick={onSendMessage}
                    disabled={!newMessage.trim() || !isConnected}
                    className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition disabled:opacity-50 flex items-center justify-center w-12 shadow-sm"
                >
                    <Send size={20} />
                </button>
            </div>
        </div>
    );
};