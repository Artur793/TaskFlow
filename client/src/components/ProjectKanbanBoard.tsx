// client/src/components/ProjectKanbanBoard.tsx
import { useState, useEffect, useMemo } from "react";
import {
    DndContext,
    type DragEndEvent,
    type DragStartEvent,
    type DragOverEvent,
    DragOverlay,
    useSensor,
    useSensors,
    PointerSensor,
    closestCorners,
} from "@dnd-kit/core";
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
    arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "react-router-dom";
import { moveTask, type Task } from "../api/tasks.api";
import { getUsersForTask, type TaskAssignmentUser } from "../api/taskAssignments.api";
import { Modal } from "./MemberModal";

// --- 1. Reine UI-Komponente (Das Aussehen der Karte) ---
function TaskCard({ task, isOverlay = false }: { task: Task; isOverlay?: boolean }) {
    const [assignedUser, setAssignedUser] = useState<(TaskAssignmentUser["user"] & { userId: number }) | null>(null);
    const [showMemberModal, setShowMemberModal] = useState(false);

    useEffect(() => {
        getUsersForTask(task.id)
            .then((assignments) => {
                if (assignments && assignments.length > 0) {
                    const assignment = assignments[0];
                    setAssignedUser({
                        ...assignment.user,
                        userId: assignment.userId,
                    });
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
                className={`bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-3 touch-none select-none group h-auto ${isOverlay ? "shadow-2xl scale-105 cursor-grabbing" : "hover:shadow-md cursor-grab active:cursor-grabbing"}`}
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
                        data-testid={`task-details-link-${task.id}`}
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
                        user={{
                            userId: assignedUser.id,
                            firstName: assignedUser.firstName,
                            lastName: assignedUser.lastName,
                            email: assignedUser.email,
                            imageUrl: assignedUser.imageUrl ?? null,
                            phoneNumber: assignedUser.phoneNumber ?? "",
                        }}
                    />
                </div>
            )}
        </>
    );
}

// --- 2. Sortable Wrapper (Logik für Drag & Drop) ---
function SortableTaskCard({ task }: { task: Task }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: task.id,
        data: {
            type: "Task",
            task,
        },
    });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
    };

    if (isDragging) {
        return (
            <div
                ref={setNodeRef}
                style={style}
                className="bg-gray-50 border-2 border-indigo-500 border-dashed rounded-lg h-25 mb-3 opacity-50"
            />
        );
    }

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <TaskCard task={task} />
        </div>
    );
}

// --- 3. Column (Container) ---
function TaskColumn({
    status,
    title,
    tasks,
}: {
    status: "todo" | "in_progress" | "done" | "unsuccessful";
    title: string;
    tasks: Task[];
}) {
    // Die Spalte ist auch ein Sortable (damit man Tasks in leere Spalten droppen kann)
    const { setNodeRef, isOver } = useSortable({
        id: status,
        data: {
            type: "Column",
            status,
        },
    });

    const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);

    const headerColors = {
        todo: "bg-blue-100 text-blue-800 border-blue-200",
        in_progress: "bg-orange-100 text-orange-800 border-orange-200",
        done: "bg-green-100 text-green-800 border-green-200",
        unsuccessful: "bg-gray-200 text-gray-800 border-gray-300",
    };

    return (
        <div
            ref={setNodeRef}
            className={`flex flex-col w-full h-full bg-slate-50/80 rounded-xl border border-slate-200 transition-colors min-h-75 ${
                isOver ? "ring-2 ring-indigo-400 bg-indigo-50/50" : ""
            }`}
        >
            <div
                className={`p-3 rounded-t-xl border-b ${headerColors[status]} flex justify-between items-center sticky top-0 bg-opacity-90 backdrop-blur-sm z-10 mb-2`}
            >
                <h4 className="text-sm font-bold uppercase tracking-wide">{title}</h4>
                <span className="bg-white/60 px-2 py-0.5 rounded-full text-xs font-bold min-w-6 text-center">
                    {tasks.length}
                </span>
            </div>

            <div className="flex-1 p-2 overflow-y-auto max-h-100 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent flex flex-col gap-0">
                <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
                    {tasks.map((task) => (
                        <SortableTaskCard key={task.id} task={task} />
                    ))}
                </SortableContext>
                
                {tasks.length === 0 && !isOver && (
                   <div className="h-32 flex items-center justify-center text-gray-400 text-sm italic">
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
    // Callback für Parent ist hier optionaler, da wir die API direkt aufrufen, 
    // aber gut um den State oben synchron zu halten falls nötig
    onTaskUpdate?: (taskId: number, status: string) => void; 
}

export default function ProjectKanbanBoard({ initialTasks, onTaskUpdate }: ProjectKanbanBoardProps) {
    // 1. Initial sortieren nach Position
    const [tasks, setTasks] = useState<Task[]>(
        [...initialTasks].sort((a, b) => a.position - b.position)
    );
    const [activeTask, setActiveTask] = useState<Task | null>(null);

    // Sensoren konfigurieren (Verhindert Drag beim reinen Klicken auf Buttons)
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5, // Muss 5px bewegt werden bevor Drag startet
            },
        })
    );

    // --- Drag Start ---
    const handleDragStart = (event: DragStartEvent) => {
        if (event.active.data.current?.type === "Task") {
            setActiveTask(event.active.data.current.task);
        }
    };

    // --- Drag Over (Bewegung zwischen Spalten simulieren) ---
    const handleDragOver = (event: DragOverEvent) => {
        const { active, over } = event;
        if (!over) return;

        const activeId = active.id;
        const overId = over.id;

        // Wenn wir über dem gleichen Element sind → abbruch
        if (activeId === overId) return;

        const isActiveTask = active.data.current?.type === "Task";
        const isOverTask = over.data.current?.type === "Task";
        // Spalten haben als ID ihren status-string (z.B. "todo")
        const isOverColumn = over.data.current?.type === "Column"; 

        if (!isActiveTask) return;

        // Szenario 1: Über einen anderen Task ziehen
        if (isActiveTask && isOverTask) {
            setTasks((items) => {
                const activeIndex = items.findIndex((t) => t.id === activeId);
                const overIndex = items.findIndex((t) => t.id === overId);

                if (items[activeIndex].status !== items[overIndex].status) {
                    // Status im Frontend sofort ändern für flüssige UI
                    items[activeIndex].status = items[overIndex].status;
                    return arrayMove(items, activeIndex, overIndex - 1); // Ein bisschen Hack, hilft gegen Flackern
                }

                // Nur Array neu ordnen für visuelles Feedback
                return arrayMove(items, activeIndex, overIndex);
            });
        }

        // Szenario 2: Über eine leere Spalte ziehen
        if (isActiveTask && isOverColumn) {
            setTasks((items) => {
                const activeIndex = items.findIndex((t) => t.id === activeId);
                const newStatus = overId as Task["status"];

                if (items[activeIndex].status !== newStatus) {
                    items[activeIndex].status = newStatus;
                    // Move to end of array to be safe, actual order done in dragEnd
                    return arrayMove(items, activeIndex, activeIndex); 
                }
                return items;
            });
        }
    };

    // --- Drag End (Finale Logik: Position berechnen & API Call) ---
    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveTask(null);

        if (!over) return;

        const activeId = Number(active.id);
        const overId = over.id;

        // 1. Array kopieren (wir arbeiten auf dem aktuellen Stand von handleDragOver)
        let newTasks = [...tasks];
        const activeTask = newTasks.find(t => t.id === activeId);
        if (!activeTask) return;

        // 2. Ziel-Status ermitteln
        const isOverColumn = over.data.current?.type === "Column";
        const overTask = newTasks.find((t) => t.id === overId);
        
        const targetStatus = isOverColumn
            ? (over.id as Task["status"])
            : (overTask?.status || activeTask.status);

        // Status im Objekt aktualisieren
        activeTask.status = targetStatus;

        // 3. Finale Sortierung anwenden
        // Wenn wir auf einen Task gedroppt haben, stellen wir sicher, dass das Array-Index-Update stimmt.
        // (handleDragOver macht das meistens schon, aber DragEnd ist der Commit)
        const activeIndex = newTasks.findIndex(t => t.id === activeId);
        
        if (isOverColumn) {
            // Drop auf Spalten-Hintergrund: Wir schieben den Task im Array ganz nach hinten in dieser Spalte
            // Entweder wir lassen es so (falls dragOver schon griff) oder wir erzwingen es hier.
            // Einfachheitshalber: Wir lassen die Positionierung Berechnung unten den Rest machen.
        } else {
             // Drop auf Task: arrayMove ausführen
             const overIndex = newTasks.findIndex(t => t.id === overId);
             if (activeIndex !== overIndex && overIndex !== -1) {
                 newTasks = arrayMove(newTasks, activeIndex, overIndex);
             }
        }

        // 4. Fractional Indexing Berechnung
        // Wir holen uns die Tasks der Zielspalte in der REIHENFOLGE WIE SIE JETZT IM ARRAY SIND
        const columnTasks = newTasks.filter(t => t.status === targetStatus);
        const indexInColumn = columnTasks.findIndex(t => t.id === activeId);

        let newPosition = 0;

        // Logik: Wo bin ich gelandet?
        // Fall: Drop auf Spalte (Background) -> Ans Ende
        if (isOverColumn) {
            const maxPos = columnTasks.reduce((max, t) => (t.id === activeId ? max : Math.max(max, t.position)), 0);
            newPosition = maxPos + 1000;
        } 
        // Fall: Drop zwischen Tasks
        else {
            const prevTask = columnTasks[indexInColumn - 1]; // Der Task, der im Array VOR mir steht
            const nextTask = columnTasks[indexInColumn + 1]; // Der Task, der im Array NACH mir steht

            if (!prevTask && !nextTask) {
                newPosition = 1000; // Einziger Task
            } else if (!prevTask && nextTask) {
                newPosition = nextTask.position / 2; // Ganz oben
            } else if (prevTask && !nextTask) {
                newPosition = prevTask.position + 1000; // Ganz unten (eigentlich wie max + 1000)
            } else if (prevTask && nextTask) {
                newPosition = (prevTask.position + nextTask.position) / 2; // Mitte
            } else {
                // Fallback (sollte nicht eintreten)
                newPosition = activeTask.position;
            }
        }

        // Runden
        newPosition = Number(newPosition.toFixed(4));
        console.log(`Saved: ID ${activeId} (${activeTask.title}) to Pos ${newPosition}`);

        // 5. State update & API
        const finalTasks = newTasks.map(t => 
             t.id === activeId ? { ...t, position: newPosition } : t
        );
        
        setTasks(finalTasks);
        if(onTaskUpdate) onTaskUpdate(activeId, targetStatus);

        try {
            await moveTask(activeId, targetStatus, newPosition);
        } catch (error) {
            console.error("Failed to save move", error);
        }
    };

    // Helper zum Filtern der Spalten
    const getTasksByStatus = (status: string) => 
        tasks
          .filter((t) => t.status === status)

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 p-4 items-start">
                <TaskColumn 
                    status="todo" 
                    title="Zu erledigen" 
                    tasks={getTasksByStatus("todo")} 
                />
                <TaskColumn 
                    status="in_progress" 
                    title="In Bearbeitung" 
                    tasks={getTasksByStatus("in_progress")} 
                />
                <TaskColumn 
                    status="done" 
                    title="Erledigt" 
                    tasks={getTasksByStatus("done")} 
                />
                <TaskColumn 
                    status="unsuccessful" 
                    title="Nicht erfolgreich" 
                    tasks={getTasksByStatus("unsuccessful")} 
                />
            </div>

            <DragOverlay>
                {activeTask ? (
                     // Hier zeigen wir einfach die normale Karte an, aber etwas gedreht für "Lifting"-Effekt
                    <div className="cursor-grabbing w-75">
                        <TaskCard task={activeTask} isOverlay /> 
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}