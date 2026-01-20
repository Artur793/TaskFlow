import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useColor } from "../providers/useColor";
import { Home, FolderOpen, CheckSquare, Users, User, LogOut, ChevronRight } from "lucide-react";
import { useState } from "react";

interface BaseLayoutProps {
    children: ReactNode;
}

const navigation = [
    { name: "Homepage", href: "/", icon: Home },
    { name: "Projekte", href: "/projects", icon: FolderOpen },
    { name: "Aufgaben", href: "/tasks", icon: CheckSquare },
    { name: "Team", href: "/team", icon: Users },
];

// Color theme

export default function BaseLayout({ children }: BaseLayoutProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, actions, isLoggedIn } = useAuth();
    const colors = useColor();
    const [isOpen, setIsOpen] = useState<boolean>(true);

    const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : "Guest";
    const avatarUrl = user?.imageUrl ?? null;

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
            {isOpen ? (
                <aside
                    className="flex flex-col"
                    style={{
                        width: 256,
                        backgroundColor: colors.sidebarBg,
                        color: colors.sidebarText,
                    }}
                >
                    {/* App Title */}
                    <div
                        className="h-16 flex items-center justify-between px-6 border-b"
                        style={{ borderColor: colors.sidebarBorder }}
                    >
                        <h1
                            className="text-lg font-semibold"
                            style={{ color: colors.sidebarActiveText }}
                        >
                            Taskflow
                        </h1>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="p-2 rounded-md hover:bg-[#34515A] transition"
                        >
                            <ChevronRight
                                className="h-6 w-6 rotate-180"
                                style={{ font: colors.sidebarText }}
                            />
                        </button>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-3 py-4 space-y-1">
                        {navigation.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.href;

                            return (
                                <Link key={item.name} to={item.href}>
                                    <div
                                        className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm border transition-colors
                    ${!isActive && "hover:bg-[#34515A]"}
                  `}
                                        style={{
                                            color: isActive
                                                ? colors.sidebarActiveText
                                                : colors.sidebarText,
                                            borderColor: isActive
                                                ? colors.sidebarBorder
                                                : "transparent",
                                        }}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {item.name}
                                    </div>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* User */}
                    <div className="border-t p-4" style={{ borderColor: colors.sidebarBorder }}>
                        <button
                            onClick={() => navigate("/profile")}
                            className="flex w-full items-center gap-3 rounded-md p-2 hover:bg-[#34515A] transition cursor-pointer"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    className="h-8 w-8 rounded-full object-cover"
                                    alt={displayName}
                                />
                            ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400">
                                    <User className="h-4 w-4 text-gray-100" />
                                </div>
                            )}

                            <div className="text-left max-w-[140px]">
                                <p
                                    className="text-sm font-medium truncate"
                                    style={{ color: colors.sidebarActiveText }}
                                >
                                    {displayName}
                                </p>
                                <p className="text-xs" style={{ color: colors.sidebarText }}>
                                    Profil anzeigen
                                </p>
                            </div>
                        </button>

                        {isLoggedIn && (
                            <button
                                onClick={handleLogout}
                                className="flex w-full items-center gap-3 rounded-md p-2 hover:bg-[#34515A] transition cursor-pointer"
                                style={{ color: colors.sidebarText }}
                            >
                                <LogOut className="h-3 w-3" />
                                Logout
                            </button>
                        )}
                    </div>
                </aside>
            ) : (
                <aside
                    className="flex flex-col"
                    style={{
                        width: 80,
                        backgroundColor: colors.sidebarBg,
                        color: colors.sidebarText,
                    }}
                >
                    <div
                        className="h-16 flex items-center justify-center border-b"
                        style={{ borderColor: colors.sidebarBorder }}
                    >
                        <button
                            type="button"
                            onClick={() => setIsOpen(true)}
                            className="p-2 rounded-md hover:bg-[#34515A] transition"
                        >
                            <ChevronRight
                                className="h-6 w-6"
                                style={{ font: colors.sidebarText }}
                            />
                        </button>
                    </div>
                    {/* Navigation */}
                    <nav className="flex-1 px-3 py-4 space-y-1">
                        {navigation.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.href;

                            return (
                                <Link
                                    key={item.name}
                                    to={item.href}
                                    className={`flex items-center justify-center gap-3 rounded-md px-3 py-2 text-sm border transition-colors`}
                                    style={{
                                        backgroundColor: isActive
                                            ? colors.sidebarActiveBg
                                            : "transparent",
                                        color: isActive
                                            ? colors.sidebarActiveText
                                            : colors.sidebarText,
                                        borderColor: isActive
                                            ? colors.sidebarBorder
                                            : "transparent",
                                    }}
                                >
                                    <Icon className="h-4 w-4" />
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="border-t p-4" style={{ borderColor: colors.sidebarBorder }}>
                        <button
                            onClick={() => navigate("/profile")}
                            className="flex w-full items-center gap-3 rounded-md p-2 hover:bg-[#34515A] transition"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    className="h-8 w-8 rounded-full object-cover"
                                    alt={displayName}
                                />
                            ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400">
                                    <User className="h-4 w-4 text-gray-100" />
                                </div>
                            )}
                        </button>

                        {isLoggedIn && (
                            <div className="flex justify-center">
                                <button
                                    onClick={handleLogout}
                                    className="mt-2 flex items-center justify-center gap-2 text-xs hover:text-[#F7F3F3]"
                                    style={{ color: colors.sidebarText }}
                                >
                                    <LogOut className="h-3 w-3" />
                                </button>
                            </div>
                        )}
                    </div>
                </aside>
            )}

            {/* Main */}
            <main className="flex-1 flex flex-col">
                {/* Content */}
                <div
                    className="flex-1 overflow-y-auto px-8 py-6"
                    style={{ color: colors.contentText }}
                >
                    {children}
                </div>
            </main>
        </div>
    );
}
