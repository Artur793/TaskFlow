// src/pages/Homepage.tsx
import { Link } from "react-router-dom";
import { Calendar, Trash2, Plus } from "lucide-react";

interface Project {
  id: number;
  title: string;
  description: string;
  progress: number;
  dueDate: string;
  team: string[];
  tasksCount: number;
  status: "active" | "paused" | "completed";
}

const mockProjects: Project[] = [
  {
    id: 1,
    title: "Website Redesign",
    description: "Komplette Überarbeitung der Unternehmenswebsite mit modernem Design",
    progress: 100,
    dueDate: "31.12.2024",
    team: ["AS", "MW", "LW", "JK"],
    tasksCount: 0,
    status: "active",
  },
  {
    id: 2,
    title: "Mobile App Entwicklung",
    description: "Native mobile App für iOS und Android",
    progress: 55,
    dueDate: "30.3.2025",
    team: ["TF", "SK", "MB"],
    tasksCount: 4,
    status: "active",
  },
  {
    id: 3,
    title: "Marketing Kampagne Q1",
    description: "Social Media und Content Marketing für Q1 2025",
    progress: 16,
    dueDate: "31.3.2025",
    team: ["JS", "PW"],
    tasksCount: 8,
    status: "completed",
  },
];

export default function Homepage() {
  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Willkommen bei Taskflow</h1>
          <p className="mt-1 text-lg text-gray-600">Dein Team- und Projektmanagement-Tool</p>
        </div>
        <button className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition">
          <Plus className="w-5 h-5" />
          Neues Projekt
        </button>
      </div>

      {/* Statistik-Kacheln */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/tasks">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-green-600">12</div>
            <div className="text-sm text-gray-600 mt-1">Offene Aufgaben</div>
          </div>
        </Link>

        <Link to="/projects">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-blue-600">5</div>
            <div className="text-sm text-gray-600 mt-1">Aktive Projekte</div>
          </div>
        </Link>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          <div className="text-3xl font-bold text-purple-600">8</div>
          <div className="text-sm text-gray-600 mt-1">Teammitglieder</div>
        </div>

        <Link to="/projects">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
            <div className="text-3xl font-bold text-orange-600">3</div>
            <div className="text-sm text-gray-600 mt-1">Fällige Deadlines</div>
          </div>
        </Link>
      </div>

      {/* Projekte Übersicht – das, was du wolltest */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Projekte</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockProjects.map((project) => (
            <Link key={project.id} to={`/project/${project.id}`}>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition cursor-pointer">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-semibold text-gray-900">{project.title}</h3>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                    Aktiv
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {project.description}
                </p>

                {/* Fortschrittsbalken */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Fortschritt</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gray-900 h-2 rounded-full transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {/* Datum + Team + Aufgaben */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    {project.dueDate}
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Team-Avatare */}
                    <div className="flex -space-x-2">
                      {project.team.map((member, i) => (
                        <div
                          key={i}
                          className="w-8 h-8 rounded-full bg-gray-700 text-white text-xs flex items-center justify-center border-2 border-white font-medium"
                        >
                          {member}
                        </div>
                      ))}
                    </div>

                    {/* Aufgaben-Anzahl */}
                    <div className="flex items-center gap-1 text-gray-600">
                      <span className="font-medium">{project.tasksCount}</span>
                      <span>Aufgaben</span>
                      <Trash2 className="w-4 h-4 text-red-500 ml-2" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}