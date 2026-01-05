// src/pages/Projects.tsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { createProject, getProjects } from '../api/projects.api';
import type { Project as ProjectType } from '../api/projects.api';
import { useAuth } from '../hooks/useAuth';
import ProjectListForm, {type ProjectFormData} from '../components/ProjectListForm';
import DeleteProjectButton from '../components/DeleteProjectButton';

// Interfaces exakt wie in deinem JSON (camelCase)
/*
interface Task {
  id: number;
  projectId: number;
  title: string;
  status: string;
  startDate: string;
  dueDate: string;
  priority: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Project {
  id: number;
  title: string;
  description: string | null;
  startDate: string;
  dueDate: string;
  createdByUserId: number;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
}
  */

export default function Projects() {
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openProjectIds, setOpenProjectIds] = useState<Set<number>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const { user } = useAuth();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const projectsData = await getProjects(searchTerm)
        setProjects(projectsData);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unbekannter Fehler');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
  }, [searchTerm]);

  const toggleProject = (projectId: number) => {
    setOpenProjectIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleCreateProject = async (formData: ProjectFormData) => {
    try {
      const response = createProject(formData);

      if (!response) {
        throw new Error('Fehler beim Erstellen des Projekts');
      }

      const newProject = await response;
      console.log(newProject);

      // Das neue Projekt zur Liste hinzufügen, damit man nicht neu laden muss
      // Wir fügen es am Anfang der Liste hinzu, damit man es sofort sieht
      // Hinweis: Wir müssen sicherstellen, dass newProject dem Project Interface entspricht
      // Da die API Tasks evtl. noch nicht zurückgibt, fügen wir ein leeres Array hinzu
      setProjects(prev => [{...newProject, tasks: []}, ...prev]);
      
    } catch (err) {
      console.error(err);
      alert('Das Projekt konnte nicht erstellt werden.');
    }
  };

  const handleProjectDeleted = (deletedId: number) => {
    setProjects(prev => prev.filter(p => p.id !== deletedId));
  };

  const isOpen = (projectId: number) => openProjectIds.has(projectId);

  // Badge-Hilfsfunktionen
  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'in_progress') return 'bg-blue-100 text-blue-800';
    if (s === 'done' || s === 'erledigt') return 'bg-green-100 text-green-800';
    if (s === 'todo' || s === 'offen') return 'bg-gray-100 text-gray-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const getPriorityBadge = (priority: string) => {
    const p = priority.toLowerCase();
    if (p === 'high' || p === 'hoch') return 'bg-red-100 text-red-800';
    if (p === 'medium' || p === 'mittel') return 'bg-orange-100 text-orange-800';
    if (p === 'low' || p === 'niedrig') return 'bg-green-100 text-green-800';
    return 'bg-gray-100 text-gray-800';
  };

  if (isLoading) return <div className="p-6">Lade Projekte und Aufgaben...</div>;
  if (error) return <div className="p-6 text-red-600">Fehler: {error}</div>;

  return (
    <div className="space-y-8 p-6">
      <div className="flex justify-between items-start">
        <h1 className="text-4xl font-bold text-gray-900">Projekte</h1>
           {/* Button öffnet jetzt das Modal */}
          <button 
          onClick={() => setIsModalOpen(true)}
          className="cursor-pointer inline-block mb-4 px-5 py-3 bg-gray-800 text-white rounded-lg shadow hover:bg-gray-600 transition"
          >
          Neues Projekt erstellen 
          </button>
      </div>
      <div className="flex flex-col gap-6 mb-8">
                {/* Filter-Zeile */}
                <div className="flex flex-col sm:flex-row gap-4 flex-wrap"> 
                    {/* Suchfeld (bleibt rechtsbündig auf größeren Bildschirmen) */}
                    <input
                        type="search"
                        placeholder="Aufgaben suchen..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="rounded-md border border-gray-300 px-4 py-3 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none w-full sm:w-64"
                    />
                </div>
            </div>

      <div className="space-y-6">
        {projects.map((project) => (
          <div key={project.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Projekt-Header */}
            <div
              className="bg-indigo-50 px-6 py-5 cursor-pointer select-none hover:from-indigo-100 hover:to-purple-100 transition"
              onClick={() => toggleProject(project.id)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1 pr-4">
                  <h2 className="text-2xl font-bold text-gray-900 hover:text-indigo-900 hover:underline">
                    <Link
                      to={`/project/${project.id}`}
                      onClick={(e) => e.stopPropagation()} // Verhindert, dass Link-Klick das Dropdown toggelt
                    >
                      {project.title}
                    </Link>
                  </h2>
                  <div className="mt-2 text-sm text-gray-600">
                    <span>Start: {new Date(project.startDate).toLocaleDateString('de-DE')}</span>
                    <span className="mx-3">•</span>
                    <span>Fällig: {new Date(project.dueDate).toLocaleDateString('de-DE')}</span>
                    <span className="mx-3">•</span>
                    <span>Aufgaben: {project.tasks?.length || 0}</span>
                  </div>
                  {project.description && (
                    <p className="mt-3 text-gray-700">{project.description}</p>
                  )}
                </div>

                {/* Pfeil und Delete Button */}
                {
                <div className="flex items-center gap-4">
                  
                  {/* Hier den Delete Button einfügen */}
                  {project.createdByUserId == user?.id && (
                  <DeleteProjectButton 
                    projectId={project.id} 
                    projectName={project.title}
                    onDeleteSuccess={handleProjectDeleted}
                  />
                  )}

                  <div className="text-indigo-600">
                    {isOpen(project.id) ? (
                      <ChevronUp size={28} />
                    ) : (
                      <ChevronDown size={28} />
                    )}
                  </div>
                </div>
                }
              </div>
            </div>

            {/* Tasks – nur sichtbar, wenn offen */}
            {isOpen(project.id) && (
              <div className="p-6 border-t border-gray-200 animate-in slide-in-from-top-2">
                {project.tasks && project.tasks.length > 0 ? (
                  <div className="space-y-4">
                    {project.tasks.map((task) => (
                      <div
                        key={task.id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-gray-50"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <Link
                              to={`/task/${task.id}`}
                              className="text-lg font-medium text-gray-900 hover:text-indigo-700"
                            >
                              {task.title}
                            </Link>
                            {task.description && (
                              <p className="mt-1 text-sm text-gray-600">{task.description}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-sm ml-6">
                            <span className={`px-3 py-1 rounded-full font-medium ${getStatusBadge(task.status)}`}>
                              {task.status.replace('_', ' ')}
                            </span>
                            <span className={`px-3 py-1 rounded-full font-medium ${getPriorityBadge(task.priority)}`}>
                              {task.priority}
                            </span>
                            <span className="text-gray-600">
                              Fällig: {new Date(task.dueDate).toLocaleDateString('de-DE')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">Noch keine Aufgaben angelegt.</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          Keine Projekte vorhanden.
        </div>
      )}
      
       {/* Das Modal wird hier eingebunden */}
       <ProjectListForm 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleCreateProject} 
      />
    </div>
  );
}