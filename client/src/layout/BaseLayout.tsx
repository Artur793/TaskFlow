// src/components/BaseLayout.tsx
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
  Home,
  FolderOpen,
  CheckSquare,
  Users,
  User,
  LogOut,
} from "lucide-react";

interface BaseLayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: "Homepage", href: "/", icon: Home },
  { name: "Projekte", href: "/projects", icon: FolderOpen },
  { name: "Aufgaben", href: "/tasks", icon: CheckSquare },
  { name: "Team", href: "/team", icon: Users },
];

export default function BaseLayout({ children }: BaseLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, actions, isLoggedIn } = useAuth();

  // Existing logic
  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : "Guest";

  const avatarUrl = user?.imageUrl ?? null;

  const handleLogout = async () => {
    try {
      await actions.logout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const currentPage =
    navigation.find((n) => n.href === location.pathname)?.name ?? "";

  return (
    <div className="flex h-screen bg-gray-100 text-gray-700">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-300 flex flex-col">
        {/* App Title */}
        <div className="h-16 flex items-center px-6 border-b border-gray-300">
          <h1 className="text-lg font-semibold text-gray-700">
            Taskflow
          </h1>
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
                className={`
                  flex items-center gap-3 rounded-md px-3 py-2 text-sm
                  border
                  ${
                    isActive
                      ? "bg-gray-100 border-gray-300 text-gray-900"
                      : "border-transparent hover:bg-gray-50"
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        <div className="border-t border-gray-300 p-4">
          <button
            onClick={() => navigate("/profile")}
            className="flex w-full items-center gap-3 rounded-md p-2 hover:bg-gray-100"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                className="h-8 w-8 rounded-full object-cover"
                alt={displayName}
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-300">
                <User className="h-4 w-4 text-gray-700" />
              </div>
            )}

            <div className="text-left">
              <p className="text-sm font-medium truncate">
                {displayName}
              </p>
              <p className="text-xs text-gray-500">
                Profil anzeigen
              </p>
            </div>
          </button>

          {isLoggedIn && (
            <button
              onClick={handleLogout}
              className="mt-2 flex items-center gap-2 text-xs text-gray-500 hover:text-gray-700"
            >
              <LogOut className="h-3 w-3" />
              Logout
            </button>
          )}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <div className="h-16 flex items-center px-8 border-b border-gray-300 bg-white">
          <h2 className="text-lg font-semibold text-gray-700">
            {currentPage}
          </h2>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
