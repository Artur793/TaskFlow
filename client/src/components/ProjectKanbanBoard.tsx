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
import type { Task } from "../api/tasks.api";
import DeleteTaskButton from "./DeleteTaskButton";

// --- 1. Reine UI-Komponente ---
function TaskCard({
    task,
    onDelete,
    isOverlay = false,
    showDelete = true,
}: {
    task: Task;
    onDelete?: (id: number) => void;
    isOverlay?: boolean;
    showDelete?: boolean;
}) {
    const priorityColor =
        task.priority === "high"
            ? "bg-red-100 text-red-800"
            : task.priority === "medium"
              ? "bg-orange-100 text-orange-800"
              : "bg-gray-100 text-gray-800";

    return (
        <div
            className={`bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-3 touch-none select-none group ${isOverlay ? "shadow-2xl scale-105 cursor-grabbing" : "hover:shadow-md cursor-grab active:cursor-grabbing"}`}
        >
            <div className="flex justify-between items-start mb-2">
                <span className="font-medium text-sm text-gray-900 line-clamp-2 leading-snug mr-2">
                    {task.title}
                </span>

                {/* Delete Button nur anzeigen wenn onDelete existiert und showDelete true ist */}
                {onDelete && showDelete && (
                    <DeleteTaskButton
                        taskId={task.id}
                        taskTitle={task.title}
                        onDeleteSuccess={onDelete}
                    />
                )}
            </div>

            {/* Priorität und Details Link */}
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
    );
}

// --- 2. Draggable Wrapper ---
function DraggableTaskCard({
    task,
    onDelete,
    showDelete = true,
}: {
    task: Task;
    onDelete: (id: number) => void;
    showDelete?: boolean;
}) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `task-${task.id}`,
        data: { task },
    });

    // Stil anpassen wenn gezogen wird
    const style = {
        opacity: isDragging ? 0.3 : 1,
    };

    // Rendern der TaskCard mit Drag-and-Drop-Funktionalität
    return (
        <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
            <TaskCard task={task} onDelete={onDelete} showDelete={showDelete} />
        </div>
    );
}

// --- 3. Column ---
function TaskColumn({
    status,
    title,
    tasks,
    onDeleteTask,
    showDelete = true,
}: {
    status: "todo" | "in_progress" | "done";
    title: string;
    tasks: Task[];
    onDeleteTask: (id: number) => void;
    showDelete?: boolean;
}) {
    const { setNodeRef, isOver } = useDroppable({
        id: status,
    });

    const headerColors = {
        todo: "bg-blue-100 text-blue-800 border-blue-200",
        in_progress: "bg-orange-100 text-orange-800 border-orange-200",
        done: "bg-green-100 text-green-800 border-green-200",
    };

    // Rendern der Spalte mit Aufgaben
    return (
        <div
            ref={setNodeRef}
            className={`flex flex-col flex-1 min-w-[280px] max-w-[350px] bg-slate-50/80 rounded-xl border border-slate-200 transition-colors min-h-64 ${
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
            <div className="space-y-1 p-3">
                {tasks.map((task) => (
                    <DraggableTaskCard
                        key={task.id}
                        task={task}
                        onDelete={onDeleteTask}
                        showDelete={showDelete}
                    />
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
    onTaskUpdate: (taskId: number, newStatus: "todo" | "in_progress" | "done") => void;
    onTaskDelete?: (taskId: number) => void;
    isAdmin?: boolean;
}

export default function ProjectKanbanBoard({
    initialTasks,
    onTaskUpdate,
    onTaskDelete,
    isAdmin = false,
}: ProjectKanbanBoardProps) {
    const [tasks, setTasks] = useState<Task[]>(initialTasks);
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    // Synchronisieren der Tasks wenn initialTasks sich ändert
    useEffect(() => {
        setTasks(initialTasks);
    }, [initialTasks]);

    // Speichern welcher Task gerade gezogen wird
    const handleDragStart = (event: DragStartEvent) => {
        if (event.active.data.current?.task) {
            setActiveTask(event.active.data.current.task);
        }
    };

    // Handle Drag End: Status aktualisieren und API-Aufruf
    const handleDragEnd = async (event: DragEndEvent) => {
        setActiveTask(null);

        // Wenn nicht über einem gültigen Drop-Bereich losgelassen, nichts tun
        const { active, over } = event;
        if (!over) return;

        const taskId = Number(active.id.toString().replace("task-", ""));
        const newStatus = over.id as "todo" | "in_progress" | "done";

        const currentTask = tasks.find((t) => t.id === taskId);
        if (!currentTask || currentTask.status === newStatus) return;

        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));

        onTaskUpdate(taskId, newStatus);

        try {
            await updateTaskStatus(taskId, newStatus);
        } catch (error) {
            console.error("Fehler beim Verschieben:", error);
            alert("Status konnte nicht gespeichert werden.");
        }
    };

    const handleTaskDelete = (deletedTaskId: number) => {
        setTasks((prev) => prev.filter((t) => t.id !== deletedTaskId));
        if (onTaskDelete) {
            onTaskDelete(deletedTaskId);
        }
    };

    const todoTasks = tasks.filter((t) => t.status === "todo");
    const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
    const doneTasks = tasks.filter((t) => t.status === "done");

    // Rendern des Kanban-Boards mit Drag-and-Drop
    return (
        <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="flex flex-col md:flex-row gap-4 p-4">
                <TaskColumn
                    status="todo"
                    title="Zu erledigen"
                    tasks={todoTasks}
                    onDeleteTask={handleTaskDelete}
                    showDelete={isAdmin}
                />
                <TaskColumn
                    status="in_progress"
                    title="In Bearbeitung"
                    tasks={inProgressTasks}
                    onDeleteTask={handleTaskDelete}
                    showDelete={isAdmin}
                />
                <TaskColumn
                    status="done"
                    title="Erledigt"
                    tasks={doneTasks}
                    onDeleteTask={handleTaskDelete}
                    showDelete={isAdmin}
                />
            </div>

            {/* DragOverlay rendert den Task global über allem anderen */}
            <DragOverlay>
                {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
            </DragOverlay>
        </DndContext>
    );
}
