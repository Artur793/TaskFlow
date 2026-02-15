import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import timeGridPlugin from "@fullcalendar/timegrid";

/*Css (je nach FullCalendar-version kann der pfad leicht variieren)
import "@fullcalendar/core/main.css";
import "@fullcalendar/daygrid/main.css";  wird nicht mehr gebraucht seit fullcalendar version 6*/

import { getProjectById, type Project } from "../api/projects.api.ts";
import { useColor } from '../providers/useColor';

function addOneday(dateStr: string) {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + 1);
    return date.toISOString().slice(0, 10);
}


function statusColor(status: string, colors: ReturnType<typeof useColor>) {
    switch (status) {
        case "todo":
            return "#1A73E8"; // grau
        case "in_progress":
            return colors.warning; // orange
        case "done":
            return "#10B981"; // grün

        case "unsuccessful":
            return "#9CA3AF";
        default:
            return colors.secondary; // fallback (indigo/secondary)
    }
}

// erzeugt eine .ics(icalender) Datei : standardisiertes Format für Kalendareinträge
// basierend auf den projektdaten und löst den Download aus . Dies ermöglicht den Import der Tasks in Google Calendar

function generateICS (project: Project) {
    //falls keine TAsks vorhanden sind , nutzen wir ein leeres Array
    const tasks = project.tasks ?? [];
    /**
     * Der Header: Jede ICS-Datei muss mit BEGIN:VCALENDAR starten.
     * VERSION:2.0 ist der aktuelle Standard.
     * PRODID ist eine eindeutige Kennung für deine App.
     */
    let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//TaskFlow//ProjectCalendar//DE\n";
    tasks.forEach(task => {
        // FullCalendar/DB nutzt oft YYYY-MM-DD. ICS benötigt YYYYMMDD ohne Bindestriche.
        const start = task.startDate.replace(/-/g, "");
        /**
         * BEGIN:VEVENT markiert den Start eines einzelnen Kalendereintrags.
         * UID: Eine absolut eindeutige ID (wichtig, damit Kalender-Apps Einträge nicht doppelt anlegen).
         * DTSTAMP: Zeitstempel der Erstellung im UTC-Format (benötigt für das Protokoll).
         * DTSTART;VALUE=DATE: Definiert ein ganztägiges Ereignis (ohne Uhrzeit).
         * DTEND: Das Enddatum. Wichtig: Bei ganztägigen Events ist das Enddatum exklusiv (daher +1 Tag).
         */
        icsContent += "BEGIN:VEVENT\n";
        icsContent += `UID:${task.id}@yourapp.com\n`;
        icsContent += `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z\n`;
        icsContent += `DTSTART;VALUE=DATE:${start}\n`;
        icsContent += `DTEND;VALUE=DATE:${addOneday(task.dueDate).replace(/-/g, "")}\n`;
        icsContent += `SUMMARY:${task.title}\n`; // Der Titel des Kalendereintrags
        icsContent += `DESCRIPTION:Status: ${task.status} | Priorität: ${task.priority}\n`; // Details im Notizfeld
        icsContent += "END:VEVENT\n";
    })
    // Jede ICS-Datei muss korrekt mit END:VCALENDAR geschlossen werden
    icsContent += "END:VCALENDAR";
    /**
     * Browser-Download-Prozess:
     * 1. Blob: Erstellt ein "Binary Large Object" aus dem Text-String mit dem korrekten MIME-Type.
     * 2. URL: Erzeugt eine temporäre interne Browser-URL für diesen Blob.
     * 3. Link-Element: Erstellt ein unsichtbares <a> Element, setzt das 'download' Attribut
     * (bestimmt den Dateinamen) und klickt es virtuell an.
     * 4. Cleanup: Entfernt das Element und gibt den Speicher wieder frei.
     */
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `Projekt_${project.title}.ics`);

    document.body.appendChild(link);
    link.click(); // Simuliert den Klick zum Download
    document.body.removeChild(link); // Entfernt das temporäre Element
    window.URL.revokeObjectURL(link.href); // Speicherbereinigung
}

export default function ProjectCalendarPage() {
    const colors = useColor();
    const { id } = useParams<{ id: string }>(); // Url parameter auslesen
    const projectId = Number(id); // string to number
    const colors = useContext(ColorContext);
    const [showUnsuccessful, setShowUnsuccessful] = useState<boolean>(true); //standarmässig an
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
        let tasks = project?.tasks ?? [];
        // Filterlogik : wenn showUnsuccessfull false ist , entferne diese Tasks
        if(!showUnsuccessful) {
            tasks = tasks.filter(task => task.status !== "unsuccessful");
        }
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
    }, [project, showUnsuccessful]);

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
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => generateICS(project)}
                        className="px-4 py-2  text-white rounded-md text-sm font-medium transition-all shadow-sm"
                        style={{ backgroundColor: colors.primary }}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                    >
                        In Kalendar exportieren (.ics)
                    </button>

                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-sm transition-colors mb-3 cursor-pointer"
                        style={{color: colors.primary}}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.7")}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                    >
                        <ArrowLeft size={16}/>
                        Zurück
                    </button>
                </div>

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
                        right: "dayGridMonth", // ,timeGridWeek,timeGridDay hinzufügen für day und week ansicht.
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
                <div
                    className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200 mb-4">
                    <div className="flex items-center gap-4 text-sm">
                        <span className="font-medium text-gray-700">Ansicht anpassen:</span>
                        <label className="flex items-center cursor-pointer gap-2">
                            <input
                                type="checkbox"
                                className="w-4 h-4 rounded border-gray-300 accent-indigo-600"
                                checked={showUnsuccessful}
                                onChange={(e) => setShowUnsuccessful(e.target.checked)}
                            />
                            <span className="text-gray-600">Erfolglose Aufgaben anzeigen</span>
                        </label>
                    </div>

                    <div className="flex gap-4 text-sm mt-2">
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded bg-[#1A73E8]"></span>To-Do
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded bg-orange-500"></span>In Progress
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded bg-green-500"></span>Done
                        </div>
                        {showUnsuccessful && (
                            <div className="flex items-center gap-1">
                                <span className="w-3 h-3 rounded bg-gray-400"></span> Unsuccessful
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
