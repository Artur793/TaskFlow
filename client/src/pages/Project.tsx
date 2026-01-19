// src/pages/Project.tsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Users, CheckSquare, FileText, Download, Trash2, UploadCloud } from "lucide-react";

import { useAuth } from "../providers/useAuth";
import TaskFormModal, { type TaskFormData } from "../components/TaskFormModal";
import DeleteProjectButton from "../components/DeleteProjectButton";
import ProjectKanbanBoard from "../components/ProjectKanbanBoard";
import AddMemberModal from "../components/AddMemberModal";

import { getProjectById, type Project } from "../api/projects.api";
import { createTask } from "../api/tasks.api";
import { getProjectMembers, type ProjectMember } from "../api/projectMembers.api";
import { getProjectFiles, uploadProjectFile, deleteFile, downloadFile, type ProjectFile } from "../api/files.api";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const projectId = Number(id);

  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // -----------------------------
  // Load Data
  // -----------------------------
  const loadData = async () => {
    if (!id) return;
    try {
      // Parallel laden: Projektinfos, Mitglieder UND Dateien
      const [projectData, membersData, filesData] = await Promise.all([
        getProjectById(projectId),
        getProjectMembers(projectId),
        getProjectFiles(projectId)
      ]);
      
      setProject(projectData);
      setMembers(membersData);
      setFiles(filesData);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Daten konnten nicht geladen werden");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleMemberChanged = async () => {
    if(!id) return;
    const updatedMembers = await getProjectMembers(projectId);
    setMembers(updatedMembers);
  };

  const handleCreateTask = async (formData: TaskFormData) => {
    if (!project) return;
    try {
        const newTask = await createTask({ ...formData, projectId: project.id });
        setProject((prev) => prev ? { ...prev, tasks: [...(prev.tasks ?? []), newTask] } : prev);
        setIsTaskModalOpen(false);
    } catch (err) {
        console.error(err);
        alert("Aufgabe konnte nicht erstellt werden.");
    }
  };

  const handleTaskStatusChange = (taskId: number, newStatus: "todo" | "in_progress" | "done" | "unsuccessful") => {
    setProject((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        tasks: prev.tasks?.map((t) =>  t.id === taskId ? { ...t, status: newStatus } : t),
      };
    });
  };

  // --- FILE UPLOAD HANDLER ---
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Optional: Client-Side Validation (z.B. max 50MB)
    if (file.size > 50 * 1024 * 1024) { 
        alert("Datei ist zu groß (Max 50MB)");
        return;
    }

    setIsUploading(true);
    try {
        const newFile = await uploadProjectFile(projectId, file);
        setFiles(prev => [newFile, ...prev]); // Neue Datei oben in die Liste
    } catch (e: any) {
        console.error(e);
        alert("Upload fehlgeschlagen: " + (e.message || "Unbekannter Fehler"));
    } finally {
        setIsUploading(false);
        // Input resetten, damit man die gleiche Datei nochmal hochladen kann
        event.target.value = ""; 
    }
  };

  const handleDownloadFile = async (file: ProjectFile) => {
    try {
        await downloadFile(file.id, file.fileName);
    } catch (e) {
        console.error(e);
        alert("Fehler beim Herunterladen der Datei.");
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    if(!confirm("Datei wirklich löschen?")) return;
    try {
        await deleteFile(fileId);
        setFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (e) {
        alert("Konnte Datei nicht löschen");
    }
  };

  // Helper für Dateigröße Formatierung
  const formatBytes = (bytes: number, decimals = 2) => {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  if (isLoading) return <div className="p-8 text-center text-gray-500">Lade Projekt...</div>;
  if (error || !project) return <div className="p-8 text-center text-red-600">Fehler: {error ?? "Projekt nicht gefunden"}</div>;

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* --- HEADER BEREICH --- */}
      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
         <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
          <p className="text-gray-600 text-lg max-w-2xl whitespace-pre-line">{project.description}</p>
          
          <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
             <div className="flex items-center gap-1">
                <Users size={16} />
                <button 
                  onClick={() => setIsAddMemberModalOpen(true)}
                  className="hover:text-indigo-800 font-medium cursor-pointer"
                >
                  {members.length} Mitglieder
                </button>
             </div>
          </div>
        </div>

        {/* Buttons */}
        {user?.id === project.createdByUserId && (
          <div className="flex flex-wrap gap-3">
             <button onClick={() => setIsAddMemberModalOpen(true)} className="cursor-pointer px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition shadow-sm flex items-center gap-2">
               <Users size={18} /> <span>Team</span>
            </button>
            <button onClick={() => setIsTaskModalOpen(true)} className="cursor-pointer px-4 py-2 bg-[#00565a] text-white rounded-lg hover:bg-[#004144] transition shadow-sm flex items-center gap-2">
              <CheckSquare size={18} /> <span>Aufgabe</span>
            </button>
            <DeleteProjectButton 
                projectId={project.id} 
                projectName={project.title} 
                // Falls DeleteProjectButton kein Navigate eingebaut hat, musst du es hier übergeben oder dort regeln
                // onDeleteSuccess={() => navigate('/')} 
            />
          </div>
        )}
      </div>

      {/* --- KANBAN BOARD --- */}
      <div className="mt-8 border-b border-gray-200 pb-12">
        {project.tasks && (
            <ProjectKanbanBoard 
                initialTasks={project.tasks} 
                projectId={project.id}
                onTaskUpdate={handleTaskStatusChange}
            />
        )}
      </div>

      {/* --- DATEI BEREICH --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Linke Spalte: Upload Zone */}
        <div className="lg:col-span-1">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <UploadCloud size={24} /> Dateien hochladen
            </h2>
            <div className="flex items-center justify-center w-full">
                <label 
                    htmlFor="dropzone-file" 
                    className={`
                        flex flex-col items-center justify-center w-full h-64 
                        border-2 border-dashed rounded-lg cursor-pointer 
                        bg-gray-50 hover:bg-gray-100 transition-colors
                        ${isUploading ? 'opacity-50 pointer-events-none' : 'border-gray-300 hover:border-indigo-500'}
                    `}
                >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6 text-gray-500">
                        {isUploading ? (
                             <div className="flex flex-col items-center">
                                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-2"></div>
                                <span className="text-sm font-semibold">Wird hochgeladen...</span>
                             </div>
                        ) : (
                            <>
                                <UploadCloud className="w-10 h-10 mb-4 text-gray-400" />
                                <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Klicken zum Upload</span></p>
                                <p className="text-xs text-center text-gray-400 px-4">Alle Formate erlaubt (Max. 50MB)</p>
                            </>
                        )}
                    </div>
                    <input 
                        id="dropzone-file" 
                        type="file" 
                        className="hidden" 
                        onChange={handleFileUpload}
                        disabled={isUploading}
                    />
                </label>
            </div> 
        </div>

        {/* Rechte/Untere Spalte: Dateiliste */}
        <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FileText size={24} /> Projektdateien ({files.length})
            </h2>
            
            {files.length === 0 ? (
                <div className="bg-white rounded-lg border border-gray-200 p-12 text-center text-gray-500 italic">
                    Dieses Projekt hat noch keine Dateien.
                </div>
            ) : (
                <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 shadow-sm max-h-[500px] overflow-y-auto">
                    {files.map((file) => (
                        <div key={file.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-4 overflow-hidden">
                                <div className="bg-indigo-50 p-3 rounded-lg text-indigo-600">
                                    <FileText size={24} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate" title={file.fileName}>
                                        {file.fileName}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                        <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">{formatBytes(file.fileSize)}</span>
                                        <span>•</span>
                                        <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                                        {file.uploader && (
                                            <>
                                                <span>•</span>
                                                <span title="Hochgeladen von">{file.uploader.firstName} {file.uploader.lastName?.[0]}.</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                {/* Download Link ersetzt durch Button mit onClick */}
                                <button 
                                    onClick={() => handleDownloadFile(file)}
                                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                                    title="Herunterladen"
                                >
                                    <Download size={18} />
                                </button>

                                {(user?.id === file.uploadedByUserId || user?.id === project.createdByUserId) && (
                                    <button 
                                        onClick={() => handleDeleteFile(file.id)}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                        title="Löschen"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>

      {/* --- MODALS --- */}
      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        projectStartDate={project.startDate}
        projectDueDate={project.dueDate}
      />

      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        projectId={project!.id}
        currentMembers={members}
        onMemberChanged={handleMemberChanged}
      />
    </div>
  );
}