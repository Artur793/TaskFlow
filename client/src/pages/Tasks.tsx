// src/pages/Tasks.tsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getTasksForUser } from "../api/tasks.api";
import type { Task } from "../api/tasks.api";
import { useAuth } from "../providers/AuthProvider";

export default function Tasks() {
    const { user } = useAuth();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // ===== Filter States =====
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedProject, setSelectedProject] =
        useState<number | "all">("all");
    const [selectedStatus, setSelectedStatus] =
        useState<"all" | Task["status"]>("all");

    // ===== Daten laden =====
    useEffect(() => {
        if (!user) return; // ✅ Type Guard

        const userId = Number(user.id); // ✅ string → number

        async function loadTasks() {
            try {
                const data = await getTasksForUser(userId);
                setTasks(data);
            } catch (e) {
                setError("Aufgaben konnten nicht geladen werden");
                console.error(e);
            } finally {
                setLoading(false);
            }
        }

        loadTasks();
    }, [user]);

    // ===== Guard beim Rendern =====
    if (!user) {
        return <div className="p-6">Nicht angemeldet</div>;
    }

    // ===== Projekt-IDs aus Tasks extrahieren =====
    const projects = useMemo(() => {
        const ids = new Set<number>();
        tasks.forEach((task) => ids.add(task.projectId));
        return Array.from(ids);
    }, [tasks]);

    // ===== Filterlogik =====
    const filteredTasks = tasks.filter((task) => {
        const title = task.title ?? "";

        const matchesSearch = title
            .toLowerCase()
            .includes(searchTerm.toLowerCase());

        const matchesProject =
            selectedProject === "all" ||
            task.projectId === selectedProject;

        const matchesStatus =
            selectedStatus === "all" ||
            task.status === selectedStatus;

        return matchesSearch && matchesProject && matchesStatus;
    });


    // ===== Badge-Hilfen =====
    const statusBadge = (status: Task["status"]) => {
        if (status === "in_progress") return "bg-blue-100 text-blue-800";
        if (status === "done") return "bg-green-100 text-green-800";
        return "bg-gray-100 text-gray-800";
    };

    const priorityBadge = (priority: Task["priority"]) => {
        if (priority === "high") return "bg-red-100 text-red-800";
        if (priority === "medium") return "bg-orange-100 text-orange-800";
        return "bg-green-100 text-green-800";
    };

    if (loading) return <div className="p-6">Lade Aufgaben…</div>;
    if (error) return <div className="p-6 text-red-600">{error}</div>;

    return (
        <div className="space-y-8 p-6 max-w-6xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-gray-900">
                    Meine Aufgaben
                </h1>
                <p className="text-gray-600">
                    Alle Aufgaben, die dir zugewiesen sind
                </p>
            </div>

            {/* ===== Filter ===== */}
            <div className="flex flex-col md:flex-row gap-4 flex-wrap">
                {/* Projekt Filter */}
                <select
                    value={selectedProject}
                    onChange={(e) =>
                        setSelectedProject(
                            e.target.value === "all"
                                ? "all"
                                : Number(e.target.value)
                        )
                    }
                    className="border rounded px-4 py-2"
                >
                    <option value="all">Alle Projekte</option>

                    {projects.map((id) => (
                        <option key={id} value={id}>
                            Projekt #{id}
                        </option>
                    ))}
                </select>


                {/* Status Filter */}
                <select
                    value={selectedStatus}
                    onChange={(e) =>
                        setSelectedStatus(
                            e.target.value as "all" | Task["status"]
                        )
                    }
                    className="border rounded px-4 py-2"
                >
                    <option key="all" value="all">Alle Status</option>
                    <option key="todo" value="todo">Offen</option>
                    <option key="in_progress" value="in_progress">In Bearbeitung</option>
                    <option key="done" value="done">Erledigt</option>
                </select>


                {/* Suche */}
                <input
                    type="search"
                    placeholder="Aufgaben suchen…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="border rounded px-4 py-2 md:ml-auto w-full md:w-64"
                />
            </div>

            {/* ===== Task-Liste ===== */}
            <div className="space-y-4">
                {filteredTasks.map((task) => (
                    <Link to={`/task/${task.id}`} key={task.id}>
                        <div className="bg-white rounded-lg shadow p-5 hover:bg-gray-50 transition">
                            <div className="flex justify-between items-start">
                                <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                        {task.title}
                                    </h3>

                                    <p className="text-sm text-gray-500 mt-1">
                                        Projekt-ID:{" "}
                                        <span className="font-medium">
                                            {task.projectId}
                                        </span>
                                    </p>

                                    {task.description && (
                                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                                            {task.description}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-col items-end gap-2 text-sm">
                                    <span
                                        className={`px-3 py-1 rounded-full ${statusBadge(
                                            task.status
                                        )}`}
                                    >
                                        {(task.status ?? "todo").replace("_", " ")}
                                    </span>

                                    <span
                                        className={`px-3 py-1 rounded-full ${priorityBadge(
                                            task.priority
                                        )}`}
                                    >
                                        {task.priority}
                                    </span>

                                    <span className="text-gray-500">
                                        {new Date(
                                            task.dueDate
                                        ).toLocaleDateString("de-DE")}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}

                {filteredTasks.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                        Keine Aufgaben gefunden.
                    </div>
                )}
            </div>
        </div>
    );
}
