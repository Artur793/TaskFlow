// src/App.tsx
import { Routes, Route, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import BaseLayout from "./layout/BaseLayout";
import Homepage from "./pages/Homepage";
import Projects from "./pages/ProjectListPage";
import Project from "./pages/Project";
import Tasks from "./pages/Tasks";
import Task from "./pages/Task";
import LoginPage from "./pages/LoginPage";
import Team from "./pages/Team";
import ProfilePage from "./pages/ProfilePage";
import ProjectCalendarPage from "./pages/ProjectCalendar.tsx";
import MessagesPage from "./pages/MessagesPage";
import NotificationsPage from "./pages/NotificationsPage";
import { NotificationProvider } from "./providers/NotificationProvider";

// 1. Eine Komponente zum Schutz von Routen
const ProtectedRoute = () => {
    const { isLoggedIn, isLoading, isAuthReady } = useAuth();

    if (!isAuthReady) {
        return null;
    }

    if (isLoading) return <div>Loading...</div>;
    // Wenn eingeloggt, zeige die untergeordneten Routen im BaseLayout an.
    // Wenn nicht, leite zur Login-Seite weiter.
    return isLoggedIn ? (
        <NotificationProvider>
            <BaseLayout>
                <Outlet />
            </BaseLayout>
        </NotificationProvider>
    ) : (
        <Navigate to="/auth/login" replace />
    );
};

export default function App() {
    return (
        <Routes>
            {/* Öffentliche Route für die Login-Seite */}
            <Route path="/auth/login" element={<LoginPage />} />

            {/* Geschützte Routen werden hier gruppiert */}
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<Homepage />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/project/:id" element={<Project />} />
                <Route path="/project/:id/calendar" element={<ProjectCalendarPage />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/task/:id" element={<Task />} />
                <Route path="/team" element={<Team />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/messages" element={<MessagesPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* Fallback-Route: Leitet alles andere zur Startseite (wenn eingeloggt) oder Login weiter */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
