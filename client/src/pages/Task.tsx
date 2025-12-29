// src/pages/Task.tsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { useAuth } from "../providers/AuthProvider";
import { getTaskById, type Task } from "../api/tasks.api";
import { getProjectById, type Project } from "../api/projects.api";
import {
    getCommentsByTask,
    createComment,
    type Comment,
} from "../api/comments.api";
import {
    getUsersForTask,
    type TaskAssignmentUser,
} from "../api/taskAssignments.api";

export default function TaskPage() {
    const { id } = useParams<{ id: string }>();
    const taskId = Number(id);
    const { user } = useAuth();

    // Core state
    const [task, setTask] = useState<Task | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [assignees, setAssignees] = useState<TaskAssignmentUser[]>([]);
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Comment form
    const [newComment, setNewComment] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    /* -------------------- Helper -------------------- */

    function statusLabel(status: Task["status"] | undefined) {
        const s = (status ?? "todo").replace(/_/g, " ");
        return s.charAt(0).toUpperCase() + s.slice(1);
    }

    function formatDate(date: string) {
        return new Intl.DateTimeFormat("de-DE", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(new Date(date));
    }

    function getAuthorLabel(authorUserId: number) {
        if (user && Number(user.id) === authorUserId) {
            return user.vorname ?? "Du";
        }
        return `User #${authorUserId}`;
    }

    /* -------------------- Load data -------------------- */

    useEffect(() => {
        if (!taskId) return;

        async function loadData() {
            setLoading(true);
            setError(null);

            try {
                // Task first (needed for projectId)
                const taskData = await getTaskById(taskId);
                setTask(taskData);

                // Load everything else in parallel
                const [projectData, commentData, assigneeData] =
                    await Promise.all([
                        getProjectById(taskData.projectId),
                        getCommentsByTask(taskId),
                        getUsersForTask(taskId),
                    ]);

                setProject(projectData);
                setComments(commentData);
                setAssignees(assigneeData);
            } catch (e) {
                console.error(e);
                setError("Aufgabe oder zugehörige Daten konnten nicht geladen werden.");
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [taskId]);

    /* -------------------- Create comment -------------------- */

    async function handleAddComment(e: React.FormEvent) {
        e.preventDefault();
        if (!newComment.trim() || !user) return;

        setIsSubmitting(true);
        try {
            const created = await createComment(taskId, {
                content: newComment.trim(),
                authorUserId: Number(user.id),
            });
            setComments((prev) => [...prev, created]);
            setNewComment("");
        } catch (e) {
            console.error(e);
            setError("Kommentar konnte nicht erstellt werden.");
        } finally {
            setIsSubmitting(false);
        }
    }

    /* -------------------- States -------------------- */

    if (loading) {
        return <div className="p-8 text-gray-500">Lade Aufgabe…</div>;
    }

    if (error || !task) {
        return (
            <div className="p-8 text-red-600">
                {error ?? "Aufgabe nicht gefunden"}
            </div>
        );
    }

    /* -------------------- Render -------------------- */

    return (
        <div className="space-y-8 p-6 max-w-4xl mx-auto">
            {/* ===== Task Details ===== */}
            <div className="rounded-lg bg-white p-6 shadow-md">
                <h2 className="text-3xl font-bold mb-2">{task.title}</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mt-4">
                    <div>
                        <span className="text-gray-500">Projekt</span>
                        <div className="font-semibold">
                            {project ? project.title : "–"}
                        </div>
                    </div>
                    <div>
                        <span className="text-gray-500">Status</span>
                        <div className="font-semibold">
                            {statusLabel(task.status)}
                        </div>
                    </div>
                    <div>
                        <span className="text-gray-500">Priorität</span>
                        <div className="font-semibold">{task.priority}</div>
                    </div>
                    <div>
                        <span className="text-gray-500">Start</span>
                        <div className="font-semibold">
                            {formatDate(task.startDate)}
                        </div>
                    </div>
                    <div>
                        <span className="text-gray-500">Fällig am</span>
                        <div className="font-semibold">
                            {formatDate(task.dueDate)}
                        </div>
                    </div>
                </div>

                {task.description && (
                    <div className="mt-4">
                        <span className="text-gray-500">Beschreibung</span>
                        <p className="mt-1 text-gray-700 whitespace-pre-line">
                            {task.description}
                        </p>
                    </div>
                )}
            </div>

            {/* ===== Assignees ===== */}
            <div className="rounded-lg bg-white p-6 shadow-md">
                <h3 className="text-lg font-semibold mb-3">
                    Zugewiesene Benutzer
                </h3>

                {assignees.length > 0 ? (
                    <ul className="flex flex-wrap gap-2">
                        {assignees.map((a) => {
                            const isMe =
                                user && Number(user.id) === a.userId;

                            return (
                                <li
                                    key={a.userId}
                                    className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium
                                    ${
                                        isMe
                                            ? "bg-indigo-600 text-white"
                                            : "bg-gray-200 text-gray-800"
                                    }`}
                                >
                                    {a.user.imageUrl ? (
                                        <img
                                            src={a.user.imageUrl}
                                            alt={a.user.firstName}
                                            className="w-6 h-6 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-6 h-6 rounded-full bg-gray-400 flex items-center justify-center text-xs text-white">
                                            {a.user.firstName.charAt(0)}
                                        </div>
                                    )}

                                    <span>
                                        {a.user.firstName} {a.user.lastName}
                                        {isMe && " (Du)"}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="text-gray-500 italic">
                        Keine Benutzer zugewiesen
                    </p>
                )}
            </div>

            {/* ===== Comments ===== */}
            <div className="rounded-lg bg-white p-6 shadow-md">
                <h3 className="text-xl font-semibold mb-4">
                    Kommentare ({comments.length})
                </h3>

                {comments.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
                        {comments.map((comment) => {
                            const isMe =
                                user &&
                                Number(user.id) === comment.authorUserId;

                            return (
                                <div
                                    key={comment.id}
                                    className={`rounded p-3 border ${
                                        isMe
                                            ? "bg-indigo-50 border-indigo-200"
                                            : "bg-gray-100 border-gray-200"
                                    }`}
                                >
                                    <div className="text-sm font-medium text-gray-700">
                                        {getAuthorLabel(comment.authorUserId)}
                                    </div>
                                    <p className="mt-1 text-gray-800 whitespace-pre-line">
                                        {comment.content}
                                    </p>
                                    <div className="mt-1 text-xs text-gray-500">
                                        {formatDate(comment.createdAt)}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-gray-500 italic">
                        Noch keine Kommentare.
                    </p>
                )}

                {user && (
                    <form
                        onSubmit={handleAddComment}
                        className="mt-4 space-y-2"
                    >
                        <textarea
                            className="w-full border rounded p-2"
                            rows={3}
                            placeholder="Kommentar schreiben…"
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                        />
                        <button
                            type="submit"
                            disabled={isSubmitting || !newComment.trim()}
                            className={`px-4 py-2 rounded text-white ${
                                isSubmitting || !newComment.trim()
                                    ? "bg-indigo-400 cursor-not-allowed"
                                    : "bg-indigo-600 hover:bg-indigo-700"
                            }`}
                        >
                            {isSubmitting ? "Speichern…" : "Kommentar hinzufügen"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
