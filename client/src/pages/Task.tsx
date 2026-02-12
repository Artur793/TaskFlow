// src/pages/Task.tsx
import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Edit2, ArrowLeft } from "lucide-react";
import { ColorContext } from "../providers/colorContext";

import { useAuth } from "../hooks/useAuth.ts";

import { getTaskById, updateTask, type Task } from "../api/tasks.api";
import { getProjectById, type Project } from "../api/projects.api";
import {
    getCommentsByTask,
    createComment,
    //replyToComment,
    type Comment,
    deleteComment,
    updateComment,
} from "../api/comments.api";
import {
    getUsersForTask,
    assignUserToTask,
    unassignUserFromTask,
    type TaskAssignmentUser,
} from "../api/taskAssignments.api";
import { getUsersForProject } from "../api/projects.api.ts";
import { type User } from "../providers/AuthProvider.tsx";
import AssignUserModal from "../components/AssignUserModal";
import DeleteTaskButton from "../components/DeleteTaskButton";
import { useSocket } from "../providers/SocketContext.ts";

export default function TaskPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const taskId = Number(id);
    const { user } = useAuth();
    const colors = useContext(ColorContext);
    // socket nutzen
    const {socket , isConnected} = useSocket();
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
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editPriority, setEditPriority] = useState<"low" | "medium" | "high">("medium");
    const [editDueDate, setEditDueDate] = useState("");
    const [titleError, setTitleError] = useState("");
    const [dueDateError, setDueDateError] = useState("");

    // Comment form
    const [newComment, setNewComment] = useState("");
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [isAssigning, setIsAssigning] = useState(false);

    //reply
    const [replyTo, setReplyTo] = useState<number | null>(null);
    const [replyText, setReplyText] = useState("");

    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editText, setEditText] = useState("");

    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

    /* -------------------- Helpers -------------------- */
    function formatDate(date: string) {
        if (!date) return "N/A";
        const d = new Date(date);
        if (isNaN(d.getTime())) return "Ungültiges Datum";
        return new Intl.DateTimeFormat("de-DE", {
            dateStyle: "medium",
        }).format(d);
    }

    function statusLabel(status: Task["status"]) {
        if (!status) return "UNKNOWN";
        return status.replace("_", " ").toUpperCase();
    }

    function buildCommentTree(comments: Comment[]) {
        const map = new Map<number, Comment>();
        const roots: Comment[] = [];

        comments.forEach((c) => {
            c.replies = [];
            map.set(c.id, c);
        });

        comments.forEach((c) => {
            if (c.parentCommentId) {
                map.get(c.parentCommentId)?.replies?.push(c);
            } else {
                roots.push(c);
            }
        });

        return roots;
    }

    function getInitials(firstName?: string, lastName?: string) {
        if (!firstName && !lastName) return "U";
        return `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase();
    }
    
    function removeCommentWithReplies(comments: Comment[], deletedId: number): Comment[] {
        const idsToDelete = new Set<number>();

        function collect(id: number) {
            idsToDelete.add(id);
            comments.filter((c) => c.parentCommentId === id).forEach((c) => collect(c.id));
        }

        collect(deletedId);

        return comments.filter((c) => !idsToDelete.has(c.id));
    }

    function renderComments(comments: Comment[], projectUsers: User[], depth = 0) {
        return comments.map((c) => {
            const author = projectUsers.find((u) => u.id === c.authorUserId);

            return (
                <div key={c.id} style={{ marginLeft: depth * 24 }} className="mt-3">
                    <div className="flex gap-3 bg-gray-100 rounded-lg p-4 border border-gray-200">
                        {/* Avatar */}
                        <div className="shrink-0">
                            {author?.imageUrl ? (
                                <img
                                    src={author.imageUrl}
                                    alt="Avatar"
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-sm font-semibold text-gray-700">
                                    {getInitials(author?.firstName, author?.lastName)}
                                </div>
                            )}
                        </div>

                        {/* Comment Body */}
                        <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-semibold text-gray-900">
                                    {author
                                        ? `${author.firstName} ${author.lastName}`
                                        : "Unbekannter Benutzer"}
                                </span>
                                <span className="text-xs text-gray-500">
                                    {formatDate(c.createdAt)}
                                </span>
                            </div>

                            {/* Content */}
                            {editingCommentId === c.id ? (
                                <form
                                    className="mt-2 space-y-2"
                                    onSubmit={async (e) => {
                                        e.preventDefault();
                                        if (!editText.trim()) return;
                                        try {
                                            const updated = await updateComment(
                                                c.id,
                                                editText.trim(),
                                            );
                                            setComments((prev) =>
                                                prev.map((x) => (x.id === c.id ? updated : x)),
                                            );

                                            setEditingCommentId(null);
                                            setEditText("");
                                        } catch (error) {
                                            console.error("update failed:", error);
                                            alert("Kommentar konnte nicht gespeichert werden");
                                        }
                                    }}
                                >
                                    <textarea
                                        className="w-full border rounded p-2 text-sm"
                                        rows={3}
                                        value={editText}
                                        onChange={(e) => setEditText(e.target.value)}
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            className="text-xs px-3 py-1 rounded text-white"
                                            style={{ backgroundColor: colors.primary }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.opacity = "0.9")
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.opacity = "1")
                                            }
                                        >
                                            speichern
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setEditingCommentId(null)}
                                            className="text-xs px-3 py-1 rounded"
                                            style={{
                                                backgroundColor: "#ffffff",
                                                color: colors.contentText,
                                                border: `1px solid ${colors.border}`,
                                            }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.backgroundColor =
                                                    colors.hover)
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.backgroundColor = "#ffffff")
                                            }
                                        >
                                            Abbrechen
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <p className="text-sm text-gray-700 whitespace-pre-line">
                                    {c.content}
                                </p>
                            )}

                            {/* 🔹 Antworten Button */}

                            <div className="flex gap-3 mt-2 text-xs">
                                {user && (
                                    <button
                                        onClick={() => setReplyTo(c.id)}
                                        className="text-xs mt-2 hover:underline"
                                        style={{ color: colors.primary }}
                                    >
                                        Antworten
                                    </button>
                                )}

                                {user?.id === c.authorUserId && (
                                    <>
                                        <button
                                            onClick={() => {
                                                setEditingCommentId(c.id);
                                                setEditText(c.content);
                                            }}
                                            className="text-xs mt-2 hover:underline"
                                            style={{ color: colors.primary }}
                                        >
                                            Bearbeiten
                                        </button>
                                        <button
                                            onClick={() => setDeleteTargetId(c.id)}
                                            className="text-xs mt-2 hover:underline"
                                            style={{ color: colors.error }}
                                        >
                                            Löschen
                                        </button>
                                    </>
                                )}
                            </div>

                            {/* 🔹 Inline Reply Form */}
                            {replyTo === c.id && (
                                <form
                                    className="mt-2 space-y-2"
                                    onSubmit={async (e) => {
                                        e.preventDefault();
                                        if (!replyText.trim() || !user) return;

                                        try {

                                            const reply = await createComment(taskId, {
                                                content: replyText.trim(),
                                                authorUserId: user.id,
                                                parentCommentId: c.id,
                                            });
                                            setComments((prev) => {
                                                const exists = prev.some((existing) => existing.id === reply.id);
                                                if(exists) return prev;
                                                return [...prev, reply];
                                            });
                                            setReplyText("");
                                            setReplyTo(null);
                                        } catch (error) {
                                            console.error("Reply failed : ", error);
                                            alert("Antwort konnte nicht gesendet werden.");
                                        }
                                    }}
                                >
                                    <textarea
                                        className="w-full border rounded p-2 text-sm"
                                        rows={2}
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Antwort schreiben…"
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            className="text-xs text-white px-3 py-1 rounded"
                                            style={{ backgroundColor: colors.primary }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.opacity = "0.9")
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.opacity = "1")
                                            }
                                        >
                                            Antworten
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setReplyTo(null);
                                                setReplyText("");
                                            }}
                                            className="text-xs px-3 py-1 rounded"
                                            style={{
                                                backgroundColor: "#ffffff",
                                                color: colors.contentText,
                                                border: `1px solid ${colors.border}`,
                                            }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.backgroundColor =
                                                    colors.hover)
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.backgroundColor = "#ffffff")
                                            }
                                        >
                                            Abbrechen
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                    {/* Nested Replies */}
                    {c.replies && c.replies.length > 0 && (
                        <div className="mt-2">
                            {renderComments(c.replies, projectUsers, depth + 1)}
                        </div>
                    )}
                </div>
            );
        });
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

                const [projectData, commentsData, assigneesData, projectUsersData] =
                    await Promise.all([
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

    // Der obiger Effekt lädt die Daten einmalig beim Start
    // Dieser neue Effekt hält die Daten aktuell:
    useEffect(() => {
        if (!socket || !isConnected || !taskId) return;

        // 1. Raum beitreten (wie in server.ts definiert)
        socket.emit("join_task", taskId);

        // 2. Handler für neue Kommentare/Antworten
        const handleNewComment = (comment: Comment) => {
            setComments((prev) => {
                // Verhindert doppelte Einträge, falls die API-Antwort schneller war
                if (prev.some((c) => c.id === comment.id)) return prev;
                return [...prev, comment];
            });
        };

        // 3. Handler für Updates
        const handleUpdateComment = (updated: Comment) => {
            setComments((prev) =>
                prev.map((c) => (c.id === updated.id ? updated : c))
            );
        };

        // 4. Handler für Löschungen
        const handleDeleteComment = ({ id }: { id: number }) => {
            setComments((prev) => removeCommentWithReplies(prev, id));
        };

        // Listener aktivieren
        socket.on("new_comment", handleNewComment);
        socket.on("new_reply", handleNewComment);
        socket.on("comment_updated", handleUpdateComment);
        socket.on("comment_deleted", handleDeleteComment);

        // Cleanup: Beim Verlassen der Seite oder Task-Wechsel
        // entfernen die Zuhörer für die Ereignisse new_comment ...
        return () => {
            socket.emit("leave_task", taskId);
            socket.off("new_comment", handleNewComment);
            socket.off("new_reply", handleNewComment);
            socket.off("comment_updated", handleUpdateComment);
            socket.off("comment_deleted", handleDeleteComment);
        };
    }, [socket, isConnected, taskId]);



    /* -------------------- Assignment & Comment Handlers -------------------- */
    async function handleAssignUser(userId: number) {
        if (!task) return;

        if (assignees.length > 0) {
            const currentAssignee = assignees[0];
            try {
                await unassignUserFromTask(task.id, currentAssignee.userId);
            } catch (e) {
                console.error("Failed to unassign current user:", e);
                setError("Fehler beim Entfernen der aktuellen Zuweisung.");
                return;
            }
        }

        setIsAssigning(true);
        try {
            await assignUserToTask(task.id, userId);
            const updated = await getUsersForTask(task.id);
            setAssignees(updated);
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
            setAssignees((prev) => prev.filter((a) => a.userId !== userId));
        } catch (e) {
            console.error(e);
            setError("Zuweisung konnte nicht entfernt werden.");
        }
    }

    const handleEdit = () => {
        if (task) {
            setEditTitle(task.title);
            setEditDescription(task.description || "");
            setEditPriority(task.priority);
            setEditDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
            setIsEditing(true);
        }
    };

    const handleSaveEdit = async () => {
        if (!task || !project) return;

        if (!editTitle.trim()) {
            setTitleError("Titel darf nicht leer sein.");
            return;
        }
        setTitleError("");

        if (!editDueDate) {
            setDueDateError("Bitte wählen Sie ein Fälligkeitsdatum.");
            return;
        }

        const taskDue = new Date(editDueDate);
        const projectDue = new Date(project.dueDate);
        const projectStart = new Date(project.startDate);
        const taskStart = new Date(task.startDate);

        if (isNaN(taskDue.getTime())) {
            setDueDateError("Ungültiges Fälligkeitsdatum.");
            return;
        }

        if (taskDue > projectDue) {
            setDueDateError(
                `Das Fälligkeitsdatum der Aufgabe darf nicht nach dem Projektfälligkeitsdatum (${new Date(project.dueDate).toLocaleDateString("de-DE")}) liegen.`,
            );
            return;
        }

        if (taskDue < projectStart) {
            setDueDateError(
                `Das Fälligkeitsdatum der Aufgabe darf nicht vor dem Projektstartdatum (${new Date(project.startDate).toLocaleDateString("de-DE")}) liegen.`,
            );
            return;
        }

        if (taskDue < taskStart) {
            setDueDateError(
                `Das Fälligkeitsdatum der Aufgabe darf nicht vor dem Aufgabenstartdatum (${new Date(task.startDate).toLocaleDateString("de-DE")}) liegen.`,
            );
            return;
        }

        try {
            const updateData: Partial<Task> = {
                title: editTitle.trim(),
                priority: editPriority,
                dueDate: editDueDate,
                description: editDescription.trim() || "",
            };

            await updateTask(task.id, updateData);
            await new Promise((resolve) => setTimeout(resolve, 100));
            const refreshedTask = await getTaskById(task.id);

            setTask({ ...refreshedTask });
            setIsEditing(false);
            setError(null);
            setTitleError("");
            setDueDateError("");
        } catch (e) {
            console.error("Failed to update task:", e);
            setError("Aufgabe konnte nicht aktualisiert werden.");
        }
    };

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
            // Erst prüfen , ob der kommnetar schon existiert , weil kommentar gleichzeitig von socket und Api kommt
            setComments((prev) => {
                const exists = prev.some((c) => c.id === created.id);
                if (exists) return prev; // Falls der socket listener schneller war
                return [...prev, created];
            });

            setNewComment("");
        } catch (e) {
            console.error(e);
            setError("Kommentar konnte nicht erstellt werden.");
        } finally {
            setIsSubmittingComment(false);
        }
    }

    async function handleConfirmDelete() {
        if (deleteTargetId === null) return;
        await deleteComment(deleteTargetId);
        setComments((prev) => removeCommentWithReplies(prev, deleteTargetId));
        setDeleteTargetId(null);
    }

    /* -------------------- Render states -------------------- */
    if (loading) return <div className="p-8">Lade Aufgabe…</div>;
    if (error || !task) return <div className="p-8 text-red-600">{error}</div>;

    /* -------------------- Render -------------------- */

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-sm transition-colors mb-3 cursor-pointer"
                style={{ color: colors.primary }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
            >
                <ArrowLeft size={16} />
                Zurück
            </button>

            <div className="space-y-8">
                {/* ===== Task Details ===== */}
                <div className="bg-white rounded-lg shadow p-6 relative">
                    {isEditing ? (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center mb-4">
                                <h2
                                    className="text-xl font-semibold"
                                    style={{ color: colors.contentText }}
                                >
                                    Aufgabe bearbeiten
                                </h2>
                                {user && project?.createdByUserId === user.id && (
                                    <DeleteTaskButton
                                        taskId={task.id}
                                        taskTitle={task.title}
                                        onDeleteSuccess={() => navigate(`/project/${project.id}`)}
                                    />
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Titel
                                </label>
                                <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) => {
                                        setEditTitle(e.target.value);
                                        if (titleError) setTitleError("");
                                    }}
                                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                                        titleError ? "border-red-500" : "border-gray-300"
                                    }`}
                                />
                                {titleError && (
                                    <p className="text-red-500 text-sm mt-1">{titleError}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Priorität
                                </label>
                                <select
                                    value={editPriority}
                                    onChange={(e) =>
                                        setEditPriority(e.target.value as "low" | "medium" | "high")
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="low">Niedrig</option>
                                    <option value="medium">Mittel</option>
                                    <option value="high">Hoch</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Fälligkeitsdatum
                                </label>
                                <input
                                    type="date"
                                    value={editDueDate}
                                    onChange={(e) => {
                                        setEditDueDate(e.target.value);
                                        if (dueDateError) setDueDateError("");
                                    }}
                                    min={
                                        task?.startDate > (project?.startDate || "")
                                            ? task.startDate.split("T")[0]
                                            : project?.startDate.split("T")[0]
                                    }
                                    max={project?.dueDate.split("T")[0]}
                                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                                        dueDateError ? "border-red-500" : "border-gray-300"
                                    }`}
                                />
                                {dueDateError && (
                                    <p className="text-red-500 text-sm mt-1">{dueDateError}</p>
                                )}
                                {project && (
                                    <p className="text-xs text-gray-500 mt-1">
                                        Projektfälligkeitsdatum:{" "}
                                        {new Date(project.dueDate).toLocaleDateString("de-DE")}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Beschreibung
                                </label>
                                <textarea
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    rows={4}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={handleSaveEdit}
                                    className="px-4 py-2 text-white rounded-md"
                                    style={{ backgroundColor: colors.primary }}
                                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                                >
                                    Speichern
                                </button>
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="px-4 py-2 rounded-md"
                                    style={{
                                        backgroundColor: colors.disabled,
                                        color: colors.contentText,
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                                >
                                    Abbrechen
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-between items-start mb-4 gap-4">
                                <h2 className="text-3xl font-bold">{task.title}</h2>
                                {user && project?.createdByUserId === user.id && (
                                    <DeleteTaskButton
                                        taskId={task.id}
                                        taskTitle={task.title}
                                        onDeleteSuccess={() => navigate(`/project/${project.id}`)}
                                    />
                                )}
                            </div>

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
                                {task.description && (
                                    <div>
                                        <span className="text-gray-500">Beschreibung </span>
                                        <div className="font-semibold">{task.description}</div>
                                    </div>
                                )}
                            </div>

                            {user && project?.createdByUserId === user.id && (
                                <div className="flex justify-end mt-4">
                                    <button
                                        onClick={handleEdit}
                                        className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-md transition-colors"
                                        style={{
                                            backgroundColor: colors.disabled,
                                            color: colors.contentText,
                                        }}
                                        onMouseEnter={(e) =>
                                            (e.currentTarget.style.opacity = "0.8")
                                        }
                                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                                        title="Bearbeiten"
                                    >
                                        <Edit2 size={16} />
                                        Bearbeiten
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ===== Assignees ===== */}
                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-lg font-semibold">Zugewiesener Benutzer</h3>
                        {user && project?.createdByUserId === user.id && (
                            <button
                                onClick={() => setIsAssignModalOpen(true)}
                                className="px-3 py-1 text-sm text-white rounded"
                                style={{ backgroundColor: colors.primary }}
                                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                            >
                                {assignees.length > 0 ? "Benutzer ändern" : "+ Benutzer zuweisen"}
                            </button>
                        )}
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
                                    {user && project?.createdByUserId === user.id && (
                                        <button
                                            onClick={() => handleUnassignUser(a.userId)}
                                            className="text-xs hover:underline"
                                            style={{ color: colors.error }}
                                        >
                                            Entfernen
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 italic">Kein Benutzer zugewiesen</p>
                    )}
                </div>

                {/* ===== Comments ===== */}
                <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-xl font-semibold mb-4">Kommentare ({comments.length})</h3>

                    <div className="space-y-3 mb-4">
                        {renderComments(buildCommentTree(comments), projectUsers)}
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
                                className="px-4 py-2 text-white rounded disabled:opacity-50"
                                style={{ backgroundColor: colors.primary }}
                                onMouseEnter={(e) =>
                                    !(!newComment.trim() || isSubmittingComment) &&
                                    (e.currentTarget.style.opacity = "0.9")
                                }
                                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                            >
                                Kommentar hinzufügen
                            </button>
                        </form>
                    )}
                </div>
                {/* Delete Modal */}
                {deleteTargetId !== null && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
                        <div className="bg-white p-6 rounded shadow max-w-sm w-full">
                            <h3 className="font-semibold mb-2">Kommentar löschen?</h3>
                            <p className="text-sm mb-4">
                                Dieser Kommentar und alle Antworten werden gelöscht.
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={() => setDeleteTargetId(null)}
                                    className="px-3 py-1 rounded"
                                    style={{
                                        backgroundColor: "#ffffff",
                                        color: colors.contentText,
                                        border: `1px solid ${colors.border}`,
                                    }}
                                    onMouseEnter={(e) =>
                                        (e.currentTarget.style.backgroundColor = colors.hover)
                                    }
                                    onMouseLeave={(e) =>
                                        (e.currentTarget.style.backgroundColor = "#ffffff")
                                    }
                                >
                                    Abbrechen
                                </button>
                                <button
                                    onClick={handleConfirmDelete}
                                    className="text-white px-3 py-1 rounded"
                                    style={{ backgroundColor: colors.error }}
                                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                                >
                                    Löschen
                                </button>
                            </div>
                        </div>
                    </div>
                )}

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
        </div>
    );
}