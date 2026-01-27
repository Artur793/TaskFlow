import { useEffect, useMemo, useState, useContext  } from "react";
import { useParams } from "react-router-dom";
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


function statusColor(status: string, colors: ReturnType<typeof useColor>) {
    switch (status) {
        case "todo":
            return colors.disabledText; // grau
        case "in_progress":
            return colors.warning; // orange
        case "done":
            return colors.success; // grün
        default:
            return colors.secondary; // fallback (indigo/secondary)
    }
}

export default function ProjectCalendarPage() {
    const colors = useColor();
    const { id } = useParams<{ id: string }>(); // Url parameter auslesen
    const projectId = Number(id); // string to number
    const colors = useContext(ColorContext);

    // state für Projekt , ladetustand und Fehler
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
            const color = statusColor(task.status, colors);
            return {
                id: String(task.id),
                title: task.title,
                start: task.startDate,
                end: addOneday(task.dueDate),
                allDay: true,
                backgroundColor: color,
                borderColor: color,
                textColor: colors.buttonText,
                extendedProps: {
                    status: task.status,
                    priority: task.priority,
                },
            };
        });
    }, [project, colors]);

    // lade oder fehlerzustände anzeigen
    if (loading) return <div className="p-8">Lade Kalendar ...</div>;
    if (error || !project) return <div className="p-8 text-red-600">{error}</div>;

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-4" style={{ background: colors.pageBg }}>
            {/* Kopfbereich mit Title und Zurück-Link */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: colors.contentText }}>Kalendar : {project.title}</h1>
                    <p className="text-sm" style={{ color: colors.disabledText }}>
                        Task werden von Start bis Fälligkeitsdatum angezeigt
                    </p>
                </div>

                <button
                    onClick={() => `/project/${project.id}`}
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
            <div className="rounded-lg shadow p-4" style={{ background: colors.cardBg }}>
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
                        <span className="w-3 h-3 rounded" style={{ background: colors.disabledText }}></span>To-Do
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded" style={{ background: colors.warning }}></span>In Progress
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded" style={{ background: colors.success }}></span>Done
                    </div>
                </div>
            </div>
        </div>
    );
}
