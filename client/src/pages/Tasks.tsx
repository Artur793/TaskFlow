// src/pages/Tasks.tsx
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../providers/useAuth";
import { getTasksForUser } from "../api/tasks.api";
import { getMyProjects, type Project } from "../api/projects.api";
import type { Task, Filter } from "../api/tasks.api";

export default function Tasks() {
    const { user } = useAuth();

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
                console.error(err);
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
        const statusMatch =
            filterStatus === "all" || task.status === filterStatus;

         const searchMatch = (task.title ?? "")
            .toLowerCase()
            .includes(searchTerm.toLowerCase());

        const projectMatch = (projectTitleById.get(task.projectId) ?? "")
            .toLowerCase()
            .includes(filterProjectTitle.toLowerCase());

        return statusMatch && searchMatch && projectMatch;
    });

    // -----------------------------
    // UI STATES
    // -----------------------------
    if (loading) return <div className="p-8">Lade Aufgaben…</div>;
    if (error) return <div className="p-8 text-red-600">{error}</div>;

    return (
        <div className="space-y-8 p-6 max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900">Meine Aufgaben</h1>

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
                    className="border rounded px-4 py-2 flex-1"
                />
                <input
                    type="search"
                    placeholder="Project title suchen…"
                    value={filterProjectTitle}
                    onChange={(e) => setFilterProjectTitle(e.target.value)}
                    className="border rounded px-4 py-2 flex-1"
                />
            </div>

            {/* Task-Liste */}
            {filteredTasks.length > 0 ? (
                <div className="flex flex-col gap-4">
                    {filteredTasks.map((task) => (
                        <Link key={task.id} to={`/task/${task.id}`}>
                            <div className="bg-white rounded-lg shadow p-6 hover:bg-gray-50 transition">
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {task.title}
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm mt-2">
                                    <div>
                                        <span className="text-gray-500">Projekt:</span>{" "}
                                        <span className="font-semibold">
                                        { projectTitleById.get(task.projectId) ?? "*"}
                                        </span>
                                    </div>

                                    <div>
                                        <span className="text-gray-500">Status:</span>{" "}
                                        <span className="font-semibold">{task.status}</span>
                                    </div>

                                    <div>
                                        <span className="text-gray-500">Priorität:</span>{" "}
                                        <span className="font-semibold">{task.priority}</span>
                                    </div>

                                    <div>
                                        <span className="text-gray-500">Fällig am:</span>{" "}
                                        <span className="font-semibold">
                                        {new Date(task.dueDate).toLocaleDateString("de-DE")}
                                        </span>
                                    </div>
                                </div>

                                {task.description && (

                                    <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                                        <span className="text-gray-500">Beschreibung :</span>
                                        {task.description}
                                    </p>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <p className="text-center text-gray-500">
                    Keine Aufgaben gefunden.
                </p>
            )}
        </div>
    );
}
