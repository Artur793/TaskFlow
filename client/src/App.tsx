// src/App.tsx
import { Routes, Route, Outlet } from 'react-router-dom';
import BaseLayout from './layout/BaseLayout';
import Homepage from './pages/Homepage';
import Projects from './pages/Projects';
import Project from './pages/Project'
import Tasks from './pages/Tasks'
import Task from './pages/Task'
// import Team from './pages/Teams'

export default function App() {
  return (
    <Routes>
      <Route
        element={
          <BaseLayout>
            <Outlet />   {/* ← Das ist der entscheidende Punkt! */}
          </BaseLayout>
        }
      >
        <Route path="/" element={<Homepage />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/project/:id" element={<Project />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/task/:id" element={<Task />} />

        {/* Später: */}
        {/* <Route path="/team" element={<Team />} /> */}
      </Route>
    </Routes>
  );
}