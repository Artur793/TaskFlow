import { useEffect, useMemo, useState, useContext  } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ColorContext } from "../providers/colorContext";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import timeGridPlugin from "@fullcalendar/timegrid";
/*Css (je nach FullCalendar-version kann der pfad leicht variieren)
import "@fullcalendar/core/main.css";
import "@fullcalendar/daygrid/main.css";  wird nicht mehr gebraucht seit fullcalendar version 6*/

import { getProjectById, type Project } from "../api/projects.api.ts";

function addOneday(dateStr: string) {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + 1);
    return date.toISOString().slice(0, 10);
}

function statusColor(status: string) {
    switch (status) {
        case "todo":
            return "#9CA3AF"; // grau
        case "in_progress":
            return "#F59E0B"; // orange
        case "done":
            return "#10B981"; // grün
        default:
            return "#6366F1"; // fallback (indigo)
    }
}

export default function ProjectCalendarPage() {
    const { id } = useParams<{ id: string }>(); // Url parameter auslesen
    const projectId = Number(id); // string to number
    const colors = useContext(ColorContext);

    // state für Projekt , ladetustand und Fehler
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    //lädt das Projekt , sobald projectId sich ändert
    useEffect(() => {
        if (!projectId) {
            return;
        }
        (async () => {
            setLoading(true);
            setError(null);
            try {
                const p = await getProjectById(projectId);
                setProject(p);
            } catch (error) {
                console.error(error);
                setError("Kalendar konnte nicht geladen werden ");
            } finally {
                setLoading(false);
            }
        })();
    }, [projectId]);

    // Events für Fullcalendar vorbereiteen
    // useMemo verhindert unnötige Neuberechnungen
    const events = useMemo(() => {
        const tasks = project?.tasks ?? [];

        return tasks.map((task) => {
            const color = statusColor(task.status);

            return {
                id: String(task.id),
                title: task.title,
                start: task.startDate,
                end: addOneday(task.dueDate),
                allDay: true,
                backgroundColor: color,
                borderColor: color,
                textColor: "#ffffff",
                extendedProps: {
                    status: task.status,
                    priority: task.priority,
                },
            };
        });
    }, [project]);

    // lade oder fehlerzustände anzeigen
    if (loading) return <div className="p-8">Lade Kalendar ...</div>;
    if (error || !project) return <div className="p-8 text-red-600">{error}</div>;

    return (
        <div className=" p-6 max-w-6xl mx-auto space-y-4">
            {/* Kopfbereich mit Title und Zurück-Link */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Kalendar : {project.title}</h1>
                    <p className="text-sm text-gray-500">
                        Task werden von Start bis Fälligkeitsdatum angezeigt
                    </p>
                </div>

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
            </div>

            {/*kalendar-container*/}
            <div className="bg-white rounded-lg shadow p-4">
                <FullCalendar
                    plugins={[dayGridPlugin, interactionPlugin, timeGridPlugin]} //aktivierte Plugins
                    initialView="dayGridMonth" // startansicht
                    height="auto" // pass sich an Inhalt an
                    events={events} // unsere vorbereiteten Events
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "dayGridMonth,timeGridWeek,timeGridDay",
                    }}
                    // Klick auf ein Event -> zur Task-Detailseite navigieren
                    eventClick={(info) => {
                        const taskId = info.event.id;
                        window.location.href = `/task/${taskId}`;
                    }}
                    // ToolTip erzeugen , wenn gerendert wird
                    eventDidMount={(info) => {
                        const status = info.event.extendedProps["status"];
                        const priority = info.event.extendedProps["priority"];
                        info.el.title = `Status: ${status}\nPriorität: ${priority}`;
                    }}
                />
                <div className="flex gap-4 text-sm mt-2">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-gray-400"></span>To-Do
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-orange-500"></span>In Progress
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-green-500"></span>Done
                    </div>
                </div>
            </div>
        </div>
    );
}
