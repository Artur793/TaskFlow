// src/components/BaseLayout.tsx
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Home, FolderOpen, CheckSquare, Users, LogOut, User } from "lucide-react";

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
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-900">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-center border-b border-gray-800">
            <h1 className="text-2xl font-bold text-white">Taskflow</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-4 py-6">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`
                    relative flex items-center gap-3 rounded-lg px-4 py-3
                    text-sm font-medium transition-colors
                    ${isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    }
                  `}
                >
                  {/* Active indicator bar */}
                  {isActive && (
                    <span className="absolute left-0 top-0 h-full w-1 rounded-r bg-white/70" />
                  )}

                  <Icon className="h-5 w-5 shrink-0" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User + Logout */}
          <div className="border-t border-gray-800 p-4">
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="
                flex w-full items-center gap-3 rounded-xl p-2
                text-left transition hover:bg-gray-800 cursor-pointer
              "
            >
              {avatarUrl ? (
                <img
                  className="h-10 w-10 rounded-full object-cover"
                  src={avatarUrl}
                  alt={displayName}
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-600">
                  <User className="h-6 w-6 text-white" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {displayName}
                </p>
              </div>
            </button>

            {isLoggedIn && (
              <button
                onClick={handleLogout}
                className="
                  mt-4 flex w-full items-center gap-3 rounded-lg px-4 py-3
                  text-sm font-medium text-gray-300
                  hover:bg-gray-800 hover:text-white transition-colors cursor-pointer
                "
              >
                <LogOut className="h-5 w-5" />
                Logout
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64 flex flex-1 flex-col bg-gray-50">
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}