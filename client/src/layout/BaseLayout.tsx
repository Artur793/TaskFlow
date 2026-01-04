// src/components/BaseLayout.tsx
import type { ReactNode } from 'react';
<<<<<<< HEAD
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
=======
import { Link, useLocation, useNavigate } from 'react-router-dom';
>>>>>>> 1fb0ac9ac1fa80c44ad6373967d0d387e31e6082
import { useAuth } from '../hooks/useAuth';
import { Modal} from '../components/MemberModal';
import {
  Home,
  FolderOpen,
  CheckSquare,
  Users,
  LogOut,
  User,
} from 'lucide-react';

interface BaseLayoutProps {
    children: ReactNode;
}

const navigation = [
  { name: 'Homepage', href: '/', icon: Home },
  { name: 'Projekte', href: '/projects', icon: FolderOpen },
  { name: 'Aufgaben', href: '/tasks', icon: CheckSquare },
  { name: 'Team', href: '/team', icon: Users },
];

export default function BaseLayout({ children }: BaseLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate()

  const { user, actions, isLoggedIn } = useAuth();
  const [ openProfile, setOpenProfile ] = useState<boolean>(false);

  const displayName = user
      ? `${user.firstName} ${user.lastName}`.trim()
      : "Guest";

  const avatarUrl = user?.imageUrl ?? null;
  const handleLogout = async () => {
    // Logout-Logik hier einfügen
    try {
      await actions.logout();
      // Navigation wird vom AuthProvider übernommen
    } catch (err) {
      // 2. Fehler im Zustand speichern, damit er angezeigt werden kann
      console.error("Login fehlgeschlagen:", err);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-900">
        <div className="flex h-full flex-col">
          {/* Logo / Titel oben */}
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
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User + Logout unten */}

          <div className="border-t border-gray-800 p-4">
            <button
                type="button"
                onClick={() => navigate("/profile")}
                className="flex w-full items-center gap-3 text-left"
            >
              <div className="shrink-0">
                {avatarUrl ? (
                    <img
                        className="h-10 w-10 rounded-full object-cover"
                        src={avatarUrl}
                        alt={displayName}
                    />
                ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-600">
                      <User className="h-6 w-6 text-white"/>
                    </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {displayName}
                </p>
              </div>
            </button>

            {isLoggedIn && (
                <button
                    onClick={handleLogout}
                    className="mt-4 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
                >
                  <LogOut className="h-5 w-5"/>
                  Logout
                </button>
            )}
          </div>
        </div>
      </div>

      {/* Hauptinhalt */}
      <div className="flex flex-1 flex-col ml-64">
        <main className="flex-1 overflow-y-auto bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
      <Modal open={openProfile} onClose={() => {setOpenProfile(false)}} title={user ? `${user.firstName} ${user.lastName}` : 'Profile'}>
        {user ? (
          <>
            <p>Email: {user.email}</p>
            <p>Phone: {user.phoneNumber ?? "—"}</p>
          </>
        ) : (
          <p>Loading...</p>
        )}
      </Modal>
    </div>
  );
}