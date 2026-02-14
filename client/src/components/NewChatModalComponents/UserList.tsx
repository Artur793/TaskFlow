import React from "react";
import { Loader2, MessageSquarePlus, Check } from "lucide-react";
import { type User } from "../../api/users.api";

interface UserListProps {
    isLoading: boolean;
    results: User[];
    mode: "DIRECT" | "GROUP";
    selectedUserIds: number[];
    isCreating: boolean;
    clickedUserId: number | null;
    onUserClick: (user: User) => void;
    colors: {
        contentText: string;
        sidebarActiveBg: string;
        sidebarBorder: string;
        sidebarText: string;
        hover: string;
        info: string;
    };
}

export const UserList: React.FC<UserListProps> = ({
    isLoading,
    results,
    mode,
    selectedUserIds,
    isCreating,
    clickedUserId,
    onUserClick,
    colors,
}) => {
    return (
        <div className="flex-1 overflow-y-auto p-2 min-h-64">
            {isLoading && results.length === 0 ? (
                <div className="flex justify-center items-center h-full opacity-60" style={{ color: colors.contentText }}>
                    <Loader2 className="animate-spin mr-2" size={20} /> Lade...
                </div>
            ) : results.length === 0 ? (
                <div className="flex justify-center items-center h-full opacity-60" style={{ color: colors.contentText }}>
                    Keine Benutzer gefunden
                </div>
            ) : (
                results.map((user) => {
                    const isSelected = selectedUserIds.includes(user.id);
                    const isBusy = clickedUserId === user.id;

                    return (
                        <div
                            key={user.id}
                            onClick={() => onUserClick(user)}
                            className="flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors mb-1"
                            style={{
                                backgroundColor: isSelected ? colors.sidebarActiveBg : "transparent",
                                borderWidth: isSelected ? "1px" : "0px",
                                borderColor: colors.sidebarBorder,
                                color: isSelected ? colors.sidebarText : colors.contentText,
                            }}
                            onMouseEnter={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = colors.hover;
                            }}
                            onMouseLeave={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = "transparent";
                            }}
                        >
                            <div className="flex items-center gap-3">
                                {/* Avatar */}
                                {user.imageUrl ? (
                                    <img
                                        src={user.imageUrl}
                                        alt={`${user.firstName} ${user.lastName}`}
                                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-gray-200"
                                    />
                                ) : (
                                    <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 text-white"
                                        style={{ backgroundColor: colors.info }}
                                    >
                                        {user.firstName?.[0]}
                                    </div>
                                )}
                                
                                <div className="flex flex-col">
                                    <span className="font-medium">
                                        {user.firstName} {user.lastName}
                                    </span>
                                    <span className="text-sm opacity-60">{user.email}</span>
                                </div>
                            </div>

                            {/* Action Icon */}
                            <div className="pr-2">
                                {mode === "DIRECT" ? (
                                    <button disabled={isCreating} style={{ color: colors.info }}>
                                        {isBusy ? <Loader2 className="animate-spin" size={20} /> : <MessageSquarePlus className="cursor-pointer" size={20} />}
                                    </button>
                                ) : (
                                    <div
                                        className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors`}
                                        style={{
                                            backgroundColor: isSelected ? colors.info : "transparent",
                                            borderColor: isSelected ? colors.info : colors.sidebarBorder,
                                        }}
                                    >
                                        {isSelected && <Check size={14} color="#fff" />}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
};