import { useEffect, useState } from "react";
import { useSocket } from "../providers/SocketContext"; // Pfad ggf. anpassen
import { useAuth } from "../hooks/useAuth";
import { useColor } from "../providers/useColor";

// API
import { getMyConversations, deleteConversation, type Conversation } from "../api/conversations.api";
import { getMessages, type Message } from "../api/messages.api";

// Components
import { ConversationList } from "../components/ConversationList";
import { ChatWindow } from "../components/ChatWindow";
import { NewChatModal } from "../components/NewChatModal";

export default function MessagesPage() {
    // 1. Contexts
    const { socket, isConnected } = useSocket();
    const { user } = useAuth();
    const colors = useColor();

    // 2. Data State
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    
    // 3. UI State
    const [activeConvId, setActiveConvId] = useState<number | null>(null);
    const [newMessage, setNewMessage] = useState("");
    const [isLoadingConvs, setIsLoadingConvs] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false); // Modal State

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
        if (user) refreshConversations();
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
            } catch (e) { console.error(e) } 
            finally { setIsLoadingMessages(false); }
        };
        load();
    }, [activeConvId, socket, isConnected]);

    // Socket Listener
    useEffect(() => {
        if (!socket) return;
        
        const handleMsg = (msg: Message) => {
            // Nur hinzufügen, wenn Chat offen
            if (activeConvId === msg.conversationId) {
                setMessages(prev => [...prev, msg]);
            }
            // Immer Sidebar updaten (neueste Nachricht anzeigen)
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
        // Modal schließt sich, wir laden die Liste neu und springen in den neuen Chat
        await refreshConversations();
        setActiveConvId(newId);
    };

    const handleDeleteChat = async (conversationId: number) => {
        try {
            await deleteConversation(conversationId);
            
            // 1. Chat aus der Liste links entfernen
            // (setConversations muss den Namen deines State für die Chatliste haben)
            setConversations((prev) => prev.filter((c) => c.id !== conversationId));
            
            // 2. Wenn der gelöschte Chat gerade offen war, Fenster leeren
            // (activeConvId ist hier beispielhaft für deinen State der ausgewählten ID)
            if (activeConvId === conversationId) {
                setActiveConvId(null); 
                // oder setConversation(undefined), je nachdem wie du den State nennst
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