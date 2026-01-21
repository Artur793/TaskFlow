// src/pages/Tasks.tsx
import { useEffect, useState, useMemo, useContext } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getTasksForUser } from "../api/tasks.api";
import { getMyProjects, type Project } from "../api/projects.api";
import type { Task, Filter } from "../api/tasks.api";
import { ColorContext } from "../providers/colorContext";

export default function Tasks() {
    const { user } = useAuth();
    const colors = useContext(ColorContext);

    const [tasks, setTasks] = useState<Task[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [filterStatus, setFilterStatus] = useState<
        "all" | "todo" | "in_progress" | "done" | "unsuccessful"
    >("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [filterProjectTitle, setFilterProjectTitle] = useState("");

    // -----------------------------
    // LOAD DATA
    // -----------------------------
    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }
        const UserId = user.id;
        async function loadData() {
            try {
                const filter: Filter = {};
                const [tasksData, projectsData] = await Promise.all([
                    getTasksForUser(UserId, filter),
                    getMyProjects(),
                ]);

                setTasks(tasksData);
                setProjects(projectsData);
            } catch (err) {
                console.error("Error loading tasks:", err);
                setError("Aufgaben konnten nicht geladen werden");
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [user]);

    // -----------------------------
    // PROJECT MAP (id → title)
    // -----------------------------
    const projectTitleById = useMemo(() => {
        const map = new Map<number, string>();
        projects.forEach((p) => map.set(p.id, p.title));
        return map;
    }, [projects]);

    // -----------------------------
    // FILTER
    // -----------------------------
    const filteredTasks = tasks.filter((task) => {
        const statusMatch = filterStatus === "all" || task.status === filterStatus;

        const searchMatch = (task.title ?? "").toLowerCase().includes(searchTerm.toLowerCase());

        const projectMatch = (projectTitleById.get(task.projectId) ?? "")
            .toLowerCase()
            .includes(filterProjectTitle.toLowerCase());

        return statusMatch && searchMatch && projectMatch;
    });

    // -----------------------------
    // UI STATES
    // -----------------------------
    if (loading)
        return (
            <div className="p-8" style={{ color: colors.contentText }}>
                Lade Aufgaben…
            </div>
        );
    if (error)
        return (
            <div className="p-8" style={{ color: colors.error }}>
                {error}
            </div>
        );

    return (
        <div className="space-y-8 p-6">
            <h1 className="text-3xl font-bold" style={{ color: colors.contentText }}>
                Meine Aufgaben
            </h1>

            {/* Filter */}
            <div className="flex flex-col md:flex-row gap-4">
                <select
                    value={filterStatus}
                    onChange={(e) =>
                        setFilterStatus(e.target.value as typeof filterStatus)
                    }
                    className="border text-gray-400 border-gray-300 rounded px-4 py-2 md:ml-auto apperance-none focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none"
                >
                    <option value="all">Alle Status</option>
                    <option value="todo">Offen</option>
                    <option value="in_progress">In Bearbeitung</option>
                    <option value="done">Erledigt</option>
                    <option value="unsuccessful">Unvollständig</option>
                </select>

                <input
                    type="search"
                    placeholder="Aufgaben suchen…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-[200px]"
                    style={{ border: `1px solid ${colors.border}` }}
                />

                {/* PROJEKT TITEL SUCHEN */}
                <input
                    type="search"
                    placeholder="Projekt-Titel suchen…"
                    value={filterProjectTitle}
                    onChange={(e) => setFilterProjectTitle(e.target.value)}
                    className="flex-1 rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-[200px]"
                    style={{ border: `1px solid ${colors.border}` }}
                />

                {/* STATUS FILTER */}
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                    className="rounded-md px-4 py-2 shadow-sm focus:outline-none cursor-pointer min-w-[180px]"
                    style={{
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.inputBg,
                        color: colors.contentText,
                    }}
                >
                    <option value="all">Alle Status</option>
                    <option value="todo">Offen</option>
                    <option value="in_progress">In Bearbeitung</option>
                    <option value="done">Erledigt</option>
                </select>
            </div>

            {/* Task-Liste */}
            {filteredTasks.length > 0 ? (
                <div className="space-y-4">
                    {filteredTasks.map((task) => {
                        const statusBadge =
                            task.status === "in_progress"
                                ? { bg: colors.info + colors.badgeBgOpacity, text: colors.info }
                                : task.status === "done"
                                  ? {
                                        bg: colors.success + colors.badgeBgOpacity,
                                        text: colors.success,
                                    }
                                  : { bg: colors.disabled, text: colors.contentText };

                        const priorityBadge =
                            task.priority === "high"
                                ? { bg: colors.error + colors.badgeBgOpacity, text: colors.error }
                                : task.priority === "medium"
                                  ? {
                                        bg: colors.warning + colors.badgeBgOpacity,
                                        text: colors.warning,
                                    }
                                  : {
                                        bg: colors.success + colors.badgeBgOpacity,
                                        text: colors.success,
                                    };

                        return (
                            <div
                                key={task.id}
                                className="group rounded-lg p-5 transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-xl"
                                style={{
                                    border: `1px solid ${colors.border}`,
                                    borderLeftWidth: colors.accentBorderWidth,
                                    borderLeftColor: priorityBadge.text,
                                    backgroundColor: colors.cardBg,
                                }}
                            >
                                <div className="flex justify-between items-start gap-6">
                                    {/* LEFT */}
                                    <div className="flex-1">
                                        <Link
                                            to={`/task/${task.id}`}
                                            className="text-lg font-semibold transition-colors duration-300 hover:opacity-75"
                                            style={{ color: colors.contentText }}
                                        >
                                            {task.title}
                                        </Link>

                                        {task.description && (
                                            <p
                                                className="mt-1 text-sm line-clamp-2"
                                                style={{ color: colors.disabledText }}
                                            >
                                                {task.description}
                                            </p>
                                        )}

                                        <div
                                            className="mt-2 text-sm"
                                            style={{ color: colors.disabledText }}
                                        >
                                            Projekt:{" "}
                                            <span className="font-medium hover:underline">
                                                <Link to={`/project/${task.projectId}`}>{projectTitleById.get(task.projectId) ?? "*"}</Link>
                                            </span>
                                        </div>
                                    </div>

                                    {/* RIGHT – BADGES */}
                                    <div className="flex flex-wrap items-center gap-3 text-sm">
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
                                                backgroundColor: priorityBadge.bg,
                                                color: priorityBadge.text,
                                            }}
                                        >
                                            {task.priority}
                                        </span>

                                        <span style={{ color: colors.disabledText }}>
                                            Fällig:{" "}
                                            {new Date(task.dueDate).toLocaleDateString("de-DE")}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-center italic" style={{ color: colors.disabledText }}>
                    Keine Aufgaben gefunden.
                </p>
            )}
        </div>
    );
}
