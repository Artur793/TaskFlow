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
    assignUserToTask,
    unassignUserFromTask,
    type TaskAssignmentUser,
} from "../api/taskAssignments.api";
import { getUsersForProject } from "../api/projects.api.ts";
import { type User } from "../providers/AuthProvider.tsx"
import AssignUserModal from "../components/AssignUserModal";

export default function TaskPage() {
    const { id } = useParams<{ id: string }>();
    const taskId = Number(id);
    const { user } = useAuth();

    // Core data
    const [task, setTask] = useState<Task | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [assignees, setAssignees] = useState<TaskAssignmentUser[]>([]);
    const [projectUsers, setProjectUsers] = useState<User[]>([]);
    const [comments, setComments] = useState<Comment[]>([]);

    // UI state
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

    // Comment form
    const [newComment, setNewComment] = useState("");
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);

    /* -------------------- Helpers -------------------- */

    function formatDate(date: string) {
        return new Intl.DateTimeFormat("de-DE", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(new Date(date));
    }

    function statusLabel(status: Task["status"]) {
        return status.replace("_", " ").toUpperCase();
    }

    /* -------------------- Load data -------------------- */

    useEffect(() => {
        if (!taskId) return;

        async function loadData() {
            setLoading(true);
            setError(null);

            try {
                const taskData = await getTaskById(taskId);
                setTask(taskData);

                const [
                    projectData,
                    commentsData,
                    assigneesData,
                    projectUsersData,
                ] = await Promise.all([
                    getProjectById(taskData.projectId),
                    getCommentsByTask(taskId),
                    getUsersForTask(taskId),
                    getUsersForProject(taskData.projectId),
                ]);

                setProject(projectData);
                setComments(commentsData);
                setAssignees(assigneesData);
                setProjectUsers(projectUsersData);
            } catch (e) {
                console.error(e);
                setError("Aufgabe konnte nicht geladen werden.");
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [taskId]);

    /* -------------------- Assignment -------------------- */

    async function handleAssignUser(userId: number) {
        if (!task) return;
        setIsAssigning(true);

        try {
            await assignUserToTask(task.id, userId);
            const updated = await getUsersForTask(task.id);
            setAssignees(updated);
            setIsAssignModalOpen(false);
        } catch (e) {
            console.error(e);
            setError("Benutzer konnte nicht zugewiesen werden.");
        } finally {
            setIsAssigning(false);
        }
    }

    async function handleUnassignUser(userId: number) {
        if (!task) return;

        try {
            await unassignUserFromTask(task.id, userId);
            setAssignees((prev) =>
                prev.filter((a) => a.userId !== userId)
            );
        } catch (e) {
            console.error(e);
            setError("Zuweisung konnte nicht entfernt werden.");
        }
    }

    /* -------------------- Comments -------------------- */

    async function handleAddComment(e: React.FormEvent) {
        e.preventDefault();
        if (!newComment.trim() || !user) return;

        setIsSubmittingComment(true);
        try {
            const created = await createComment(taskId, {
                content: newComment.trim(),
                authorUserId: user.id,
            });

            setComments((prev) => [...prev, created]);
            setNewComment("");
        } catch (e) {
            console.error(e);
            setError("Kommentar konnte nicht erstellt werden.");
        } finally {
            setIsSubmittingComment(false);
        }
    }


    /* -------------------- Render states -------------------- */

    if (loading) return <div className="p-8">Lade Aufgabe…</div>;
    if (error || !task)
        return <div className="p-8 text-red-600">{error}</div>;

    /* -------------------- Render -------------------- */

    return (
        <div className="space-y-8 p-6 max-w-4xl mx-auto">
            {/* ===== Task Details ===== */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-3xl font-bold mb-2">{task.title}</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div>
                        <span className="text-gray-500">Projekt</span>
                        <div className="font-semibold">{project?.title}</div>
                    </div>
                    <div>
                        <span className="text-gray-500">Status</span>
                        <div className="font-semibold">{statusLabel(task.status)}</div>
                    </div>
                    <div>
                        <span className="text-gray-500">Priorität</span>
                        <div className="font-semibold">{task.priority}</div>
                    </div>
                    <div>
                        <span className="text-gray-500">Fällig am</span>
                        <div className="font-semibold">{formatDate(task.dueDate)}</div>
                    </div>
                </div>

                {task.description && (
                    <p className="mt-4 text-gray-700 whitespace-pre-line">
                        {task.description}
                    </p>
                )}
            </div>

            {/* ===== Assignees ===== */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-semibold">Zugewiesene Benutzer</h3>
                    <button
                        onClick={() => setIsAssignModalOpen(true)}
                        className="px-3 py-1 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        + Benutzer zuweisen
                    </button>
                </div>

                {assignees.length > 0 ? (
                    <ul className="flex flex-wrap gap-2">
                        {assignees.map((a) => (
                            <li
                                key={a.userId}
                                className="flex items-center gap-2 bg-gray-200 rounded-full px-3 py-1 text-sm"
                            >
                <span>
                  {a.user.firstName} {a.user.lastName}
                </span>
                                <button
                                    onClick={() => handleUnassignUser(a.userId)}
                                    className="text-xs text-red-600 hover:underline"
                                >
                                    Entfernen
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500 italic">
                        Keine Benutzer zugewiesen
                    </p>
                )}
            </div>

            {/* ===== Comments ===== */}
            <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-xl font-semibold mb-4">
                    Kommentare ({comments.length})
                </h3>

                <div className="space-y-3 mb-4">
                    {comments.map((c) => (
                        <div key={c.id} className="bg-gray-100 rounded p-3">
                            <p className="text-sm">{c.content}</p>
                            <div className="text-xs text-gray-500 mt-1">
                                {formatDate(c.createdAt)}
                            </div>
                        </div>
                    ))}
                </div>

                {user && (
                    <form onSubmit={handleAddComment} className="space-y-2">
            <textarea
                className="w-full border rounded p-2"
                rows={3}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Kommentar schreiben…"
            />
                        <button
                            type="submit"
                            disabled={!newComment.trim() || isSubmittingComment}
                            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                        >
                            Kommentar hinzufügen
                        </button>
                    </form>
                )}
            </div>

            {/* ===== Assign Modal ===== */}
            <AssignUserModal
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                users={projectUsers}
                assignees={assignees}
                onAssign={handleAssignUser}
                isLoading={isAssigning}
            />
        </div>
    );
}
