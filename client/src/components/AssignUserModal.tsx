import type { TaskAssignmentUser } from "../api/taskAssignments.api";
import type { User } from "../providers/AuthProvider";

interface AssignUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    users: User[];
    assignees: TaskAssignmentUser[];
    onAssign: (userId: number) => void;
    isLoading?: boolean;
}

export default function AssignUserModal({
                                            isOpen,
                                            onClose,
                                            users,
                                            assignees,
                                            onAssign,
                                            isLoading
                                        }: AssignUserModalProps) {
    if (!isOpen) return null;

    const assignedIds = assignees.map((a) => a.userId);

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                <h3 className="text-lg font-semibold mb-4">
                    Benutzer zuweisen
                </h3>

                <ul className="space-y-2 max-h-64 overflow-y-auto">
                    {users.map((u) => (
                        <li
                            key={u.id}
                            className="flex justify-between items-center"
                        >
              <span>
                {u.firstName} {u.lastName}
              </span>

                            {assignedIds.includes(u.id) ? (
                                <span className="text-xs text-gray-500">
                  bereits zugewiesen
                </span>
                            ) : (
                                <button
                                    onClick={() => onAssign(u.id)}
                                    disabled={isLoading}
                                    className="text-sm text-indigo-600 hover:underline"
                                >
                                    Zuweisen
                                </button>
                            )}
                        </li>
                    ))}
                </ul>

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-3 py-1 border rounded"
                    >
                        Schließen
                    </button>
                </div>
            </div>
        </div>
    );
}
