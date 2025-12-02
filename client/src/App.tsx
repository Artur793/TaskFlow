// src/App.tsx
import { Routes, Route, Outlet } from 'react-router-dom';
import BaseLayout from './layout/BaseLayout';
import Homepage from './pages/Homepage';
// import Projects from './pages/Projects';
// import Tasks from './pages/Tasks';
// import Team from './pages/Team';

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
        {/* Später: */}
        {/* <Route path="/projects" element={<Projects />} /> */}
        {/* <Route path="/tasks" element={<Tasks />} /> */}
        {/* <Route path="/team" element={<Team />} /> */}
      </Route>
    </Routes>
  );
}