// src/pages/Homepage.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { getMyProjects, type Project } from "../api/projects.api";
import { getProjectMembers } from "../api/projectMembers.api";

export default function Homepage() {
  const { accessToken } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [teamMembersCount, setTeamMembersCount] = useState<number>(0);

  useEffect(() => {
    const loadProjects = async () => {
      if (!accessToken) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await getMyProjects();
        setProjects(data);
      } catch (err) {
        console.error("Fehler beim Laden des Dashboards:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadProjects();
  }, [accessToken]);

  useEffect(() => {
    const countAllUniqueMembers = async () => {
      if (projects.length === 0) {
        setTeamMembersCount(0);
        return;
      }

      const uniqueUserIds = new Set<number>();

      await Promise.all(
        projects.map(async (project) => {
          try {
            const members = await getProjectMembers(project.id);
            members.forEach((m) => uniqueUserIds.add(m.id));
          } catch (err) {
            console.error(`Fehler bei Projekt ${project.id}:`, err);
          }
        })
      );

      setTeamMembersCount(uniqueUserIds.size);
    };

    countAllUniqueMembers();
  }, [projects]);

  const allTasks = projects.flatMap((p) => p.tasks ?? []);

  const openTasksCount = allTasks.filter(
      (t) => t.status !== "done"
  ).length;

  const upcomingDeadlinesCount = allTasks.filter((t) => {
    if (t.status === "done" || !t.dueDate) return false;
    const due = new Date(t.dueDate);
    const now = new Date();
    const diffDays =
        (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= 7 && diffDays >= -1;
  }).length;

  if (isLoading) {
    return <div className="p-6">Lade Dashboard...</div>;
  }

  return (
      <div className="space-y-8 p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Willkommen bei Taskflow
          </h1>
          <p className="mt-1 text-lg text-gray-600">
            Dein Team- und Projektmanagement-Tool
          </p>
        </div>

        {/* Statistik */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link to="/tasks">
            <StatCard
                value={openTasksCount}
                label="Offene Aufgaben"
                color="text-green-600"
            />
          </Link>

          <Link to="/projects">
            <StatCard
                value={projects.length}
                label="Aktive Projekte"
                color="text-blue-600"
            />
          </Link>

          <Link to="/team">
            <StatCard
                value={teamMembersCount}
                label="Teammitglieder"
                color="text-purple-600"
            />
          </Link>

          <Link to="/tasks">
            <StatCard
                value={upcomingDeadlinesCount}
                label="Fällige Deadlines (7 Tage)"
                color="text-orange-600"
            />
          </Link>
        </div>

        {/* Projekte Liste (unverändert) */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Projekte
          </h2>

          {projects.length === 0 ? (
              <p className="text-gray-500">Keine Projekte vorhanden.</p>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => {
                  const totalTasks = project.tasks?.length ?? 0;
                  const doneTasks =
                      project.tasks?.filter(
                          (t) => t.status === "done"
                      ).length ?? 0;

                  const progress =
                      totalTasks > 0
                          ? Math.round((doneTasks / totalTasks) * 100)
                          : 0;

                  return (
                      <Link key={project.id} to={`/project/${project.id}`}>
                        <div className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition h-full flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start mb-4">
                              <h3 className="font-semibold text-gray-900">
                                {project.title}
                              </h3>
                              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                Aktiv
                              </span>
                            </div>

                            <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                              {project.description || "Keine Beschreibung"}
                            </p>

                            {/* Fortschritt */}
                            <div className="mb-4">
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">Fortschritt</span>
                                <span className="font-medium">{progress}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                    className="bg-gray-900 h-2 rounded-full transition-all"
                                    style={{ width: `${progress}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-sm mt-4">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="w-4 h-4" />
                              {new Date(project.dueDate).toLocaleDateString("de-DE")}
                            </div>
                            <span className="text-gray-600">{totalTasks} Aufgaben</span>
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
}: {
  value: number | string;
  label: string;
  color: string;
}) {
  return (
      <div className="bg-white rounded-xl shadow-sm p-6 border hover:shadow-md transition">
        <div className={`text-3xl font-bold ${color}`}>{value}</div>
        <div className="text-sm text-gray-600 mt-1">{label}</div>
      </div>
  );
}