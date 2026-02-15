// src/pages/Homepage.tsx
import { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { Calendar, Users, FolderOpen, CheckCircle, AlertCircle } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { getMyProjects, type Project } from "../api/projects.api";
import { getProjectMembers } from "../api/projectMembers.api";
import { getOpenTasksCount, getUpcomingDeadlinesCount } from "../api/taskAssignments.api";
import { ColorContext } from "../providers/colorContext";

export default function Homepage() {
    const { accessToken, user } = useAuth();
    const colors = useContext(ColorContext);

    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [teamMembersCount, setTeamMembersCount] = useState<number>(0);
    const [myOpenTasksCount, setMyOpenTasksCount] = useState<number>(0);
    const [upcomingCount, setUpcomingCount] = useState<number>(0); 

    useEffect(() => {
        const loadDashboardData = async () => {
            if (!accessToken || !user) {
                setIsLoading(false);
                return;
            }

            try {
                const [projectsData, openTasksData, upcomingData] = await Promise.all([
                    getMyProjects(),
                    getOpenTasksCount(user.id),
                    getUpcomingDeadlinesCount(user.id),
                ]);

                let uniqueMemberCount = 0;
                if (projectsData.length > 0) {
                    const uniqueUserIds = new Set<number>();
                    
                    await Promise.all(
                        projectsData.map(async (project) => {
                            try {
                                const members = await getProjectMembers(project.id);
                                members.forEach((m) => uniqueUserIds.add(m.userId));
                            } catch (err) {
                                console.error(`Fehler bei Projekt ${project.id}:`, err);
                            }
                        })
                    );
                    uniqueMemberCount = uniqueUserIds.size;
                }

                setProjects(projectsData);
                setMyOpenTasksCount(openTasksData.count);
                setUpcomingCount(upcomingData.count);
                setTeamMembersCount(uniqueMemberCount);

            } catch (err) {
                console.error("Fehler beim Laden des Dashboards:", err);
            } finally {
                setIsLoading(false);
            }
        };

        loadDashboardData();
    }, [accessToken, user]);

    if (isLoading) {
        return (
            <div className="p-6" style={{ color: colors.contentText }}>
                Lade Dashboard...
            </div>
        );
    }

    return (
        <div className="space-y-8 p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold" style={{ color: colors.contentText }}>
                    Willkommen bei Taskflow
                </h1>
                <p className="mt-1 text-lg" style={{ color: colors.disabledText }}>
                    Dein Team- und Projektmanagement-Tool
                </p>
            </div>

            {/* Statistik */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Link to="/tasks">
                    <StatCard
                        value={myOpenTasksCount}
                        label="Offene Aufgaben"
                        color={colors.success}
                        icon={CheckCircle}
                    />
                </Link>

                <Link to="/projects">
                    <StatCard 
                        value={projects.length} 
                        label="Aktive Projekte" 
                        color={colors.info} 
                        icon={FolderOpen}
                    />
                </Link>

                <Link to="/team">
                    <StatCard
                        value={teamMembersCount}
                        label="Teammitglieder"
                        color={colors.secondary}
                        icon={Users}
                    />
                </Link>

                <Link to="/tasks">
                    <StatCard
                        value={upcomingCount}
                        label="Fällige Deadlines (7 Tage)"
                        color={colors.warning}
                        icon={AlertCircle}
                    />
                </Link>
            </div>

            {/* Projekte Liste (unverändert) */}
            <div>
                <h2 className="text-xl font-semibold mb-4" style={{ color: colors.contentText }}>
                    Projekte
                </h2>

                {projects.length === 0 ? (
                    <p style={{ color: colors.disabledText }}>Keine Projekte vorhanden.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {projects.map((project) => {
                            const totalTasks = project.tasks?.length ?? 0;
                            const doneTasks =
                                project.tasks?.filter((t) => t.status === "done").length ?? 0;

                            const progress =
                                totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

                            return (
                                <Link key={project.id} to={`/project/${project.id}`}>
                                    <div
                                        className="rounded-xl shadow-sm p-6 hover:shadow-md transition h-full flex flex-col justify-between"
                                        style={{
                                            backgroundColor: "#ffffff",
                                            border: `1px solid ${colors.border}`,
                                        }}
                                    >
                                        <div>
                                            <div className="flex justify-between items-start mb-4">
                                                <h3
                                                    className="font-semibold"
                                                    style={{ color: colors.contentText }}
                                                >
                                                    {project.title}
                                                </h3>
                                                <span
                                                    className="text-xs px-2 py-1 rounded-full"
                                                    style={{
                                                        backgroundColor: colors.info + "20",
                                                        color: colors.info,
                                                    }}
                                                >
                                                    Aktiv
                                                </span>
                                            </div>

                                            <p
                                                className="text-sm mb-4 line-clamp-2"
                                                style={{ color: colors.disabledText }}
                                            >
                                                {project.description || "Keine Beschreibung"}
                                            </p>

                                            {/* Fortschritt */}
                                            <div className="mb-4">
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span style={{ color: colors.disabledText }}>
                                                        Fortschritt
                                                    </span>
                                                    <span
                                                        className="font-medium"
                                                        style={{ color: colors.contentText }}
                                                    >
                                                        {progress}%
                                                    </span>
                                                </div>
                                                <div
                                                    className="w-full rounded-full h-2"
                                                    style={{ backgroundColor: colors.disabled }}
                                                >
                                                    <div
                                                        className="h-2 rounded-full transition-all"
                                                        style={{
                                                            width: `${progress}%`,
                                                            backgroundColor: colors.primary,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-sm mt-4">
                                            <div
                                                className="flex items-center gap-2"
                                                style={{ color: colors.disabledText }}
                                            >
                                                <Calendar className="w-4 h-4" />
                                                {new Date(project.dueDate).toLocaleDateString(
                                                    "de-DE",
                                                )}
                                            </div>
                                            <span style={{ color: colors.disabledText }}>
                                                {totalTasks} Aufgaben
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function StatCard({
    value,
    label,
    color,
    icon: Icon
}: {
    value: number | string;
    label: string;
    color: string;
    icon?: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}) {
    const colors = useContext(ColorContext);
    return (
        <div
            className="rounded-xl shadow-sm p-6 hover:shadow-md transition flex items-center justify-between"
            style={{
                backgroundColor: "#ffffff",
                border: `1px solid ${colors.border}`,
            }}
        >
            <div>
                <div className="text-3xl font-bold" style={{ color }}>
                    {value}
                </div>
                <div className="text-sm mt-1" style={{ color: colors.disabledText }}>
                    {label}
                </div>
            </div>
            {Icon && <Icon className="opacity-20 w-10 h-10" style={{ color }} />}
        </div>
    );
}
