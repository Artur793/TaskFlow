// src/App.tsx
import { Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './providers/AuthProvider';
import BaseLayout from './layout/BaseLayout';
import Homepage from './pages/Homepage';
import Projects from './pages/Projects';
import Project from './pages/Project'
import Tasks from './pages/Tasks'
import Task from './pages/Task'
// import Team from './pages/Teams'
import LoginPage from './pages/LoginPage';

export default function App() {
  return (

    <AuthProvider>
      <Routes>
        {/* Route für die Login-Seite (ohne BaseLayout) */}
        <Route path="/auth/login" element={<LoginPage />} />
        <Route
          element={
            <BaseLayout>
              <Outlet />   {/* ← Das ist der entscheidende Punkt! */}
            </BaseLayout>
          }
        >
          <Route path="/" element={<Homepage />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/tasks" element={<Tasks />} />

          {/* Später: */}
          {/* <Route path="/team" element={<Team />} /> */}
        </Route>
      </Routes>
    </AuthProvider>
  );
}