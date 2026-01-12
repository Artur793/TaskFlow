import { useState, useEffect } from "react";
import { DndContext,type DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core";
import { Link } from "react-router-dom";
import { updateTaskStatus } from "../api/tasks.api";
import type { Task } from "../api/tasks.api";
import DeleteTaskButton from "./DeleteTaskButton";

// --- Draggable Task Card ---
function DraggableTaskCard({ task, onDelete }: { task: Task; onDelete: (id: number) => void }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `task-${task.id}`,
    data: { task },
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 999,
  } : undefined;

  const priorityColor = 
    task.priority === "high" ? "bg-red-100 text-red-800" :
    task.priority === "medium" ? "bg-orange-100 text-orange-800" :
    "bg-gray-100 text-gray-800";

    return (
      <div
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        className="z-10 bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow touch-none select-none group"
      >
        {/* Header mit Title und Trash Button */}
        <div className="flex justify-between items-start mb-2">
          <span className="font-medium text-sm text-gray-900 line-clamp-2 leading-snug mr-2">
              {task.title}
          </span>
          
          {/* Hier ist der neue Button oben rechts */}
          <DeleteTaskButton 
              taskId={task.id} 
              taskTitle={task.title} 
              onDeleteSuccess={onDelete} 
          />
        </div>

        <div className="flex justify-between items-center text-xs mt-2">
           <span className={`px-2 py-0.5 rounded-full font-medium ${priorityColor}`}>
             {task.priority === 'high' ? 'Hoch' : task.priority === 'medium' ? 'Mittel' : 'Niedrig'}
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

// --- Droppable Column ---
function TaskColumn({ 
    status, 
    title, 
    tasks, 
    onDeleteTask 
}: { 
    status: "todo" | "in_progress" | "done"; 
    title: string; 
    tasks: Task[];
    onDeleteTask: (id: number) => void;
}) {
    const { setNodeRef, isOver } = useDroppable({
      id: status,
    });

  const headerColors = {
    todo: "bg-blue-100 text-blue-800 border-blue-200",
    in_progress: "bg-orange-100 text-orange-800 border-orange-200",
    done: "bg-green-100 text-green-800 border-green-200",
  };

  return (
    <div 
      ref={setNodeRef} 
      className={`flex flex-col flex-1 min-w-[280px] max-w-[350px] bg-slate-50/80 rounded-xl border border-slate-200 transition-colors min-h-64 ${
        isOver ? "ring-2 ring-indigo-400 bg-indigo-50/50" : ""
      }`}
    >
      <div className={`p-3 rounded-t-xl border-b ${headerColors[status]} flex justify-between items-center sticky top-0`}>
        <h4 className="text-sm font-bold uppercase tracking-wide">
          {title}
        </h4>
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
}

export default function ProjectKanbanBoard({ initialTasks, onTaskUpdate, onTaskDelete }: ProjectKanbanBoardProps) {
  // Lokaler State für sofortiges UI-Feedback
  const [tasks, setTasks] = useState<Task[]>(initialTasks);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return; 

    const taskId = Number(active.id.toString().replace("task-", ""));
    const newStatus = over.id as "todo" | "in_progress" | "done";
    
    const currentTask = tasks.find(t => t.id === taskId);
    if (!currentTask || currentTask.status === newStatus) return;

    // 1. Optimistic Update (UI sofort aktualisieren)
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    onTaskUpdate(taskId, newStatus);

    // 2. API Call im Hintergrund
    try {
        await updateTaskStatus(taskId, newStatus);
      } catch (error) {
        console.error("Fehler beim Verschieben:", error);
        alert("Status konnte nicht gespeichert werden.");
      }
    };

    const handleTaskDelete = (deletedTaskId: number) => {
      setTasks(prev => prev.filter(t => t.id !== deletedTaskId));
      if (onTaskDelete) {
        onTaskDelete(deletedTaskId);
    }
  };

  // Tasks gruppieren
  const todoTasks = tasks.filter((t) => t.status === "todo");
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
  const doneTasks = tasks.filter((t) => t.status === "done");

  return (
    <DndContext onDragEnd={handleDragEnd}>
        <div className="flex flex-col md:flex-row gap-4 p-4 overflow-hidden">
            <TaskColumn status="todo" title="Zu erledigen" tasks={todoTasks} onDeleteTask={handleTaskDelete}/>
            <TaskColumn status="in_progress" title="In Bearbeitung" tasks={inProgressTasks} onDeleteTask={handleTaskDelete}/>
            <TaskColumn status="done" title="Erledigt" tasks={doneTasks} onDeleteTask={handleTaskDelete}/>
        </div>
    </DndContext>
  );
}