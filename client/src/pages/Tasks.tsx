// src/pages/Tasks.tsx
import { useEffect, useState, useMemo, useContext } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getTasksForUser } from "../api/tasks.api";
import { getMyProjects, type Project } from "../api/projects.api";
import type { Task, Filter } from "../api/tasks.api";
import { ColorContext } from "../providers/colorContext";
import DeleteTaskButton from "../components/DeleteTaskButton";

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
    // HANDLERS
    // -----------------------------
    const handleTaskDeleted = (taskId: number) => {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
    };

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

        void loadData();
        const intervalId = setInterval(() => {
            void loadData();
        }, 5000);
        return () => clearInterval(intervalId);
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
            <div
                className="flex flex-col sm:flex-row gap-4 flex-wrap p-4 rounded-lg shadow-sm"
                style={{
                    backgroundColor: colors.pageBg,
                    border: `1px solid ${colors.border}`,
                }}
            >
                {/* SUCHFELD FÜR AUFGABEN */}
                <input
                    type="search"
                    placeholder="Aufgaben suchen…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-50"
                    style={{ border: `1px solid ${colors.border}` }}
                />

                {/* SUCHFELD FÜR PROJEKT */}
                <input
                    type="search"
                    placeholder="Projekt suchen…"
                    value={filterProjectTitle}
                    onChange={(e) => setFilterProjectTitle(e.target.value)}
                    className="flex-1 rounded-md px-4 py-2 shadow-sm focus:outline-none min-w-50"
                    style={{ border: `1px solid ${colors.border}` }}
                />

                {/* STATUS FILTER */}
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                    className="rounded-md px-3 py-2 shadow-sm focus:outline-none cursor-pointer"
                    style={{
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.pageBg,
                    }}
                >
                    <option value="all">Alle Status</option>
                    <option value="todo">Offen</option>
                    <option value="in_progress">In Bearbeitung</option>
                    <option value="done">Erledigt</option>
                    <option value="unsuccessful">Unvollständig</option>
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
                                className="group rounded-lg transition-all duration-300 ease-in-out shadow-sm hover:shadow-md"
                                style={{
                                    border: `1px solid ${colors.border}`,
                                    borderLeftWidth: colors.accentBorderWidth,
                                    borderLeftColor: priorityBadge.text,
                                    backgroundColor: colors.cardBg,
                                }}
                            >
                                <div className="flex justify-between items-start gap-6">
                                    <Link to={`/task/${task.id}`} className="flex-1 p-5 block">
                                        <div
                                            className="text-lg font-semibold transition-colors duration-300 hover:opacity-75"
                                            style={{ color: colors.contentText }}
                                        >
                                            {task.title}
                                        </div>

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
                                            <span className="font-medium">
                                                {projectTitleById.get(task.projectId) ?? "*"}
                                            </span>
                                        </div>

                                        {/* RIGHT – BADGES */}
                                        <div className="flex flex-wrap items-center gap-3 text-sm mt-3">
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
                                    </Link>

                                    <div
                                        className="p-5 flex items-center"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                        }}
                                    >
                                        <DeleteTaskButton
                                            taskId={task.id}
                                            taskTitle={task.title}
                                            onDeleteSuccess={handleTaskDeleted}
                                            size={18}
                                        />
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
