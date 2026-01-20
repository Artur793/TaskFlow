// src/pages/Projects.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, ArrowUp, ArrowDown } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import {
  getMyProjects,
  createProject,
  type Project,
  type ProjectFilter,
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

  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<'title' | 'startDate' | 'dueDate'>('title');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // ---------------------------------
  // LOAD PROJECTS (inkl. Tasks)
  // ---------------------------------
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    async function loadProjects() {
      try {
        const filter: ProjectFilter = {
          search: searchTerm,
          sortBy,
          sortOrder,
        };
        const [projectsData] = await Promise.all([getMyProjects(filter)]);
        setProjects(projectsData);
      } catch (err) {
        console.error(err);
        setError("Projekte konnten nicht geladen werden");
      } finally {
        setIsLoading(false);
      }
    }

    loadProjects();
  }, [ user, searchTerm, sortBy, sortOrder]);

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

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "todo") return "bg-blue-100 text-blue-800 border-blue-200";
    if (s === "in_progress") return "bg-orange-100 text-orange-800 border-orange-200";
    if (s === "done") return "bg-green-100 text-green-800 border-green-200";
    if (s === "unsuccessful") return "bg-gray-200 text-gray-800 border-gray-300";
    return "bg-yellow-100 text-yellow-800";
  };

  const getPriorityBadge = (priority: string) => {
    const p = priority.toLowerCase();
    if (p === "high") return "bg-red-100 text-red-800";
    if (p === "medium") return "bg-orange-100 text-orange-800";
    if (p === "low") return "bg-green-100 text-green-800";
    return "bg-gray-100 text-gray-800";
  };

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
  // RENDER
  // ---------------------------------
  if (isLoading) return <div className="p-6">Lade Projekte und Aufgaben…</div>;
  if (error) return <div className="p-6 text-red-600">Fehler: {error}</div>;

  return (
    <div className="space-y-8 p-6">
      <div className="flex justify-between items-start">
        <h1 className="text-4xl font-bold text-gray-900">Projekte</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="cursor-pointer inline-block mb-4 px-5 py-3 bg-[#00565a] rounded-lg hover:hover:bg-[#004144] text-white rounded-lg shadow  transition"
        >
          Neues Projekt erstellen
        </button>
      </div>

      <div className="flex flex-col gap-6 mb-8">
        {/* Filter- & Sortier-Zeile */}
        <div className="flex flex-col sm:flex-row gap-4 flex-wrap bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          
          {/* SUCHFELD */}
          <input
            type="search"
            placeholder="Projekte suchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 rounded-md border border-gray-300 px-4 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none min-w-[200px]"
          />

          {/* SORTIERELEMENTE */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 font-medium whitespace-nowrap">Sortieren nach:</span>
            
            {/* Dropdown für Sortierfeld */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none bg-white cursor-pointer"
            >
              <option value="title">Titel</option>
              <option value="startDate">Startdatum</option>
              <option value="dueDate">Fälligkeitsdatum</option>
            </select>

            {/* Button für Sortierrichtung (ASC/DESC) */}
            <button
              onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="p-2 border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              title={sortOrder === 'asc' ? "Aufsteigend" : "Absteigend"}
            >
              {sortOrder === 'asc' ? <ArrowUp size={20} className="text-gray-600" /> : <ArrowDown size={20} className="text-gray-600" />}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {projects.map((project) => (
          <div key={project.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Projekt-Header */}
            <div
              className="bg-indigo-50 px-6 py-5 cursor-pointer select-none hover:from-indigo-100 hover:to-purple-100 transition"
              onClick={() => toggleProject(project.id)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1 pr-4">
                  <h2 className="text-2xl font-bold text-gray-900 hover:text-indigo-900">
                    <Link
                      to={`/project/${project.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {project.title}
                    </Link>
                  </h2>

                  <div className="mt-2 text-sm text-gray-600">
                    <span>Start: {new Date(project.startDate).toLocaleDateString("de-DE")}</span>
                    <span className="mx-3">•</span>
                    <span>Fällig: {new Date(project.dueDate).toLocaleDateString("de-DE")}</span>
                    <span className="mx-3">•</span>
                    <span>Aufgaben: {project.tasks?.length ?? 0}</span>
                  </div>

                  {project.description && (
                    <p className="mt-3 text-gray-700">{project.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {/* Delete-Button nur für den Ersteller */}
                  {project.createdByUserId === user?.id && (
                    <DeleteProjectButton
                      projectId={project.id}
                      projectName={project.title}
                      onDeleteSuccess={handleProjectDeleted}
                    />
                  )}

                  <div className="text-indigo-600">
                    {isOpen(project.id) ? <ChevronUp size={28} /> : <ChevronDown size={28} />}
                  </div>
                </div>
              </div>
            </div>

            {/* Tasks – nur sichtbar, wenn offen */}
            {isOpen(project.id) && (
              <div className="p-6 border-t border-gray-200 animate-in slide-in-from-top-2">
                {project.tasks && project.tasks.length > 0 ? (
                  <div className="space-y-4">
                    {project.tasks.map((task) => (
                      <div
                        key={task.id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-gray-50"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <Link
                              to={`/task/${task.id}`}
                              className="text-lg font-medium text-gray-900 hover:text-indigo-700"
                            >
                              {task.title}
                            </Link>
                            {task.description && (
                              <p className="mt-1 text-sm text-gray-600">{task.description}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-sm ml-6">
                            <span
                              className={`px-3 py-1 rounded-full font-medium ${getStatusBadge(task.status)}`}
                            >
                              {task.status.replace("_", " ")}
                            </span>
                            <span
                              className={`px-3 py-1 rounded-full font-medium ${getPriorityBadge(task.priority)}`}
                            >
                              {task.priority}
                            </span>
                            <span className="text-gray-600">
                              Fällig: {new Date(task.dueDate).toLocaleDateString("de-DE")}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">Noch keine Aufgaben angelegt.</p>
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