import React, { useState, useEffect } from "react";
import { X, Calendar, Pencil, Check, Users } from "lucide-react";
import { type Conversation, type Participant } from "../../api/conversations.api";
import { Modal as MemberModal } from "../MemberModal";

interface ChatInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    conversation: Conversation;
    onUpdateName: (newName: string) => Promise<void>;
    colors: {
        pageBg: string;
        contentText: string;
        sidebarBorder: string;
        info: string;
        hover: string;
    };
}

export const ChatInfoModal: React.FC<ChatInfoModalProps> = ({
    isOpen,
    onClose,
    conversation,
    onUpdateName,
    colors,
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(conversation.displayName);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedMember, setSelectedMember] = useState<Participant | null>(null);

    useEffect(() => {
        setEditName(conversation.displayName);
    }, [conversation.displayName, isOpen]);

    const handleSaveName = async () => {
        if (!editName.trim() || editName === conversation.displayName) {
            setIsEditing(false);
            return;
        }
        setIsSaving(true);
        try {
            await onUpdateName(editName);
            setIsEditing(false);
        } catch (error) {
            console.error("Fehler beim Umbenennen", error);
        } finally {
            setIsSaving(false);
        }
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return "Unbekannt";
        return new Date(dateString).toLocaleDateString("de-DE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    if (!isOpen) return null;

    const isGroup = conversation.type === "GROUP";
    const handleProfileClick = () => {
        if (!isGroup && conversation.participants && conversation.participants.length > 0) {
            const partner = conversation.participants.find(p => 
                conversation.displayName.includes(p.firstName) || 
                conversation.displayName.includes(p.lastName)
            );
            
            setSelectedMember(partner || conversation.participants[0]);
        }
    };

    return (
        <>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                <div
                    className="w-full max-w-md rounded-xl shadow-2xl relative flex flex-col max-h-[85vh] overflow-hidden transition-all"
                    style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: colors.sidebarBorder }}>
                        <h3 className="font-semibold text-lg">Chatinfo</h3>
                        <button onClick={onClose} className="opacity-60 hover:opacity-100 transition cursor-pointer">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        
                        {/* Top Section: Profil & Name */}
                        <div className="flex flex-col items-center p-8 pb-6 border-b" style={{ borderColor: colors.sidebarBorder }}>
                            <div 
                                className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold mb-4 shadow-sm cursor-pointer bg-blue-200 text-blue-600"
                                onClick={handleProfileClick}
                            >
                                {isGroup ? (
                                    <Users size={48} />
                                ) : conversation.displayImage ? (
                                    <img src={conversation.displayImage} alt="" className="w-full h-full rounded-full object-cover border border-gray-200" />
                                ) : (
                                    conversation.displayName.charAt(0).toUpperCase()
                                )}
                            </div>

                            {/* Name Editierbar */}
                            <div className="w-full flex items-center justify-center gap-2 relative">
                                {isEditing ? (
                                    <div className="flex items-center gap-2 w-full max-w-xs">
                                        <input 
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="w-full border-b-2 bg-transparent text-center pb-1 outline-none text-xl font-semibold"
                                            style={{ borderColor: colors.info, color: colors.contentText }}
                                            autoFocus
                                            onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                                        />
                                        <button 
                                            onClick={handleSaveName}
                                            disabled={isSaving} 
                                            className="p-1 rounded-full hover:bg-green-100 text-green-600 transition"
                                        >
                                            <Check size={20} />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <h2 className="text-xl font-semibold text-center truncate px-2">
                                            {conversation.displayName}
                                        </h2>
                                        {/* Edit nur bei Gruppe */}
                                        {isGroup && (
                                            <button 
                                                onClick={() => setIsEditing(true)} 
                                                className="opacity-40 hover:opacity-100 transition p-1"
                                                title="Namen ändern"
                                            >
                                                <Pencil size={16} />
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>

                            <div className="mt-2 text-sm opacity-60">
                                {isGroup ? "Gruppe" : "Direktnachricht"}
                            </div>
                        </div>

                        {/* Info Section: Erstellungsdatum */}
                        <div className="p-4 border-b space-y-4" style={{ borderColor: colors.sidebarBorder }}>
                             <div className="flex items-start gap-4 p-2">
                                <Calendar className="opacity-50 mt-1" size={20} />
                                <div>
                                    <p className="text-sm font-medium">Erstellt am</p>
                                    <p className="opacity-70 text-sm">{formatDate(conversation.createdAt)}</p>
                                </div>
                             </div>
                        </div>

                        {/* Participants List (Nur Gruppen) */}
                        {isGroup && conversation.participants && (
                            <div className="p-4">
                                <div className="flex items-center gap-2 mb-4 px-2 opacity-80">
                                    <Users size={18} />
                                    <span className="font-medium text-sm">{conversation.participants.length} Teilnehmer</span>
                                </div>
                                
                                <div className="space-y-1">
                                    {conversation.participants.map(p => (
                                        <div 
                                            key={p.id}
                                            onClick={() => setSelectedMember(p)}
                                            className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors hover:bg-black/5"
                                        >
                                            <div 
                                                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                                                style={{ backgroundColor: colors.info }}
                                            >
                                                {p.imageUrl ? (
                                                    <img src={p.imageUrl} className="w-full h-full rounded-full object-cover" alt=""/>
                                                ) : (
                                                    p.firstName.charAt(0)
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-sm truncate">{p.firstName} {p.lastName}</p>
                                                <p className="text-xs opacity-60 truncate">{p.email}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                
                {selectedMember && (
                    <MemberModal
                        open={!!selectedMember}
                        onClose={() => setSelectedMember(null)}
                        user={{
                            userId: selectedMember.id,
                            firstName: selectedMember.firstName,
                            lastName: selectedMember.lastName,
                            email: selectedMember.email,
                            imageUrl: selectedMember.imageUrl ?? null,
                            phoneNumber: selectedMember.phoneNumber ?? "",
                        }}
                    />
                )}
            </div>
        </>
    );
};