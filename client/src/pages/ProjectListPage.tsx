// src/pages/Projects.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import {
  getMyProjects,
  createProject,
  type Project,
} from "../api/projects.api";

import ProjectListForm, {
  type ProjectFormData,
} from "../components/ProjectListForm";
import DeleteProjectButton from "../components/DeleteProjectButton";

export default function Projects() {
  const { user } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openProjectIds, setOpenProjectIds] = useState<Set<number>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ---------------------------------
  // LOAD PROJECTS (inkl. Tasks)
  // ---------------------------------
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await getMyProjects();
        setProjects(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unbekannter Fehler");
      } finally {
        setIsLoading(false);
      }
    };

    loadProjects();
  }, []);

  // ---------------------------------
  // UI HELPERS
  // ---------------------------------
  const toggleProject = (projectId: number) => {
    setOpenProjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const isOpen = (projectId: number) => openProjectIds.has(projectId);

  // ---------------------------------
  // CREATE PROJECT
  // ---------------------------------
  const handleCreateProject = async (formData: ProjectFormData) => {
    if (!user) {
      alert("Du musst eingeloggt sein.");
      return;
    }

    try {
      const newProject = await createProject({
        ...formData,
        createdByUserId: user.id,
      });

      // Wichtig: leeres tasks[] anhängen
      setProjects((prev) => [{ ...newProject, tasks: [] }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Projekt konnte nicht erstellt werden.");
    }
  };

  const handleProjectDeleted = (deletedId: number) => {
    setProjects((prev) => prev.filter((p) => p.id !== deletedId));
  };

  // ---------------------------------
  // STATES
  // ---------------------------------
  if (isLoading) return <div className="p-6">Lade Projekte und Aufgaben…</div>;
  if (error) return <div className="p-6 text-red-600">Fehler: {error}</div>;

  // ---------------------------------
  // RENDER
  // ---------------------------------
  return (
      <div className="space-y-8 p-6">
        <div className="flex justify-between items-start">
          <h1 className="text-4xl font-bold text-gray-900">Projekte</h1>

          <button
              onClick={() => setIsModalOpen(true)}
              className="cursor-pointer inline-block mb-4 px-5 py-3 bg-gray-800 text-white rounded-lg shadow hover:bg-gray-600 transition"
          >
            Neues Projekt erstellen
          </button>
        </div>

        <div className="space-y-6">
          {projects.map((project) => (
              <div
                  key={project.id}
                  className="bg-white rounded-xl shadow-lg overflow-hidden"
              >
                {/* PROJECT HEADER */}
                <div
                    className="bg-indigo-50 px-6 py-5 cursor-pointer select-none transition"
                    onClick={() => toggleProject(project.id)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 pr-4">
                      <h2 className="text-2xl font-bold text-gray-900 hover:underline">
                        <Link
                            to={`/project/${project.id}`}
                            onClick={(e) => e.stopPropagation()}
                        >
                          {project.title}
                        </Link>
                      </h2>

                      <div className="mt-2 text-sm text-gray-600">
                    <span>
                      Start:{" "}
                      {new Date(project.startDate).toLocaleDateString("de-DE")}
                    </span>
                        <span className="mx-3">•</span>
                        <span>
                      Fällig:{" "}
                          {new Date(project.dueDate).toLocaleDateString("de-DE")}
                    </span>
                        <span className="mx-3">•</span>
                        <span>
                      Aufgaben: {project.tasks?.length ?? 0}
                    </span>
                      </div>

                      {project.description && (
                          <p className="mt-3 text-gray-700">
                            {project.description}
                          </p>
                      )}
                    </div>

                    {/* ACTIONS */}
                    <div className="flex items-center gap-4">
                      <DeleteProjectButton
                          projectId={project.id}
                          projectName={project.title}
                          onDeleteSuccess={handleProjectDeleted}
                      />

                      <div className="text-indigo-600">
                        {isOpen(project.id) ? (
                            <ChevronUp size={28} />
                        ) : (
                            <ChevronDown size={28} />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* TASKS */}
                {isOpen(project.id) && (
                    <div className="p-6 border-t border-gray-200 animate-in slide-in-from-top-2">
                      {project.tasks && project.tasks.length > 0 ? (
                          <div className="space-y-4">
                            {project.tasks.map((task) => (
                                <div
                                    key={task.id}
                                    className="border border-gray-200 rounded-lg p-4 bg-gray-50 hover:shadow-md transition"
                                >
                                  <Link
                                      to={`/task/${task.id}`}
                                      className="text-lg font-medium text-gray-900 hover:text-indigo-700"
                                  >
                                    {task.title}
                                  </Link>
                                </div>
                            ))}
                          </div>
                      ) : (
                          <p className="text-gray-500 italic">
                            Noch keine Aufgaben angelegt.
                          </p>
                      )}
                    </div>
                )}
              </div>
          ))}
        </div>

        {projects.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              Keine Projekte vorhanden.
            </div>
        )}

        <ProjectListForm
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSubmit={handleCreateProject}
        />
      </div>
  );
}
