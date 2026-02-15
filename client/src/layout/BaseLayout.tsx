import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useUnreadMessagesBadge } from "../hooks/useUnreadMessagesBadge";
import { useColor } from "../providers/useColor";
import { Home, FolderOpen, CheckSquare, Users, User, LogOut, ChevronRight, MessageSquare  } from "lucide-react";
import { useState } from "react";
import { NotificationBell } from "../components/NotificationBell";

interface BaseLayoutProps {
    children: ReactNode;
}

const navigation = [
    { name: "Homepage", href: "/", icon: Home },
    { name: "Projekte", href: "/projects", icon: FolderOpen },
    { name: "Aufgaben", href: "/tasks", icon: CheckSquare },
    { name: "Team", href: "/team", icon: Users },
    { name: "Nachrichten", href: "/messages", icon: MessageSquare }, 

];

// Color theme

export default function BaseLayout({ children }: BaseLayoutProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, actions, isLoggedIn } = useAuth();
    const { unreadCount: unreadMessagesCount } = useUnreadMessagesBadge();
    const colors = useColor();
    const [isOpen, setIsOpen] = useState<boolean>(true);

    const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : "Guest";
    const avatarUrl = user?.imageUrl ?? null;
    const isMessagesPage = location.pathname === "/messages";

    const handleLogout = async () => {
        try {
            await actions.logout();
        } catch (err) {
            console.error("Logout failed:", err);
        }
    };

    return (
        <div
            className="flex h-screen"
            style={{ backgroundColor: colors.pageBg, color: colors.contentText }}
        >
            {/* Sidebar */}
            <aside
                className="relative z-50 flex flex-col transition-all duration-300 ease-in-out"
                style={{
                    width: isOpen ? 256 : 80,
                    backgroundColor: colors.sidebarBg,
                    color: colors.sidebarText,
                }}
            >
                {/* App Title */}
                <div
                    className={`h-16 flex items-center border-b transition-all duration-300 ${isOpen ? "justify-between px-6" : "justify-center px-2"}`}
                    style={{ borderColor: colors.sidebarBorder }}
                >
                    <div
                        className={`overflow-hidden transition-all duration-300 ${isOpen ? "flex-1" : "w-0"}`}
                    >
                        <h1
                            className={`text-lg font-semibold transition-all duration-300 whitespace-nowrap ${isOpen ? "opacity-100 delay-200" : "opacity-0"}`}
                            style={{ color: colors.sidebarActiveText }}
                        >
                            Taskflow
                        </h1>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsOpen(!isOpen)}
                        className="p-2 rounded-md transition shrink-0 cursor-pointer"
                        style={{ transition: "background-color 300ms ease-in-out" }}
                        onMouseEnter={(e) =>
                            (e.currentTarget.style.backgroundColor = colors.sidebarActiveBg)
                        }
                        onMouseLeave={(e) =>
                            (e.currentTarget.style.backgroundColor = colors.transparent)
                        }
                    >
                        <ChevronRight
                            className={`h-6 w-6 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                            style={{ color: colors.sidebarText }}
                        />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.href;
                        const isMessages = item.href === "/messages";
                        const hasUnreadMessages = isMessages && unreadMessagesCount > 0;

                        return (
                            <Link key={item.name} to={item.href}>
                                <div
                                    className={`group flex items-center rounded-md px-3 py-2 text-sm border transition-all duration-300 ease-in-out transform hover:translate-x-1 hover:shadow-lg
                    ${isActive && "shadow-sm"}
                  `}
                                    style={{
                                        backgroundColor: isActive
                                            ? colors.sidebarActiveBg
                                            : colors.transparent,
                                        color: isActive
                                            ? colors.sidebarActiveText
                                            : colors.sidebarText,
                                        borderColor: isActive
                                            ? colors.sidebarBorder
                                            : colors.transparent,
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) {
                                            e.currentTarget.style.backgroundColor = colors.sidebarHoverBg;
                                            e.currentTarget.style.borderColor = colors.sidebarHoverBorder;
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isActive) {
                                            e.currentTarget.style.backgroundColor = colors.transparent;
                                            e.currentTarget.style.borderColor = colors.transparent;
                                        }
                                    }}
                                >
                                    <div
                                        className="relative flex items-center justify-center transition-transform duration-300"
                                        style={{
                                            transform: isOpen ? "translateX(0)" : "translateX(8px)",
                                        }}
                                    >
                                        <Icon
                                            className="h-4 w-4 shrink-0 transition-all duration-300 group-hover:brightness-125"
                                        />
                                        {hasUnreadMessages && (
                                            <span
                                                className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500"/>
                                        )}
                                    </div>
                                    <span
                                        className="overflow-hidden whitespace-nowrap transition-all duration-300 group-hover:brightness-110"
                                        style={{
                                            marginLeft: isOpen ? "12px" : "0",
                                            width: isOpen ? "auto" : "0",
                                            opacity: isOpen ? 1 : 0,
                                            transition: "all 300ms ease-in-out",
                                            transitionDelay: isOpen ? "150ms" : "0ms",
                                        }}
                                    >
                                        {item.name}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}

                </nav>

                {/* User-Bereich */}
                <div className="border-t p-4" style={{borderColor: colors.sidebarBorder}}>
                    {/* Benachrichtigungs-Zeile */}
                    <div
                        className="group flex items-center rounded-md px-3 py-2 mb-2 cursor-default transition-all duration-300 ease-in-out">
                    <div
                            className="shrink-0 flex items-center justify-center w-5 h-5 transition-all duration-300"
                            style={{
                                transform: isOpen ? "translateX(0)" : "translateX(-1px)",
                                transition: "transform 300ms ease-in-out",
                            }}
                        >
                            <NotificationBell
                                hoverBg={colors.sidebarHoverBg}
                                transparent={colors.transparent}
                                textColor={colors.sidebarText}
                            />
                        </div>

                        <div
                            className="overflow-hidden transition-all duration-300 text-sm whitespace-nowrap"
                            style={{
                                marginLeft: isOpen ? "12px" : "0",
                                width: isOpen ? "auto" : "0",
                                opacity: isOpen ? 1 : 0,
                                transition: "all 300ms ease-in-out",
                                transitionDelay: isOpen ? "150ms" : "0ms",
                                color: colors.sidebarText
                            }}
                        >
                            Benachrichtigungen
                        </div>
                    </div>

                    {/* User-Profile-Zeile */}
                    <div className="flex flex-col gap-2">
                        <button
                            onClick={() => navigate("/profile")}
                            className="group flex flex-1 items-center rounded-md p-2 cursor-pointer duration-300 transition-all"
                            style={{ transition: "all 300ms ease-in-out" }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.sidebarHoverBg)
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.transparent)
                            }
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    className="h-8 w-8 rounded-full object-cover transition-all duration-300 group-hover:scale-110 group-hover:brightness-110 group-hover:shadow-xl group-hover:ring-2 group-hover:ring-white/30 shrink-0"
                                    alt={displayName}
                                    style={{
                                        transform: isOpen ? "translateX(0)" : "translateX(-1px)",
                                        transition: "transform 300ms ease-in-out",
                                    }}
                                />
                            ) : (
                                <div
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400 transition-all duration-300 group-hover:scale-110 group-hover:brightness-110 group-hover:shadow-xl group-hover:ring-2 group-hover:ring-white/30 shrink-0"
                                    style={{
                                        transform: isOpen ? "translateX(0)" : "translateX(-1px)",
                                        transition: "transform 300ms ease-in-out",
                                    }}
                                >
                                    <User className="h-4 w-4 text-gray-100" />
                                </div>
                            )}

                            <div
                                className="text-left max-w-30 overflow-hidden"
                                style={{
                                    marginLeft: isOpen ? "12px" : "0",
                                    width: isOpen ? "auto" : "0",
                                    opacity: isOpen ? 1 : 0,
                                    transition: "all 300ms ease-in-out",
                                    transitionDelay: isOpen ? "150ms" : "0ms",
                                }}
                            >
                                <p
                                    className="text-sm font-medium truncate whitespace-nowrap"
                                    style={{ color: colors.sidebarActiveText }}
                                >
                                    {displayName}
                                </p>
                                <p
                                    className="text-xs whitespace-nowrap"
                                    style={{ color: colors.sidebarText }}
                                >
                                    Profil anzeigen
                                </p>
                            </div>
                        </button>
                    </div>

                    {/* Logout-Zeile */}
                    {isLoggedIn && (
                        <button
                            onClick={handleLogout}
                            className="group flex w-full items-center rounded-md px-3 py-2 text-sm cursor-pointer"
                            style={{
                                color: colors.sidebarText,
                                transition: "all 300ms ease-in-out",
                            }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.sidebarHoverBg)
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.transparent)
                            }
                        >
                            <LogOut
                                className="h-4 w-4 transition-all duration-300 group-hover:scale-110 group-hover:brightness-110 shrink-0"
                                style={{
                                    transform: isOpen ? "translateX(0)" : "translateX(-1px)",
                                    transition: "transform 300ms ease-in-out",
                                }}
                            />
                            <span
                                className="whitespace-nowrap overflow-hidden"
                                style={{
                                    marginLeft: isOpen ? "12px" : "0",
                                    width: isOpen ? "auto" : "0",
                                    opacity: isOpen ? 1 : 0,
                                    transition: "all 300ms ease-in-out",
                                    transitionDelay: isOpen ? "150ms" : "0ms",
                                }}
                            >
                                Logout
                            </span>
                        </button>
                    )}
                </div>
            </aside>

            {/* Main */}
            <main className="flex-1 flex flex-col">
                {/* Content */}
                <div
                    className={`flex-1 ${isMessagesPage ? "p-0 overflow-hidden" : "overflow-y-auto px-8 py-6"}`}
                    style={{ color: colors.contentText }}
                >
                    {children}
                </div>
            </main>
        </div>
    );
}
