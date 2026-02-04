// src/pages/MessagesPage.tsx

import { useEffect, useState, useRef } from "react";
import { Send, PlusCircle, MessageSquare, Loader2 } from "lucide-react";

import { useSocket } from "../providers/SocketContext";
import { useAuth } from "../hooks/useAuth";
import { useColor } from "../providers/useColor";

import { getMyConversations, type Conversation } from "../api/conversations.api";
import { getMessages, type Message } from "../api/messages.api";

export default function MessagesPage() {
    const { socket, isConnected } = useSocket();
    const { user } = useAuth();
    const colors = useColor();

    // -- STATE --
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConvId, setActiveConvId] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    
    // UI States
    const [isLoadingConvs, setIsLoadingConvs] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);

    // Refs
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // -- EFFECTS --

    // 1. Initial: Lade alle Conversations für die Sidebar
    useEffect(() => {
        const loadConvs = async () => {
            try {
                const data = await getMyConversations();
                setConversations(data);
            } catch (error) {
                console.error("Fehler beim Laden der Chats:", error);
            } finally {
                setIsLoadingConvs(false);
            }
        };

        if (user) {
            loadConvs();
        }
    }, [user]);

    // 2. Wechseln des Chats: Lade Historie & Joine Socket Room
    useEffect(() => {
        if (!activeConvId) return;

        const loadHistory = async () => {
            setIsLoadingMessages(true);
            try {
                // A) REST API: Alte Nachrichten laden
                const data = await getMessages(activeConvId);
                // Annahme: Backend liefert sortierte Daten (älteste zuerst)
                setMessages(data);
            } catch (error) {
                console.error("Fehler beim Laden der Nachrichten:", error);
            } finally {
                setIsLoadingMessages(false);
            }
        };

        // B) Socket: Raum beitreten
        if (socket && isConnected) {
            socket.emit("join_conversation", activeConvId);
        }

        loadHistory();

        // Cleanup: Beim Wechseln Nachricht leeren (optional)
        return () => {
            // socket.emit("leave_conversation", activeConvId); // Falls backend das unterstützt
        };
    }, [activeConvId, socket, isConnected]);

    // 3. Realtime: Auf neue Nachrichten hören
    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (msg: Message) => {
            // Sicherheitscheck: Gehört Nachricht zum offenen Chat?
            if (activeConvId && msg.conversationId === activeConvId) {
                setMessages((prev) => [...prev, msg]);
            }

            // Optional: Hier könnte man auch die Sidebar aktualisieren (lastMessage preview)
            setConversations((prevConvs) => 
                prevConvs.map(c => {
                    if (c.id === msg.conversationId) {
                        return {
                            ...c,
                            lastMessage: {
                                content: msg.content,
                                createdAt: msg.createdAt
                            }
                        };
                    }
                    return c;
                })
            );
        };

        socket.on("receive_message", handleNewMessage);

        return () => {
            socket.off("receive_message", handleNewMessage);
        };
    }, [socket, activeConvId]);

    // 4. Auto-Scroll nach unten bei neuen Nachrichten
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoadingMessages, activeConvId]);


    // -- HANDLERS --

    const sendMessage = () => {
        if (!newMessage.trim() || !activeConvId || !socket) return;

        const payload = {
            conversationId: activeConvId,
            content: newMessage,
            userId: user?.id
        };

        // Via Socket senden
        socket.emit("send_message", payload);
        
        // Input leeren
        setNewMessage("");
    };

    // Helper für Zeitformatierung
    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // -- RENDER --

    return (
        <div 
            className="flex h-[calc(100vh-100px)] rounded-lg border overflow-hidden shadow-sm"
            style={{ borderColor: colors.sidebarBorder }}
        >
            {/* LINKES PANEL: Chat Liste */}
            <div 
                className="w-1/3 min-w-[250px] border-r flex flex-col"
                style={{ 
                    borderColor: colors.sidebarBorder, 
                    backgroundColor: colors.sidebarBg 
                }}
            >
                {/* Header Links */}
                <div className="p-4 border-b flex justify-between items-center" style={{ borderColor: colors.sidebarBorder }}>
                    <h2 className="font-semibold" style={{ color: colors.sidebarText }}>Nachrichten</h2>
                    <button 
                        className="opacity-70 hover:opacity-100 transition"
                        title="Neuen Chat starten"
                        style={{ color: colors.sidebarText }}
                    >
                        <PlusCircle size={20} />
                    </button>
                </div>

                {/* Liste */}
                <div className="flex-1 overflow-y-auto">
                    {isLoadingConvs ? (
                        <div className="flex justify-center p-4">
                            <Loader2 className="animate-spin opacity-50" />
                        </div>
                    ) : (
                        conversations.map((conv) => (
                            <div
                                key={conv.id}
                                onClick={() => setActiveConvId(conv.id)}
                                className="p-4 border-b cursor-pointer transition-colors relative"
                                style={{ 
                                    borderColor: colors.sidebarBorder,
                                    backgroundColor: activeConvId === conv.id ? colors.sidebarActiveBg : 'transparent',
                                    color: colors.sidebarText
                                }}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-medium text-sm truncate pr-2">{conv.displayName || "Unbenannt"}</h3>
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
                    {!isLoadingConvs && conversations.length === 0 && (
                        <p className="p-4 text-xs text-center opacity-50" style={{ color: colors.sidebarText }}>
                            Keine Chats vorhanden.
                        </p>
                    )}
                </div>
            </div>

            {/* RECHTES PANEL: Chat Fenster */}
            <div 
                className="flex-1 flex flex-col" 
                style={{ backgroundColor: colors.pageBg }}
            >
                {activeConvId ? (
                    <>
                        {/* Chat Header */}
                        <div 
                            className="h-16 border-b flex items-center px-6" 
                            style={{ borderColor: colors.sidebarBorder }}
                        >
                            <span className="font-semibold text-lg" style={{ color: colors.contentText }}>
                                {conversations.find(c => c.id === activeConvId)?.displayName || "Chat"}
                            </span>
                            {!isConnected && (
                                <span className="ml-3 text-xs text-red-500 bg-red-100 px-2 py-1 rounded">
                                    Verbindung unterbrochen
                                </span>
                            )}
                        </div>

                        {/* Nachrichten Bereich */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {isLoadingMessages ? (
                                <div className="flex justify-center items-center h-full">
                                    <Loader2 className="animate-spin w-8 h-8 opacity-30" />
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full opacity-40">
                                    <MessageSquare size={40} />
                                    <p className="mt-2 text-sm">Schreibe die erste Nachricht!</p>
                                </div>
                            ) : (
                                messages.map((msg) => {
                                    const isMe = msg.userId === user?.id;
                                    return (
                                        <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                                            <div 
                                                className={`max-w-[70%] rounded-lg px-4 py-2 shadow-sm text-sm ${
                                                    isMe 
                                                    ? "bg-blue-600 text-white rounded-br-none" 
                                                    : "bg-gray-200 text-gray-800 rounded-bl-none"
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
                                                        isMe ? "text-blue-100" : "text-gray-500"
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

                        {/* Input Bereich */}
                        <div className="p-4 border-t flex gap-3" style={{ borderColor: colors.sidebarBorder }}>
                            <input 
                                type="text"
                                className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                                placeholder="Nachricht schreiben..."
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                                style={{ 
                                    backgroundColor: colors.inputBg || "white",
                                    color: "black",
                                    borderColor: colors.sidebarBorder 
                                }}
                            />
                            <button 
                                onClick={sendMessage}
                                disabled={!newMessage.trim() || !isConnected}
                                className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition disabled:opacity-50 flex items-center justify-center w-12 shadow-sm"
                            >
                                <Send size={20} />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center opacity-50 gap-4" style={{ color: colors.contentText }}>
                        <div className="p-6 bg-gray-100 rounded-full">
                            <MessageSquare size={48} className="text-gray-400" />
                        </div>
                        <p className="text-lg">Wähle einen Chat aus der Liste</p>
                    </div>
                )}
            </div>
        </div>
    );
}