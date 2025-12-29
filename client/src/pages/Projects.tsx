// src/pages/Projects.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";

import { getProjects } from "../api/projects.api";
import type { Project } from "../api/projects.api";
import { getTasksByProject } from "../api/tasks.api";
import type { Task } from "../api/tasks.api";

export default function Projects() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [tasksByProject, setTasksByProject] = useState<Record<number, Task[]>>(
        {}
    );
    const [openProjectIds, setOpenProjectIds] = useState<Set<number>>(new Set());

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Projekte laden (einmal)
    useEffect(() => {
        async function loadProjects() {
            try {
                const data = await getProjects();
                setProjects(data);
            } catch (e) {
                setError("Projekte konnten nicht geladen werden");
                console.error(e);
            } finally {
                setIsLoading(false);
            }
        }

        loadProjects();
    }, []);

    // Projekt öffnen/schließen + Tasks lazy laden
    const toggleProject = async (projectId: number) => {
        setOpenProjectIds((prev) => {
            const next = new Set(prev);
            next.has(projectId) ? next.delete(projectId) : next.add(projectId);
            return next;
        });

        // Tasks nur einmal laden
        if (!tasksByProject[projectId]) {
            try {
                const tasks = await getTasksByProject(projectId);
                setTasksByProject((prev) => ({
                    ...prev,
                    [projectId]: tasks,
                }));
            } catch (e) {
                console.error("Tasks konnten nicht geladen werden", e);
            }
        }
    };

    // Badge-Helfer
    const getStatusBadge = (status: Task["status"]) => {
        if (status === "in_progress") return "bg-blue-100 text-blue-800";
        if (status === "done") return "bg-green-100 text-green-800";
        return "bg-gray-100 text-gray-800";
    };

    const getPriorityBadge = (priority: Task["priority"]) => {
        if (priority === "high") return "bg-red-100 text-red-800";
        if (priority === "medium") return "bg-orange-100 text-orange-800";
        return "bg-green-100 text-green-800";
    };

    if (isLoading) return <div className="p-6">Lade Projekte…</div>;
    if (error) return <div className="p-6 text-red-600">{error}</div>;

    return (
        <div className="space-y-8 p-6">
            <h1 className="text-3xl font-bold text-gray-900">Projekte</h1>

            {projects.map((project) => {
                const isOpen = openProjectIds.has(project.id);
                const tasks = tasksByProject[project.id] ?? [];

                return (
                    <div
                        key={project.id}
                        className="bg-white rounded-xl shadow-lg overflow-hidden"
                    >
                        {/* Projekt-Header */}
                        <div
                            className="bg-indigo-50 px-6 py-5 cursor-pointer"
                            onClick={() => toggleProject(project.id)}
                        >
                            <div className="flex justify-between items-start">
                                <div className="flex-1 pr-4">
                                    <h2 className="text-2xl font-bold text-gray-900">
                                        <Link
                                            to={`/project/${project.id}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="hover:underline"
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
                                        <span>Aufgaben: {tasks.length}</span>
                                    </div>

                                    {project.description && (
                                        <p className="mt-3 text-gray-700">
                                            {project.description}
                                        </p>
                                    )}
                                </div>

                                {isOpen ? <ChevronUp size={28} /> : <ChevronDown size={28} />}
                            </div>
                        </div>

                        {/* Tasks */}
                        {isOpen && (
                            <div className="p-6 border-t border-gray-200 space-y-4">
                                {tasks.length > 0 ? (
                                    tasks.map((task) => (
                                        <div
                                            key={task.id}
                                            className="border rounded-lg p-4 bg-gray-50"
                                        >
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <Link
                                                        to={`/task/${task.id}`}
                                                        className="text-lg font-medium hover:text-indigo-700"
                                                    >
                                                        {task.title}
                                                    </Link>
                                                    {task.description && (
                                                        <p className="text-sm text-gray-600 mt-1">
                                                            {task.description}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex gap-3 text-sm items-center">
                          <span
                              className={`px-3 py-1 rounded-full ${getStatusBadge(
                                  task.status
                              )}`}
                          >
                            {task.status.replace("_", " ")}
                          </span>
                                                    <span
                                                        className={`px-3 py-1 rounded-full ${getPriorityBadge(
                                                            task.priority
                                                        )}`}
                                                    >
                            {task.priority}
                          </span>
                                                    <span className="text-gray-600">
                            {new Date(task.dueDate).toLocaleDateString("de-DE")}
                          </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="italic text-gray-500">
                                        Noch keine Aufgaben angelegt.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}

            {projects.length === 0 && (
                <p className="text-center text-gray-500">Keine Projekte vorhanden.</p>
            )}
        </div>
    );
}
