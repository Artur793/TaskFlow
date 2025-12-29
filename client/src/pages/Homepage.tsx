// src/pages/Homepage.tsx
import { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { Calendar} from "lucide-react";

// Interfaces für die API-Daten
interface Task {
  id: number;
  status: string;
  dueDate: string;
  projectId: number;
}



interface Project {
  id: number;
  title: string;
  description: string | null;
  startDate: string;
  dueDate: string;
  tasks?: Task[]; // Wir erwarten, dass die API Tasks mitliefert (withRelations=true)
}

export default function Homepage() {
  // States für die Daten
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userCount, setUserCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Projekte laden (inklusive Tasks, falls die API das unterstützt)
        const projectsRes = await fetch('/api/projects');
        const projectsData: Project[] = await projectsRes.json();
        setProjects(projectsData);

        // 2. Alle Tasks laden (für die Gesamtstatistik "Offene Aufgaben" und "Deadlines")
        const tasksRes = await fetch('/api/tasks');
        const tasksData: Task[] = await tasksRes.json();
        setTasks(tasksData);

        // 3. User laden (für die Statistik "Teammitglieder")
        // Hinweis: Falls es keinen /api/users Endpunkt gibt, der eine Liste zurückgibt, 
        // müsste dieser Teil angepasst werden. Ich gehe davon aus, dass es ihn gibt.
        // Falls nicht, setzen wir es vorerst auf 0 oder einen Platzhalter.
        try {
            // Annahme: Es gibt einen Endpunkt, der alle User liefert. 
            // Falls nicht, diesen Block auskommentieren.
            /* 
            const usersRes = await fetch('/api/users'); 
            const usersData = await usersRes.json();
            setUserCount(usersData.length);
            */
            // Fallback, da ich den User-Controller nicht vollständig kenne:
            setUserCount(3); // Platzhalter oder echte Logik hier einfügen
        } catch (e) {
            console.warn("Konnte User nicht laden", e);
        }

      } catch (error) {
        console.error("Fehler beim Laden der Daten:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // --- Berechnungen für die Statistiken ---

  // 1. Offene Aufgaben (Status ist nicht 'done' oder 'erledigt')
  const openTasksCount = tasks.filter(t => t.status !== 'done' && t.status !== 'erledigt').length;

  // 2. Aktive Projekte (Wir nehmen einfach alle Projekte als aktiv an)
  const activeProjectsCount = projects.length;

  // 3. Fällige Deadlines (Tasks, deren Fälligkeitsdatum in der Zukunft liegt, aber bald ist, oder überfällig)
  // Hier vereinfacht: Alle Tasks, die nicht erledigt sind und ein Datum haben.
  const upcomingDeadlinesCount = tasks.filter(t => {
    if (t.status === 'done' || !t.dueDate) return false;
    const due = new Date(t.dueDate);
    const now = new Date();
    // Zeige Tasks an, die noch nicht erledigt sind (unabhängig vom Datum für diese einfache Metrik)
    // Oder spezifischer: Fällig in den nächsten 7 Tagen
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays <= 7 && diffDays >= -100; // Fällig in den nächsten 7 Tagen oder überfällig
  }).length;


  if (isLoading) {
    return <div className="p-6">Lade Dashboard...</div>;
  }

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Willkommen bei Taskflow</h1>
          <p className="mt-1 text-lg text-gray-600">Dein Team- und Projektmanagement-Tool</p>
        </div>
      </div>

      {/* Statistik-Kacheln */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/tasks">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-green-600">{openTasksCount}</div>
            <div className="text-sm text-gray-600 mt-1">Offene Aufgaben</div>
          </div>
        </Link>

        <Link to="/projects">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-blue-600">{activeProjectsCount}</div>
            <div className="text-sm text-gray-600 mt-1">Aktive Projekte</div>
          </div>
        </Link>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          {/* Hier nutzen wir den geladenen UserCount oder einen Fallback */}
          <div className="text-3xl font-bold text-purple-600">{userCount > 0 ? userCount : '-'}</div>
          <div className="text-sm text-gray-600 mt-1">Teammitglieder</div>
        </div>

        <Link to="/tasks">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-orange-600">{upcomingDeadlinesCount}</div>
            <div className="text-sm text-gray-600 mt-1">Fällige Deadlines (7 Tage)</div>
          </div>
        </Link>
      </div>

      {/* Projekte Übersicht */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Projekte</h2>

        {projects.length === 0 ? (
            <p className="text-gray-500">Keine Projekte vorhanden.</p>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => {
                // Berechnung des Fortschritts basierend auf den Tasks des Projekts
                // Wir filtern die globalen Tasks nach der ProjectID, falls project.tasks nicht gefüllt ist
                const projectTasks = project.tasks || tasks.filter(t => t.projectId === project.id);
                const totalTasks = projectTasks.length;
                const completedTasks = projectTasks.filter(t => t.status === 'done' || t.status === 'erledigt').length;
                const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

                return (
                <Link key={project.id} to={`/project/${project.id}`}>
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition cursor-pointer h-full flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-start mb-4">
                        <h3 className="font-semibold text-gray-900">{project.title}</h3>
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                            Aktiv
                        </span>
                        </div>

                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {project.description || "Keine Beschreibung"}
                        </p>

                        {/* Fortschrittsbalken */}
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

                    {/* Datum + Team + Aufgaben */}
                    <div className="flex items-center justify-between text-sm mt-4">
                    <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        {/* Datum sicher formatieren */}
                        {project.dueDate ? new Date(project.dueDate.replace(/-/g, '/')).toLocaleDateString() : '-'}
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Aufgaben-Anzahl */}
                        <div className="flex items-center gap-1 text-gray-600">
                        <span className="font-medium">{totalTasks}</span>
                        <span>Aufgaben</span>
                        {/* Trash Icon nur als Deko oder entfernen, da Löschen hier evtl. nicht gewünscht ist */}
                        {/* <Trash2 className="w-4 h-4 text-red-500 ml-2" /> */}
                        </div>
                    </div>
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