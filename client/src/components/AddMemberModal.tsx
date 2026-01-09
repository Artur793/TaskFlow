// client/src/components/AddMemberModal.tsx
import { useState, useEffect } from "react";
import { X, Search, UserPlus, Check } from "lucide-react";
import { searchUsers, type User } from "../api/users.api";
import { addProjectMember, type ProjectMember } from "../api/projectMembers.api";

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  currentMembers: ProjectMember[];
  onMemberAdded: () => void;
}

export default function AddMemberModal({
  isOpen,
  onClose,
  projectId,
  currentMembers,
  onMemberAdded,
}: AddMemberModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);

  // Suche ausführen (Debounce könnte man hier noch optimieren, der Einfachheit halber direkt)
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

    // Kleiner Delay beim Tippen
    const timer = setTimeout(doSearch, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  // Reset beim Öffnen
  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setUsers([]);
    }
  }, [isOpen]);

  const handleAddUser = async (userId: number) => {
    setAddingId(userId);
    try {
      await addProjectMember(projectId, userId);
      onMemberAdded(); // Liste im Hintergrund aktualisieren
    } catch (err) {
      alert("Fehler beim Hinzufügen des Nutzers.");
      console.error(err);
    } finally {
      setAddingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    // 1. Overlay (fixiert, ganzer Screen, Blur, blockiert Klicks)
    <div 
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        onClick={(e) => e.stopPropagation()}
    >
      
      {/* 2. Modal Box */}
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col max-h-[80vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900">Projektmitglied hinzufügen</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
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
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Suche Benutzer...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-gray-500">Keine Benutzer gefunden.</div>
          ) : (
            users.map((user) => {
              // Prüfen ob User schon im Team ist
              const isAlreadyMember = currentMembers.some(m => m.id === user.id);

              return (
                <div key={user.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg group">
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-900">{user.firstName} {user.lastName}</span>
                    <span className="text-sm text-gray-500">{user.email}</span>
                  </div>

                  {isAlreadyMember ? (
                    <span className="flex items-center text-green-600 text-sm font-medium px-3 py-1 bg-green-50 rounded-full">
                      <Check size={14} className="mr-1" /> Im Team
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAddUser(user.id)}
                      disabled={addingId === user.id}
                      className="cursor-pointer p-2 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition disabled:opacity-50"
                      title="Zum Projekt hinzufügen"
                    >
                      {addingId === user.id ? (
                        <span className="w-5 h-5 block border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <UserPlus size={20} />
                      )}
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
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
          >
            Schließen
          </button>
        </div>

      </div>
    </div>
  );
}