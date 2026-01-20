// client/src/components/AddMemberModal.tsx
import { useState, useEffect, useContext } from "react";
import { ColorContext } from "../providers/colorContext";
import { X, Search, UserPlus, UserMinus, Lock } from "lucide-react";
import { searchUsers, type User } from "../api/users.api";
import {
    addProjectMember,
    removeProjectMember,
    type ProjectMember,
} from "../api/projectMembers.api";
import { getProjectById } from "../api/projects.api";

interface AddMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: number;
    currentMembers: ProjectMember[];
    onMemberChanged?: () => void;
}

export default function AddMemberModal({
    isOpen,
    onClose,
    projectId,
    currentMembers,
    onMemberChanged,
}: AddMemberModalProps) {
    const colors = useContext(ColorContext);
    const [searchTerm, setSearchTerm] = useState("");
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [addingId, setAddingId] = useState<number | null>(null);
    const [removingId, setRemovingId] = useState<number | null>(null);
    const [ownerId, setOwnerId] = useState<number | null>(null);

    // Projekt-Owner laden, sobald das Modal aufgeht
    useEffect(() => {
        if (isOpen && projectId) {
            getProjectById(projectId)
                .then((project) => setOwnerId(project.createdByUserId))
                .catch((err) => console.error("Konnte Projekt-Owner nicht laden", err));
        }
    }, [isOpen, projectId]);

    // Suche ausführen
    useEffect(() => {
        if (!isOpen) return;

        const doSearch = async () => {
            setIsLoading(true);
            try {
                const data = await searchUsers(searchTerm);
                setUsers(data);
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
        }
    }, [isOpen]);

    // Reset Adding/Removing State bei Mitglieder-Änderung
    useEffect(() => {
        setAddingId(null);
        setRemovingId(null);
    }, [currentMembers]);

    const handleAddUser = async (userId: number) => {
        setAddingId(userId);
        try {
            await addProjectMember(projectId, userId);
            onMemberChanged?.();
        } catch (err) {
            alert("Fehler beim Hinzufügen des Nutzers.");
            console.error(err);
            setAddingId(null);
        }
    };

    const handleRemoveUser = async (userId: number) => {
        setRemovingId(userId);
        try {
            await removeProjectMember(projectId, userId);
            onMemberChanged?.();
        } catch (err) {
            alert("Fehler beim Entfernen des Nutzers.");
            console.error(err);
            setRemovingId(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Modal Box */}
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col max-h-[80vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Projektmitglieder verwalten
                    </h3>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Search Bar */}
                <div className="p-4 border-b border-gray-100">
                    <div className="relative">
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            size={18}
                        />
                        <input
                            type="text"
                            placeholder="Nach Name oder E-Mail suchen..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>
                </div>

                {/* User List */}
                <div className="flex-1 overflow-y-auto p-2 min-h-[300px]">
                    {isLoading && users.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">Lade Benutzer...</div>
                    ) : users.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            Keine Benutzer gefunden
                        </div>
                    ) : (
                        users.map((user) => {
                            const isAlreadyMember = currentMembers.some(
                                (m) => (m.userId ?? m.userId) === user.id,
                            );
                            const isOwner = user.id === ownerId;

                            const isBeingAdded = addingId === user.id;
                            const isBeingRemoved = removingId === user.id;

                            const btnClass =
                                "cursor-pointer w-9 h-9 flex items-center justify-center rounded-full transition disabled:opacity-50";

                            return (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg group"
                                >
                                    <div className="flex flex-col">
                                        <span className="font-medium text-gray-900">
                                            {user.firstName} {user.lastName}
                                            {isOwner && (
                                                <span className="ml-2 text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                                                    Admin
                                                </span>
                                            )}
                                        </span>
                                        <span className="text-sm text-gray-500">{user.email}</span>
                                    </div>

                                    {/* Button Logik */}
                                    {isOwner ? (
                                        <button
                                            disabled
                                            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 text-gray-400 cursor-not-allowed"
                                            title="Der Projektersteller kann nicht entfernt werden"
                                        >
                                            <Lock size={18} />
                                        </button>
                                    ) : isAlreadyMember && !isBeingAdded ? (
                                        <button
                                            onClick={() => handleRemoveUser(user.id)}
                                            disabled={isBeingRemoved || isBeingAdded}
                                            className={`${btnClass} bg-red-50 text-red-600 hover:bg-red-100`}
                                            title="Aus dem Projekt entfernen"
                                        >
                                            <UserMinus size={20} />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => handleAddUser(user.id)}
                                            disabled={isBeingAdded || isBeingRemoved}
                                            className={`${btnClass} hover:opacity-80`}
                                            style={{
                                                backgroundColor: `${colors.primary}20`,
                                                color: colors.primary,
                                            }}
                                            title="Zum Projekt hinzufügen"
                                        >
                                            <UserPlus size={20} />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
                        style={{
                            color: colors.contentText,
                            backgroundColor: "#ffffff",
                            border: `1px solid ${colors.border}`,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = colors.hover)}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                    >
                        Schließen
                    </button>
                </div>
            </div>
        </div>
    );
}
