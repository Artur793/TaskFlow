// src/pages/Project.tsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import TaskFormModal, { type TaskFormData } from "../components/TaskFormModal";
import DeleteProjectButton from "../components/DeleteProjectButton";

import {
  getProjectById,
  type Project,
} from "../api/projects.api";
import {
  createTask,
  type Task,
} from "../api/tasks.api";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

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

      setProject(prev =>
          prev
              ? { ...prev, tasks: [...(prev.tasks ?? []), newTask] }
              : prev,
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
    todo: tasks.filter(
        t => t.status === "todo"
    ),
    in_progress: tasks.filter(t => t.status === "in_progress"),
    done: tasks.filter(
        t => t.status === "done" ,
    ),
  };

  // -----------------------------
  // Render
  // -----------------------------
  return (
      <div className="space-y-8 p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
            {project.description && (
                <p className="text-gray-600 mt-2">{project.description}</p>
            )}
          </div>

          <div className="flex gap-3">
            <DeleteProjectButton
                projectId={project.id}
                projectName={project.title}
                redirectAfterDelete
            />

            <button
                onClick={() => setIsTaskModalOpen(true)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-600 transition"
            >
              Neue Aufgabe
            </button>
          </div>
        </div>

        {/* Project info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <InfoCard label="Startdatum" value={project.startDate} />
          <InfoCard label="Fällig am" value={project.dueDate} />
          <InfoCard
              label="Aufgaben"
              value={String(project.tasks?.length ?? 0)}
          />
        </div>

        {/* Kanban */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <KanbanColumn title="Offen" tasks={tasksByStatus.todo} />
          <KanbanColumn title="In Bearbeitung" tasks={tasksByStatus.in_progress} />
          <KanbanColumn title="Erledigt" tasks={tasksByStatus.done} />
        </div>

        <TaskFormModal
            isOpen={isTaskModalOpen}
            onClose={() => setIsTaskModalOpen(false)}
            onSubmit={handleCreateTask}
        />
      </div>
  );
}

// --------------------------------
// Helper components
// --------------------------------

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
      <div className="bg-white rounded-lg shadow p-5">
        <div className="text-sm text-gray-500">{label}</div>
        <div className="font-semibold text-gray-900">
          {new Date(value).toLocaleDateString("de-DE")}
        </div>
      </div>
  );
}

function KanbanColumn({
                        title,
                        tasks,
                      }: {
  title: string;
  tasks: Task[];
}) {
  return (
      <div className="bg-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="text-xl font-semibold">{title}</h3>

        {tasks.length === 0 ? (
            <p className="text-gray-400 italic text-center py-6">
              Keine Aufgaben
            </p>
        ) : (
            tasks.map(task => (
                <Link
                    key={task.id}
                    to={`/task/${task.id}`}
                    className="block bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                >
                  <h4 className="font-medium">{task.title}</h4>
                  {task.description && (
                      <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                        {task.description}
                      </p>
                  )}
                </Link>
            ))
        )}
      </div>
  );
}
