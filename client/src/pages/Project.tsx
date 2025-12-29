// src/pages/Project.tsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import TaskFormModal, {type TaskFormData} from '../components/TaskFormModal';
import DeleteProjectButton from '../components/DeleteProjectButton';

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
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  useEffect(() => {
    const fetchProject = async () => {
      if (!id) return;
      try {
        const response = await fetch(`/api/projects/${id}`);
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

  const handleCreateTask = async (formData: TaskFormData) => {
    if (!project) return;

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          projectId: project.id,
        }),
      });

      if (!response.ok) {
        throw new Error('Fehler beim Erstellen der Aufgabe');
      }

      const newTask = await response.json();

      // Lokalen State aktualisieren, damit die neue Task sofort erscheint
      setProject(prev => {
        if (!prev) return null;
        return {
          ...prev,
          tasks: [...(prev.tasks || []), newTask]
        };
      });

    } catch (err) {
      console.error(err);
      alert('Aufgabe konnte nicht erstellt werden.');
    }
  };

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
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-bold text-gray-900">Project</h2>
            </div>

            <div className="grid lg:grid-cols-2 lg:grid-rows-4 bg: w-3/4 ">
                <div className="text-bg text-gray-500">Status: </div>
                <div className="text-bg font-semibold text-gray-900">In Bearbeitung</div>
                <div className="text-bg text-gray-500">Zugewiesen an:</div>
                <div className="text-bg font-semibold text-gray-900">Anna</div>
                <div className="text-bg text-gray-500">Fällig am:</div>
                <div className="text-bg font-semibold text-gray-900">10.12.2025</div>
                <div className="text-bg text-gray-500">Prorität</div>
                <div className="text-bg font-semibold text-gray-900">Hoch</div>
            </div>  



            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">Offen</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 4
                    </div>
                </div>
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">In Bearbeitung</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                </div>
                <div className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow">
                    <h3 className="text-lg font-semibold text-gray-900">Erledigt</h3>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 1
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 2
                    </div>
                    <div className="rounded-lg bg-gray-100 p-5 shadow">
                        Aufgabe 3
                    </div>
                </div>
            </div>
        </div>
    )
}