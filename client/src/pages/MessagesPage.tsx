import { useEffect, useState } from "react";
import { useSocket } from "../providers/SocketContext";
import { useAuth } from "../hooks/useAuth";
import { useColor } from "../providers/useColor";

import { getMyConversations, deleteConversation, type Conversation } from "../api/conversations.api";
import {getMessages, markConversationRead, type Message} from "../api/messages.api";
import { useUnreadMessagesBadge } from "../hooks/useUnreadMessagesBadge";

import { ConversationList } from "../components/ConversationList";
import { ChatWindow } from "../components/ChatWindow";
import { NewChatModal } from "../components/NewChatModal";

export default function MessagesPage() {
    const { socket, isConnected } = useSocket();
    const { user } = useAuth();
    const { refetchUnread } = useUnreadMessagesBadge();
    const colors = useColor();

    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    
    const [activeConvId, setActiveConvId] = useState<number | null>(null);
    const [newMessage, setNewMessage] = useState("");
    const [isLoadingConvs, setIsLoadingConvs] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // ---------------------------------------------
    // LOGIC
    // ---------------------------------------------

    // Laden der Chat-Liste
    const refreshConversations = async () => {
        try {
            const data = await getMyConversations();
            setConversations(data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoadingConvs(false);
        }
    };

    useEffect(() => {
        if (user) {
            refreshConversations();
            setInterval(refreshConversations, 5000);
        }
    }, [user]);

    // Laden der Messages bei Klick
    useEffect(() => {
        if (!activeConvId) return;

        const load = async () => {
            setIsLoadingMessages(true);
            try {
                if(socket && isConnected) socket.emit("join_conversation", activeConvId);
                const data = await getMessages(activeConvId);
                setMessages(data);
                await markConversationRead(activeConvId);
                void refetchUnread();
            } catch (e) {
                console.error(e);
            } finally {
                setIsLoadingMessages(false);
            }
        };
        void load();
    }, [activeConvId, socket, isConnected, refetchUnread]);


    // Socket Listener
    useEffect(() => {
        if (!socket) return;
        
        const handleMsg = (msg: Message) => {
            if (activeConvId === msg.conversationId) {
                setMessages(prev => [...prev, msg]);
            }
            setConversations(prev => prev.map(c => {
                if (c.id === msg.conversationId) {
                    return {
                        ...c,
                        lastMessage: { content: msg.content, createdAt: msg.createdAt }
                    };
                }
                return c;
            }));
        };

        socket.on("receive_message", handleMsg);
        return () => { socket.off("receive_message", handleMsg) };
    }, [socket, activeConvId]);

    const handleSendMessage = () => {
        if (!newMessage.trim() || !activeConvId || !socket) return;
        socket.emit("send_message", {
            conversationId: activeConvId,
            content: newMessage,
            userId: user?.id
        });
        setNewMessage("");
    };

    const handleChatCreated = async (newId: number) => {
        await refreshConversations();
        setActiveConvId(newId);
    };

    const handleDeleteChat = async (conversationId: number) => {
        try {
            await deleteConversation(conversationId);
            
            setConversations((prev) => prev.filter((c) => c.id !== conversationId));
            
            if (activeConvId === conversationId) {
                setActiveConvId(null); 
            }
        } catch (error) {
            console.error("Fehler beim Löschen:", error);
            alert("Konnte Chat nicht löschen.");
        }
    };

    // ---------------------------------------------
    // RENDER
    // ---------------------------------------------
    const activeConversation = conversations.find(c => c.id === activeConvId);

    return (
        <div 
            className="flex h-[calc(100vh-100px)] rounded-lg border overflow-hidden shadow-sm"
            style={{ borderColor: colors.sidebarBorder }}
        >
            <ConversationList 
                conversations={conversations}
                activeConvId={activeConvId}
                isLoading={isLoadingConvs}
                onSelect={setActiveConvId}
                onAddClick={() => setIsModalOpen(true)}
                colors={colors}
            />

            <ChatWindow 
                conversation={activeConversation}
                messages={messages}
                currentUserId={user?.id}
                newMessage={newMessage}
                setNewMessage={setNewMessage}
                onSendMessage={handleSendMessage}
                onDeleteChat={handleDeleteChat}
                isLoading={isLoadingMessages}
                isConnected={isConnected}
                colors={colors}
            />

            <NewChatModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onChatCreated={handleChatCreated}
                colors={colors}
            />
        </div>
    );
}