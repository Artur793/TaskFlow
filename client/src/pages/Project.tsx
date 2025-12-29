import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { getProjectById } from "../api/projects.api";
import type { Project } from "../api/projects.api";
import {
    getTasksByProject,
    createTask,
    updateTask,
} from "../api/tasks.api";
import type { Task } from "../api/tasks.api";

/* ===== ZENTRALE KANBAN-DEFINITION ===== */
const KANBAN_COLUMNS: {
    key: Task["status"];
    label: string;
}[] = [
    { key: "todo", label: "To Do" },
    { key: "in_progress", label: "In Arbeit" },
    { key: "done", label: "Erledigt" },
];

/* ===== STATUS BUTTON STYLES ===== */
const STATUS_BUTTON_STYLES: Record<Task["status"], string> = {
    todo: "bg-gray-200 hover:bg-gray-300 text-gray-800",
    in_progress: "bg-blue-200 hover:bg-blue-300 text-blue-900",
    done: "bg-green-200 hover:bg-green-300 text-green-900",
};

export default function ProjectPage() {
    const { id } = useParams<{ id: string }>();
    const projectId = Number(id);

    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // ===== Create Task States =====
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [newTaskDescription, setNewTaskDescription] = useState("");
    const [newTaskStatus, setNewTaskStatus] =
        useState<"" | Task["status"]>("");
    const [newTaskPriority, setNewTaskPriority] =
        useState<"" | Task["priority"]>("");
    const [newTaskStartDate, setNewTaskStartDate] = useState("");
    const [newTaskDueDate, setNewTaskDueDate] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    // ===== Load Project & Tasks =====
    useEffect(() => {
        if (!projectId) return;

        async function load() {
            try {
                const [p, t] = await Promise.all([
                    getProjectById(projectId),
                    getTasksByProject(projectId),
                ]);
                setProject(p);
                setTasks(t);
            } catch {
                setError("Projekt oder Aufgaben konnten nicht geladen werden");
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [projectId]);

    // ===== Create Task =====
    async function handleCreateTask() {
        if (
            !newTaskTitle ||
            !newTaskStatus ||
            !newTaskPriority ||
            !newTaskStartDate ||
            !newTaskDueDate
        ) {
            alert("Bitte alle Pflichtfelder ausfüllen");
            return;
        }

        try {
            setIsCreating(true);

            const task = await createTask({
                title: newTaskTitle,
                description: newTaskDescription || undefined,
                projectId,
                status: newTaskStatus,
                priority: newTaskPriority,
                startDate: newTaskStartDate,
                dueDate: newTaskDueDate,
            });

            setTasks((prev) => [...prev, task]);

            setNewTaskTitle("");
            setNewTaskDescription("");
            setNewTaskStatus("");
            setNewTaskPriority("");
            setNewTaskStartDate("");
            setNewTaskDueDate("");
        } finally {
            setIsCreating(false);
        }
    }

    // ===== Update Status (Optimistic UI) =====
    async function handleStatusChange(
        taskId: number,
        status: Task["status"]
    ) {
        const originalTask = tasks.find((t) => t.id === taskId);
        if (!originalTask) return;

        // Optimistic update
        setTasks((prev) =>
            prev.map((t) =>
                t.id === taskId ? { ...t, status } : t
            )
        );

        try {
            await updateTask(taskId, {
                status,
                projectId: originalTask.projectId,
            });
        } catch (e) {
            // Rollback on error
            setTasks((prev) =>
                prev.map((t) =>
                    t.id === taskId ? originalTask : t
                )
            );
            alert("Status konnte nicht geändert werden");
            console.error(e);
        }
    }

    if (loading) return <div className="p-6">Lade Projekt…</div>;
    if (error || !project)
        return <div className="p-6 text-red-600">{error}</div>;

    // ===== Tasks nach Status gruppieren =====
    const tasksByStatus = Object.fromEntries(
        KANBAN_COLUMNS.map((col) => [
            col.key,
            tasks.filter((t) => t.status === col.key),
        ])
    ) as Record<Task["status"], Task[]>;

    return (
        <div className="space-y-8 p-6 max-w-7xl mx-auto">
            <h1 className="text-4xl font-bold">{project.title}</h1>

            {/* ===== Create Task ===== */}
            <div className="bg-white rounded-xl shadow p-6 space-y-4">
                <h2 className="text-xl font-semibold">Neue Aufgabe</h2>

                <input
                    className="w-full border rounded px-3 py-2"
                    placeholder="Titel"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                />

                <textarea
                    className="w-full border rounded px-3 py-2"
                    placeholder="Beschreibung (optional)"
                    value={newTaskDescription}
                    onChange={(e) => setNewTaskDescription(e.target.value)}
                />

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <select
                        className="border rounded px-3 py-2"
                        value={newTaskStatus}
                        onChange={(e) =>
                            setNewTaskStatus(
                                e.target.value as Task["status"]
                            )
                        }
                    >
                        <option value="" disabled>
                            Status auswählen
                        </option>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Arbeit</option>
                        <option value="done">Erledigt</option>
                    </select>

                    <select
                        className="border rounded px-3 py-2"
                        value={newTaskPriority}
                        onChange={(e) =>
                            setNewTaskPriority(
                                e.target.value as Task["priority"]
                            )
                        }
                    >
                        <option value="" disabled>
                            Priorität auswählen
                        </option>
                        <option value="low">Niedrig</option>
                        <option value="medium">Mittel</option>
                        <option value="high">Hoch</option>
                    </select>

                    <input
                        type="date"
                        className="border rounded px-3 py-2"
                        value={newTaskStartDate}
                        onChange={(e) =>
                            setNewTaskStartDate(e.target.value)
                        }
                    />

                    <input
                        type="date"
                        className="border rounded px-3 py-2"
                        value={newTaskDueDate}
                        onChange={(e) => setNewTaskDueDate(e.target.value)}
                    />
                </div>

                <button
                    disabled={isCreating}
                    onClick={handleCreateTask}
                    className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
                >
                    Aufgabe erstellen
                </button>
            </div>

            {/* ===== Kanban Board ===== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {KANBAN_COLUMNS.map((column) => (
                    <div
                        key={column.key}
                        className="bg-gray-100 rounded-xl p-6"
                    >
                        <h3 className="text-xl font-semibold">
                            {column.label}
                        </h3>

                        <div className="space-y-3 mt-4">
                            {tasksByStatus[column.key].length > 0 ? (
                                tasksByStatus[column.key].map((task) => (
                                    <div
                                        key={task.id}
                                        className="bg-white p-4 rounded shadow space-y-2"
                                    >
                                        <Link
                                            to={`/task/${task.id}`}
                                            className="font-medium hover:text-indigo-700"
                                        >
                                            {task.title}
                                        </Link>

                                        <div className="flex gap-2 flex-wrap">
                                            {KANBAN_COLUMNS
                                                .filter(
                                                    (c) =>
                                                        c.key !== task.status
                                                )
                                                .map((c) => (
                                                    <button
                                                        key={c.key}
                                                        onClick={() =>
                                                            handleStatusChange(
                                                                task.id,
                                                                c.key
                                                            )
                                                        }
                                                        className={`text-xs px-2 py-1 rounded ${STATUS_BUTTON_STYLES[c.key]}`}
                                                    >
                                                        {c.label}
                                                    </button>
                                                ))}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-gray-500 italic">
                                    Keine Aufgaben
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
