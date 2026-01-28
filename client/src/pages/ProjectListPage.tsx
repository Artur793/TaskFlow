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

import ProjectListForm, { type ProjectFormData } from "../components/ProjectListForm";
import DeleteProjectButton from "../components/DeleteProjectButton";
import { useColor } from "../providers/useColor";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const SORT_TITLES = ["title", "startDate", "dueDate"] as const;
type sortType = (typeof SORT_TITLES)[number];

export default function Projects() {
    const { user } = useAuth();
    const colors = useColor();

    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openProjectIds, setOpenProjectIds] = useState<Set<number>>(new Set());
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [searchTerm, setSearchTerm] = useState<string>("");
    const [sortBy, setSortBy] = useState<sortType>("title");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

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

        void loadProjects();
        const intervalId = setInterval(() => {
            void loadProjects();
        }, 5000);
        return () => clearInterval(intervalId);
    }, [user, searchTerm, sortBy, sortOrder]);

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
        if (s === "todo") return { bg: "#DBEAFE", text: "#1E40AF" };
        if (s === "in_progress") return { bg: "#FED7AA", text: "#9A3412" };
        if (s === "done") return { bg: "#D1FAE5", text: "#065F46" };
        if (s === "unsuccessful") return { bg: "#E5E7EB", text: "#1F2937" };
        return { bg: "#FEF3C7", text: "#92400E" };
    };

    const getPriorityBadge = (priority: string) => {
        const p = priority.toLowerCase();
        if (p === "high") return { bg: colors.error + "20", text: colors.error };
        if (p === "medium") return { bg: colors.warning + "20", text: colors.warning };
        if (p === "low") return { bg: colors.success + "20", text: colors.success };
        return { bg: colors.disabled, text: colors.contentText };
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
    if (isLoading)
        return (
            <div className="p-6" style={{ color: colors.contentText }}>
                Lade Projekte und Aufgaben…
            </div>
        );
    if (error)
        return (
            <div className="p-6" style={{ color: colors.error }}>
                Fehler: {error}
            </div>
        );

    return (
        <div className="space-y-8 p-6">
            <div className="flex justify-between items-start">
                <h1 className="text-3xl font-bold" style={{ color: colors.contentText }}>
                    Projekte
                </h1>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="cursor-pointer inline-block mb-4 px-5 py-3 rounded-lg shadow hover:opacity-80 transition"
                    style={{
                        backgroundColor: colors.primary,
                        color: colors.buttonText,
                    }}
                >
                    Neues Projekt erstellen
                </button>
            </div>

            <div className="flex flex-col gap-6 mb-8">
                {/* Filter- & Sortier-Zeile */}
                <div
                    className="flex flex-col sm:flex-row gap-4 flex-wrap p-4 rounded-lg shadow-sm"
                    style={{
                        backgroundColor: colors.pageBg,
                        border: `1px solid ${colors.border}`,
                    }}
                >
                    {/* SUCHFELD */}
                    <input
                        type="search"
                        placeholder="Projekte suchen..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="flex-1 rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-50"
                        style={{ border: `1px solid ${colors.border}` }}
                    />

                    {/* SORTIERELEMENTE */}
                    <div className="flex items-center gap-2">
                        <span
                            className="text-sm font-medium whitespace-nowrap"
                            style={{ color: colors.disabledText }}
                        >
                            Sortieren nach:
                        </span>

                        {/* Dropdown für Sortierfeld */}
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as sortType)}
                            className="rounded-md px-3 py-2 shadow-sm focus:outline-none cursor-pointer"
                            style={{
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.pageBg,
                            }}
                        >
                            <option value="title">Titel</option>
                            <option value="startDate">Startdatum</option>
                            <option value="dueDate">Fälligkeitsdatum</option>
                        </select>

                        {/* Button für Sortierrichtung (ASC/DESC) */}
                        <button
                            onClick={() =>
                                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                            }
                            className="p-2 rounded-md hover:opacity-80 focus:outline-none cursor-pointer hover:bg-white/15 shadow-sm transition"
                            style={{ border: `1px solid ${colors.border}` }}
                            title={sortOrder === "asc" ? "Aufsteigend" : "Absteigend"}
                        >
                            {sortOrder === "asc" ? (
                                <ArrowUp size={20} style={{ color: colors.contentText }} />
                            ) : (
                                <ArrowDown size={20} style={{ color: colors.contentText }} />
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                {projects.map((project) => (
                    <div
                        key={project.id}
                        className="rounded-lg shadow-sm hover:shadow-md transition-all duration-300 ease-in-out overflow-hidden"
                        style={{
                            backgroundColor: colors.cardBg,
                            border: `1px solid ${colors.border}`,
                            borderLeftWidth: colors.accentBorderWidth,
                            borderLeftColor: colors.primary,
                        }}
                    >
                        {/* Projekt-Header */}
                        <div
                            className="px-6 py-4 select-none transition-all duration-300"
                            style={{
                                background: `linear-gradient(135deg, ${colors.primary}${colors.gradientOpacityLight}, ${colors.primary}${colors.gradientOpacityLighter})`,
                            }}
                        >
                            <div className="flex justify-between items-start">
                                <Link to={`/project/${project.id}`} className="flex-1 pr-4">
                                    <h2
                                        className="text-lg font-semibold hover:opacity-80 transition-opacity"
                                        style={{ color: colors.contentText }}
                                    >
                                        {project.title}
                                    </h2>

                                    <div
                                        className="mt-2 text-sm"
                                        style={{ color: colors.disabledText }}
                                    >
                                        <span>
                                            Start:{" "}
                                            {new Date(project.startDate).toLocaleDateString(
                                                "de-DE",
                                            )}
                                        </span>
                                        <span className="mx-3">•</span>
                                        <span>
                                            Fällig:{" "}
                                            {new Date(project.dueDate).toLocaleDateString("de-DE")}
                                        </span>
                                        <span className="mx-3">•</span>
                                        <span>Aufgaben: {project.tasks?.length ?? 0}</span>
                                    </div>

                                    {project.description && (
                                        <p className="mt-3" style={{ color: colors.contentText }}>
                                            {project.description}
                                        </p>
                                    )}
                                </Link>

                                <div className="flex items-center gap-4">
                                    {/* Delete-Button nur für den Ersteller */}
                                    {project.createdByUserId === user?.id && (
                                        <div
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                            }}
                                        >
                                            <DeleteProjectButton
                                                projectId={project.id}
                                                projectName={project.title}
                                                onDeleteSuccess={handleProjectDeleted}
                                            />
                                        </div>
                                    )}

                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            e.preventDefault();
                                            toggleProject(project.id);
                                        }}
                                        className="cursor-pointer p-2 transition-all duration-200 hover:scale-105"
                                        style={{ color: colors.primary }}
                                    >
                                        {isOpen(project.id) ? (
                                            <ChevronUp size={28} />
                                        ) : (
                                            <ChevronDown size={28} />
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Tasks – nur sichtbar, wenn offen */}
                        {isOpen(project.id) && (
                            <div
                                className="p-6 animate-in slide-in-from-top-2"
                                style={{ borderTop: `1px solid ${colors.border}` }}
                            >
                                {project.tasks && project.tasks.length > 0 ? (
                                    <div className="space-y-4">
                                        {project.tasks.map((task) => {
                                            const statusBadge = getStatusBadge(task.status);
                                            const priorityBadge = getPriorityBadge(task.priority);
                                            return (
                                                <Link
                                                    key={task.id}
                                                    to={`/task/${task.id}`}
                                                    className="block rounded-md p-4 shadow-sm hover:shadow-md transition-all duration-300 ease-in-out hover:-translate-y-0.5"
                                                    style={{
                                                        backgroundColor: colors.cardBg,
                                                        border: `1px solid ${colors.border}`,
                                                        borderLeftWidth: colors.accentBorderWidth,
                                                        borderLeftColor: priorityBadge.text,
                                                    }}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1">
                                                            <div
                                                                className="text-lg font-medium"
                                                                style={{
                                                                    color: colors.contentText,
                                                                }}
                                                            >
                                                                {task.title}
                                                            </div>
                                                            {task.description && (
                                                                <p
                                                                    className="mt-1 text-sm"
                                                                    style={{
                                                                        color: colors.disabledText,
                                                                    }}
                                                                >
                                                                    {task.description}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-3 text-sm ml-6">
                                                            <span
                                                                className="px-3 py-1 rounded-full font-medium"
                                                                style={{
                                                                    backgroundColor: statusBadge.bg,
                                                                    color: statusBadge.text,
                                                                }}
                                                            >
                                                                {task.status.replace("_", " ")}
                                                            </span>
                                                            <span
                                                                className="px-3 py-1 rounded-full font-medium"
                                                                style={{
                                                                    backgroundColor:
                                                                        priorityBadge.bg,
                                                                    color: priorityBadge.text,
                                                                }}
                                                            >
                                                                {task.priority}
                                                            </span>
                                                            <span
                                                                style={{
                                                                    color: colors.disabledText,
                                                                }}
                                                            >
                                                                Fällig:{" "}
                                                                {new Date(
                                                                    task.dueDate,
                                                                ).toLocaleDateString("de-DE")}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="italic" style={{ color: colors.disabledText }}>
                                        Noch keine Aufgaben angelegt.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {projects.length === 0 && (
                <div className="text-center py-12" style={{ color: colors.disabledText }}>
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
