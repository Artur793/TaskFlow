// src/pages/Project.tsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import TaskFormModal, { type TaskFormData } from "../components/TaskFormModal";
import DeleteProjectButton from "../components/DeleteProjectButton";

import { getProjectById, type Project } from "../api/projects.api";
import { createTask, type Task } from "../api/tasks.api";
import { useNavigate } from "react-router-dom";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const navigate = useNavigate();

  // -----------------------------
  // Load project
  // -----------------------------
  useEffect(() => {
    if (!id) return;

    const loadProject = async () => {
      try {
        const data = await getProjectById(Number(id));
        setProject(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Projekt konnte nicht geladen werden");
      } finally {
        setIsLoading(false);
      }
    };

    loadProject();
  }, [id]);

  // -----------------------------
  // Create task
  // -----------------------------
  const handleCreateTask = async (formData: TaskFormData) => {
    if (!project) return;

    try {
      const newTask = await createTask({
        ...formData,
        projectId: project.id,
      });

      setProject((prev) =>
        prev ? { ...prev, tasks: [...(prev.tasks ?? []), newTask] } : prev
      );

      setIsTaskModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Aufgabe konnte nicht erstellt werden.");
    }
  };

  // -----------------------------
  // UI states
  // -----------------------------
  if (isLoading) {
    return <div className="p-8 text-center">Lade Projekt…</div>;
  }

  if (error || !project) {
    return (
      <div className="p-8 text-center text-red-600">
        Fehler: {error ?? "Projekt nicht gefunden"}
      </div>
    );
  }

  // -----------------------------
  // Task grouping
  // -----------------------------
  const tasks = project.tasks ?? [];

  const tasksByStatus: Record<"todo" | "in_progress" | "done", Task[]> = {
    todo: tasks.filter((t) => t.status === "todo"),
    in_progress: tasks.filter((t) => t.status === "in_progress"),
    done: tasks.filter((t) => t.status === "done"),
  };

  // -----------------------------
  // Render
  // -----------------------------
  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
          {project.description && (
            <p className="text-gray-600 text-lg">{project.description}</p>
          )}
        </div>

        {/* Buttons nur für den Ersteller */}
        {user?.id === project.createdByUserId && (
          <div className="flex gap-3">
            <DeleteProjectButton
              projectId={project.id}
              projectName={project.title}
              redirectAfterDelete={true}
            />

            <button
              onClick={() => setIsTaskModalOpen(true)}
              className="cursor-pointer px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-600 transition shadow-sm"
            >
              Neue Aufgabe erstellen
            </button>
          </div>
        )}
      </div>

      {/* Projekt-Infos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Startdatum</div>
          <div className="font-semibold text-gray-900">
            {new Date(project.startDate).toLocaleDateString("de-DE")}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Fällig am</div>
          <div className="font-semibold text-gray-900">
            {new Date(project.dueDate).toLocaleDateString("de-DE")}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-5">
          <div className="text-sm text-gray-500">Anzahl Aufgaben</div>
          <div className="font-semibold text-gray-900">
            {project.tasks?.length ?? 0}
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Offen */}
        <div className="flex flex-col gap-4 bg-gray-100 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">Offen</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.todo.length > 0 ? (
              tasksByStatus.todo.map((task) => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span
                      className={`px-2 py-1 rounded-full font-medium ${
                        task.priority === "high"
                          ? "bg-red-100 text-red-800"
                          : task.priority === "medium"
                          ? "bg-orange-100 text-orange-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString("de-DE")}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">
                Keine offenen Aufgaben
              </p>
            )}
          </div>
        </div>

        {/* In Bearbeitung */}
        <div className="flex flex-col gap-4 bg-blue-50 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">In Bearbeitung</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.in_progress.length > 0 ? (
              tasksByStatus.in_progress.map((task) => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span
                      className={`px-2 py-1 rounded-full font-medium ${
                        task.priority === "high"
                          ? "bg-red-100 text-red-800"
                          : task.priority === "medium"
                          ? "bg-orange-100 text-orange-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="text-gray-500">
                      {new Date(task.dueDate).toLocaleDateString("de-DE")}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">
                Keine Aufgaben in Bearbeitung
              </p>
            )}
          </div>
        </div>

        {/* Erledigt */}
        <div className="flex flex-col gap-4 bg-green-50 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900">Erledigt</h3>
          <div className="space-y-3 min-h-32">
            {tasksByStatus.done.length > 0 ? (
              tasksByStatus.done.map((task) => (
                <Link
                  key={task.id}
                  to={`/task/${task.id}`}
                  className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium text-gray-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                </Link>
              ))
            ) : (
              <p className="text-gray-400 italic text-center py-8">
                Noch nichts erledigt
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modal zum Erstellen einer neuen Aufgabe */}
      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        projectStartDate={project.startDate}
        projectDueDate={project.dueDate}
      />
    </div>
  );
}