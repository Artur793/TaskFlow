// src/pages/Project.tsx
import { useEffect, useState } from "react";
import { useParams, Link , useNavigate } from "react-router-dom";
import { Users, Calendar, CheckSquare } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { useColor } from "../providers/useColor";
import TaskFormModal, { type TaskFormData } from "../components/TaskFormModal";
import DeleteProjectButton from "../components/DeleteProjectButton";
import ProjectKanbanBoard from "../components/ProjectKanbanBoard";
import AddMemberModal from "../components/AddMemberModal";
import ProjectFiles from "../components/ProjectFiles";

import { getProjectById, type Project } from "../api/projects.api";
import { createTask } from "../api/tasks.api";
import { getProjectMembers, type ProjectMember } from "../api/projectMembers.api";
import { assignUserToTask } from "../api/taskAssignments.api";

export default function ProjectPage() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const projectId = Number(id);

    const [project, setProject] = useState<Project | null>(null);
    const [members, setMembers] = useState<ProjectMember[]>([]);
    const usersForTasks = members.map((m) => ({
        id: m.userId,
        firstName: m.firstName ?? "",
        lastName: m.lastName ?? "",
        email: m.email,
        imageUrl: m.imageUrl ?? undefined,
    }));
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
    const colors = useColor();
    const navigate = useNavigate();

    // -----------------------------
    // Load Data
    // -----------------------------
    useEffect(() => {
        if (!id) return;

        const load = async () => {
            try {
                const [projectData, membersData] = await Promise.all([
                    getProjectById(projectId),
                    getProjectMembers(projectId),
                ]);

                setProject(projectData);
                setMembers(membersData);
            } catch (err) {
                console.error(err);
                setError(err instanceof Error ? err.message : "Daten konnten nicht geladen werden");
            } finally {
                setIsLoading(false);
            }
        };

        void load();
    }, [id, projectId]);

    const handleMemberChanged = async () => {
        if (!id) return;
        const updatedMembers = await getProjectMembers(projectId);
        setMembers(updatedMembers);
    };

    const handleCreateTask = async (formData: TaskFormData) => {
        if (!project) return;
        try {
            const { assigneeId, ...rest } = formData;

            // 1) Task erstellen
            const newTask = await createTask({ ...rest, projectId: project.id });

            // 2) Falls Verantwortliche Person gewählt wurde, direkt zuweisen
            if (assigneeId != null) {
                await assignUserToTask(newTask.id, assigneeId);
            }

            // 3) Task in lokalen State aufnehmen
            setProject((prev) =>
                prev ? { ...prev, tasks: [...(prev.tasks ?? []), newTask] } : prev,
            );
            setIsTaskModalOpen(false);
        } catch (err) {
            console.error(err);
            alert("Aufgabe konnte nicht erstellt werden.");
        }
    };


    const handleTaskStatusChange = (
        taskId: number,
        newStatus: string,
    ) => {
        setProject((prev) => {
            if (!prev) return null;
            return {
                ...prev,
                tasks: prev.tasks?.map((t) => (t.id === taskId ? { ...t, status: newStatus as "todo" | "in_progress" | "done" | "unsuccessful" } : t)),
            };
        });
    };

    if (isLoading) return <div className="p-8 text-center text-gray-500">Lade Projekt...</div>;
    if (error || !project)
        return (
            <div className="p-8 text-center text-red-600">
                Fehler: {error ?? "Projekt nicht gefunden"}
            </div>
        );

    return (
        <div className="space-y-8 p-6 max-w-7xl mx-auto">
            {/* Header Bereich */}
            <div className="flex flex-col xl:flex-row justify-between items-start gap-6">
                <div className="w-full">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
                    <p className="text-gray-600 text-lg max-w-2xl">{project.description}</p>

                    {/* Projekt Mitglieder & Fälligkeitsdatum */}
                    <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                            <Users size={16} />
                            <Link
                                to="/team"
                                state={{ openProjectId: project.id }}
                                className="hover:text-indigo-800 font-medium hover:underline"
                            >
                                <span>{members.length} Mitglieder</span>
                            </Link>
                        </div>
                        <div className="flex items-center gap-1">
                            <Calendar size={16} />
                            <Link
                                to={`/project/${project.id}/calendar`}
                                className="hover:text-indigo-800 font-medium"
                            >
                                Fällig: {new Date(project.dueDate).toLocaleDateString("de-DE")}
                            </Link>
                        </div>
                        <div className="flex items-center gap-1">
                            <CheckSquare size={16} />
                            <span>
                                {project.tasks?.length ?? 0}{" "}
                                {project.tasks?.length === 1 ? "Aufgabe" : "Aufgaben"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 w-full xl:w-auto shrink-0 mt-6 xl:mt-0">

                    <button
                        onClick={() => navigate(`/project/${project.id}/calendar`)}
                        className="justify-center cursor-pointer px-4 py-2 rounded-lg transition shadow-sm flex items-center gap-2 grow sm:grow-0"
                        style={{
                            backgroundColor: "#ffffff",
                            border: `1px solid ${colors.border}`,
                            color: colors.contentText,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = colors.hover)}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                    >
                        <Calendar size={18}/>
                        <span>Kalender</span>
                    </button>

                    {user?.id === project.createdByUserId && (
                        <button
                            onClick={() => setIsAddMemberModalOpen(true)}
                            className="justify-center cursor-pointer px-4 py-2 rounded-lg transition shadow-sm flex items-center gap-2 grow sm:grow-0"
                            style={{
                                backgroundColor: "#ffffff",
                                border: `1px solid ${colors.border}`,
                                color: colors.contentText,
                            }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.backgroundColor = colors.hover)
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.backgroundColor = "#ffffff")
                            }
                        >
                            <Users size={18}/>
                            <span>Team verwalten</span>
                        </button>
                    )}

                    <button
                        onClick={() => setIsTaskModalOpen(true)}
                        className="justify-center cursor-pointer px-4 py-2 text-white rounded-lg transition shadow-sm flex items-center gap-2 w-full sm:w-auto"
                        style={{backgroundColor: colors.primary}}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                    >
                        <CheckSquare size={18}/>
                        <span>Aufgabe erstellen</span>
                    </button>

                    {user?.id === project.createdByUserId && (
                        <DeleteProjectButton
                            projectId={project.id}
                            projectName={project.title}
                            redirectAfterDelete={true}
                        />
                    )}
                </div>
            </div>

            {/* --- KANBAN BOARD --- */}
            <div className="mt-8 border-b border-gray-200 pb-12">
                {project.tasks && (
                    <ProjectKanbanBoard
                        key={`${project.id}-${project.tasks.length}`}
                        initialTasks={project.tasks}
                        projectId={project.id}
                        onTaskUpdate={handleTaskStatusChange}
                    />
                )}
            </div>

            {/* --- PROJECT FILES --- */}
            <ProjectFiles projectId={project.id} projectOwnerId={project.createdByUserId}/>

            {/* --- MODALS --- */}
            <TaskFormModal
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                onSubmit={handleCreateTask}
                projectStartDate={project.startDate}
                projectDueDate={project.dueDate}
                users={usersForTasks}
                initialAssigneeId={user?.id}
            />

            <AddMemberModal
                isOpen={isAddMemberModalOpen}
                onClose={() => setIsAddMemberModalOpen(false)}
                projectId={project.id}
                currentMembers={members}
                onMemberChanged={handleMemberChanged}
            />
        </div>
    );
}
