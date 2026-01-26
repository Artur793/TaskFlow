// client/src/components/ProjectKanbanBoard.tsx
import { useState, useEffect } from "react";
import {
    DndContext,
    type DragEndEvent,
    type DragStartEvent,
    useDraggable,
    useDroppable,
    DragOverlay,
} from "@dnd-kit/core";
import { Link } from "react-router-dom";
import { updateTaskStatus } from "../api/tasks.api";
import type { Task } from "../api/taskAssignments.api"; // Importpfad ggf. anpassen, falls Task woanders liegt, aber Typ muss übereinstimmen
import { getUsersForTask, type TaskAssignmentUser } from "../api/taskAssignments.api";
import { Modal } from "./MemberModal";

// --- 1. Reine UI-Komponente ---
function TaskCard({ task, isOverlay = false }: { task: Task; isOverlay?: boolean }) {
    const [assignedUser, setAssignedUser] = useState<TaskAssignmentUser["user"] | null>(null);
    const [showMemberModal, setShowMemberModal] = useState(false);

    useEffect(() => {
        // Laden des zugewiesenen Users für diesen Task
        getUsersForTask(task.id)
            .then((assignments) => {
                if (assignments && assignments.length > 0) {
                    // Wir nehmen an, dass im Kanban-Board ein Haupt-Assignee existiert (der erste)
                    setAssignedUser(assignments[0].user);
                } else {
                    setAssignedUser(null);
                }
            })
            .catch((err) => console.error("Failed to load task user", err));
    }, [task.id]);

    const priorityColor =
        task.priority === "high"
            ? "bg-red-100 text-red-800"
            : task.priority === "medium"
              ? "bg-orange-100 text-orange-800"
              : "bg-gray-100 text-gray-800";

    return (
        <>
            <div
                className={`bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-3 touch-none select-none group ${isOverlay ? "shadow-2xl scale-105 cursor-grabbing" : "hover:shadow-md cursor-grab active:cursor-grabbing"}`}
            >
                <div className="flex justify-between items-start mb-2">
                    <span className="font-medium text-sm text-gray-900 line-clamp-2 leading-snug mr-2">
                        {task.title}
                    </span>

                    {assignedUser && (
                        <div
                            className="shrink-0 cursor-pointer transition-transform hover:scale-110"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowMemberModal(true);
                            }}
                        >
                            {assignedUser.imageUrl ? (
                                <img
                                    src={assignedUser.imageUrl}
                                    alt={`${assignedUser.firstName} ${assignedUser.lastName}`}
                                    className="h-8 w-8 rounded-full object-cover border border-gray-200"
                                />
                            ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 border border-indigo-200">
                                    {assignedUser.firstName?.[0] ?? ""}
                                    {assignedUser.lastName?.[0] ?? ""}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex justify-between items-center text-xs mt-2">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${priorityColor}`}>
                        {task.priority === "high"
                            ? "Hoch"
                            : task.priority === "medium"
                              ? "Mittel"
                              : "Niedrig"}
                    </span>
                    <Link
                        to={`/task/${task.id}`}
                        className="text-indigo-600 hover:text-indigo-800 font-medium"
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        Details
                    </Link>
                </div>
            </div>

            {assignedUser && (
                <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <Modal
                        open={showMemberModal}
                        onClose={() => setShowMemberModal(false)}
                        user={assignedUser}
                    />
                </div>
            )}
        </>
    );
}

// --- 2. Draggable Wrapper ---
function DraggableTaskCard({ task }: { task: Task }) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `task-${task.id}`,
        data: { task },
    });

    // Stil anpassen wenn gezogen wird
    const style = {
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
            <TaskCard task={task} />
        </div>
    );
}

// --- 3. Column ---
function TaskColumn({
    status,
    title,
    tasks,
}: {
    status: "todo" | "in_progress" | "done" | "unsuccessful";
    title: string;
    tasks: Task[];
}) {
    const { setNodeRef, isOver } = useDroppable({
        id: status,
    });

    const headerColors = {
        todo: "bg-blue-100 text-blue-800 border-blue-200",
        in_progress: "bg-orange-100 text-orange-800 border-orange-200",
        done: "bg-green-100 text-green-800 border-green-200",
        unsuccessful: "bg-gray-200 text-gray-800 border-gray-300",
    };

    return (
        <div
            ref={setNodeRef}
            className={`flex flex-col flex-1 min-w-70 max-w-87.5 bg-slate-50/80 rounded-xl border border-slate-200 transition-colors min-h-64 ${
                isOver ? "ring-2 ring-indigo-400 bg-indigo-50/50" : ""
            }`}
        >
            <div
                className={`p-3 rounded-t-xl border-b ${headerColors[status]} flex justify-between items-center sticky top-0 bg-opacity-90 backdrop-blur-sm z-10`}
            >
                <h4 className="text-sm font-bold uppercase tracking-wide">{title}</h4>
                <span className="bg-white/60 px-2 py-0.5 rounded-full text-xs font-bold min-w-6 text-center">
                    {tasks.length}
                </span>
            </div>
            <div className="space-y-1 p-3 overflow-y-auto max-h-100 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                {tasks.map((task) => (
                    <DraggableTaskCard key={task.id} task={task} />
                ))}
                {tasks.length === 0 && (
                    <div className="h-64 rounded-lg flex items-center justify-center text-gray-400 text-sm italic">
                        Leer
                    </div>
                )}
            </div>
        </div>
    );
}

// --- Main Component ---
interface ProjectKanbanBoardProps {
    initialTasks: Task[];
    projectId: number;
    onTaskUpdate: (
        taskId: number,
        newStatus: "todo" | "in_progress" | "done" | "unsuccessful",
    ) => void;
}

export default function ProjectKanbanBoard({
    initialTasks,
    onTaskUpdate,
}: ProjectKanbanBoardProps) {
    const [tasks, setTasks] = useState<Task[]>(initialTasks);
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    useEffect(() => {
        setTasks(initialTasks);
    }, [initialTasks]);

    const handleDragStart = (event: DragStartEvent) => {
        if (event.active.data.current?.task) {
            setActiveTask(event.active.data.current.task);
        }
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        setActiveTask(null);

        const { active, over } = event;
        if (!over) return;

        const taskId = Number(active.id.toString().replace("task-", ""));
        const newStatus = over.id as "todo" | "in_progress" | "done" | "unsuccessful";

        const currentTask = tasks.find((t) => t.id === taskId);
        if (!currentTask || currentTask.status === newStatus) return;

        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));

        onTaskUpdate(taskId, newStatus);

        try {
            // Hinweis: Typecast ggf. nötig falls api/tasks.api.ts noch den alten Typ hat
            await updateTaskStatus(taskId, newStatus as any);
        } catch (error) {
            console.error("Fehler beim Verschieben:", error);
            alert("Status konnte nicht gespeichert werden.");
        }
    };

    const todoTasks = tasks.filter((t) => t.status === "todo");
    const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
    const doneTasks = tasks.filter((t) => t.status === "done");
    const unsuccessfulTasks = tasks.filter((t) => t.status === "unsuccessful");

    return (
        <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex flex-col md:flex-row gap-4 p-4 overflow-x-auto">
                <TaskColumn status="todo" title="Zu erledigen" tasks={todoTasks} />
                <TaskColumn status="in_progress" title="In Bearbeitung" tasks={inProgressTasks} />
                <TaskColumn status="done" title="Erledigt" tasks={doneTasks} />
                <TaskColumn
                    status="unsuccessful"
                    title="Nicht erfolgreich"
                    tasks={unsuccessfulTasks}
                />
            </div>

            <DragOverlay>
                {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
            </DragOverlay>
        </DndContext>
    );
}
