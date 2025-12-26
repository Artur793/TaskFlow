// src/pages/Project.tsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

// Interfaces passend zu deinem JSON (camelCase)
interface Task {
  id: number;
  projectId: number;
  title: string;
  status: string;
  startDate: string;
  dueDate: string;
  priority: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Project {
  id: number;
  title: string;
  description: string | null;
  startDate: string;
  dueDate: string;
  createdByUserId: number;
  createdAt: string;
  updatedAt: string;
  tasks: Task[];
}

export default function Project() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProject = async () => {
      if (!id) return;
      try {
        const response = await fetch(`/api/projects/${id}`); // oder /api/projects?id=${id} – je nach deiner Route
        if (!response.ok) throw new Error('Projekt konnte nicht geladen werden');
        const data: Project = await response.json();
        setProject(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [id]);

  if (isLoading) {
    return <div className="p-8 text-center">Lade Projekt...</div>;
  }

  if (error || !project) {
    return <div className="p-8 text-center text-red-600">Fehler: {error || 'Projekt nicht gefunden'}</div>;
  }

  // Tasks nach Status gruppieren
  const tasksByStatus = {
    todo: project.tasks.filter(t => t.status.toLowerCase() === 'todo' || t.status.toLowerCase() === 'open'),
    in_progress: project.tasks.filter(t => t.status.toLowerCase() === 'in_progress'),
    done: project.tasks.filter(t => t.status.toLowerCase() === 'done' || t.status.toLowerCase() === 'erledigt'),
  };

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-gray-900">{project.title}</h1>
        {project.description && (
          <p className="mt-4 text-lg text-gray-600 max-w-4xl">{project.description}</p>
        )}
      </div>

      {/* Projekt-Infos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Startdatum</div>
          <div className="font-semibold text-gray-900">
            {new Date(project.startDate).toLocaleDateString('de-DE')}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Fällig am</div>
          <div className="font-semibold text-gray-900">
            {new Date(project.dueDate).toLocaleDateString('de-DE')}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Anzahl Aufgaben</div>
          <div className="font-semibold text-gray-900">{project.tasks.length}</div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Offen */}
        <div className="flex flex-col gap-4 bg-gray-100 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">Offen</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.todo.length > 0 ? (
              tasksByStatus.todo.map(task => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{task.description}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className={`px-2 py-1 rounded-full ${
                      task.priority.toLowerCase() === 'high' ? 'bg-red-100 text-red-800' :
                      task.priority.toLowerCase() === 'medium' ? 'bg-orange-100 text-orange-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString('de-DE')}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">Keine offenen Aufgaben</p>
            )}
          </div>
        </div>

        {/* In Bearbeitung */}
        <div className="flex flex-col gap-4 bg-blue-50 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">In Bearbeitung</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.in_progress.length > 0 ? (
              tasksByStatus.in_progress.map(task => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{task.description}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className={`px-2 py-1 rounded-full ${
                      task.priority.toLowerCase() === 'high' ? 'bg-red-100 text-red-800' :
                      task.priority.toLowerCase() === 'medium' ? 'bg-orange-100 text-orange-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString('de-DE')}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">Keine Aufgaben in Bearbeitung</p>
            )}
          </div>
        </div>

        {/* Erledigt */}
        <div className="flex flex-col gap-4 bg-green-50 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">Erledigt</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.done.length > 0 ? (
              tasksByStatus.done.map(task => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition opacity-80"
                >
                  <h4 className="font-medium text-gray-900 line-through">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{task.description}</p>
                  )}
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">Noch nichts erledigt</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}