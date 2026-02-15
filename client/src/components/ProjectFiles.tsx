// src/components/ProjectFiles.tsx
import React, { useState, useEffect } from "react";
import { UploadCloud, FileText, Download, Trash2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import {
    getProjectFiles,
    uploadProjectFile,
    deleteFile,
    downloadFile,
    type ProjectFile,
} from "../api/files.api";

interface ProjectFilesProps {
    projectId: number;
    projectOwnerId: number;
}

export default function ProjectFiles({ projectId, projectOwnerId }: ProjectFilesProps) {
    const { user } = useAuth();
    const [files, setFiles] = useState<ProjectFile[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    
    // Neuer State für Drag & Drop Feedback
    const [isDragging, setIsDragging] = useState(false);

    // Dateien beim Laden der Komponente abrufen
    useEffect(() => {
        const loadFiles = async () => {
            try {
                const data = await getProjectFiles(projectId);
                setFiles(data);
            } catch (err) {
                console.error("Fehler beim Laden der Dateien:", err);
            } finally {
                setIsLoading(false);
            }
        };
        loadFiles();
    }, [projectId]);

    // --- LOGIC (Shared) ---

    const processFile = async (file: File) => {
        if (file.size > 10 * 1024 * 1024) {
            alert("Datei ist zu groß (Max 10MB)");
            return;
        }

        setIsUploading(true);
        try {
            const newFile = await uploadProjectFile(projectId, file);
            setFiles((prev) => [newFile, ...prev]);
        } catch (_e) {
            console.error(_e);
            alert("Upload fehlgeschlagen: " + (_e instanceof Error && _e.message ? _e.message : "Unbekannter Fehler"));
        } finally {
            setIsUploading(false);
        }
    };

    // --- HANDLER ---

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        
        await processFile(file);
        // Input zurücksetzen, damit die gleiche Datei nochmal gewählt werden könnte
        event.target.value = "";
    };

    // Drag handlers
    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isDragging) setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const file = e.dataTransfer.files?.[0];
        if (file) {
            await processFile(file);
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
        if (!confirm("Datei wirklich löschen?")) return;
        try {
            await deleteFile(fileId);
            setFiles((prev) => prev.filter((f) => f.id !== fileId));
        } catch (_e) {
            alert("Konnte Datei nicht löschen");
        }
    };

    const formatBytes = (bytes: number, decimals = 2) => {
        if (!+bytes) return "0 Bytes";
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    };

    // --- RENDER ---

    if (isLoading) return <div className="text-gray-500 py-4">Lade Dateien...</div>;

    // Dynamische Klassen für die Dropzone berechnen
    let dropzoneClasses = `
        flex flex-col items-center justify-center w-full h-64 
        border-2 border-dashed rounded-lg cursor-pointer 
        transition-all duration-200
    `;

    if (isUploading) {
        dropzoneClasses += " opacity-50 pointer-events-none border-gray-300 bg-gray-50";
    } else if (isDragging) {
        // Style wenn Datei über dem Feld schwebt
        dropzoneClasses += " border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 ring-opacity-50 scale-[1.02]";
    } else {
        // Normaler Style
        dropzoneClasses += " border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-indigo-500";
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Linke Spalte: Upload Zone */}
            <div className="lg:col-span-1">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <UploadCloud size={24} /> Dateien hochladen
                </h2>
                <div className="flex items-center justify-center w-full">
                    <label
                        htmlFor="dropzone-file"
                        className={dropzoneClasses}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-gray-500">
                            {isUploading ? (
                                <div className="flex flex-col items-center">
                                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-2"></div>
                                    <span className="text-sm font-semibold">
                                        Wird hochgeladen...
                                    </span>
                                </div>
                            ) : (
                                <>
                                    <UploadCloud 
                                        className={`w-10 h-10 mb-4 transition-colors ${isDragging ? "text-indigo-600" : "text-gray-400"}`} 
                                    />
                                    <p className="mb-2 text-sm text-gray-500">
                                        <span className="font-semibold">Klicken</span> oder Datei hierher ziehen
                                    </p>
                                    <p className="text-xs text-center text-gray-400 px-4">
                                        Alle Formate erlaubt (Max. 10MB)
                                    </p>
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
                    <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 shadow-sm max-h-125 overflow-y-auto">
                        {files.map((file) => (
                            <div
                                key={file.id}
                                className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors group"
                            >
                                <div className="flex items-center gap-4 overflow-hidden">
                                    <div className="bg-indigo-50 p-3 rounded-lg text-indigo-600">
                                        <FileText size={24} />
                                    </div>
                                    <div className="min-w-0">
                                        <p
                                            className="text-sm font-semibold text-gray-900 truncate"
                                            title={file.fileName}
                                        >
                                            {file.fileName}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                            <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">
                                                {formatBytes(file.fileSize)}
                                            </span>
                                            <span>•</span>
                                            <span>
                                                {new Date(file.createdAt).toLocaleDateString()}
                                            </span>
                                            {file.uploader && (
                                                <>
                                                    <span>•</span>
                                                    <span title="Hochgeladen von">
                                                        {file.uploader.firstName}{" "}
                                                        {file.uploader.lastName?.[0]}.
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1 opacity-100 sm:group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleDownloadFile(file)}
                                        className="p-2 text-gray-400 hover:text-indigo-600  rounded-md transition-colors cursor-pointer"
                                        title="Herunterladen"
                                    >
                                        <Download size={18} />
                                    </button>

                                    {(user?.id === file.uploadedByUserId ||
                                        user?.id === projectOwnerId) && (
                                        <button
                                            onClick={() => handleDeleteFile(file.id)}
                                            className="p-2 text-red-600 hover:text-red-700 rounded-md transition-colors cursor-pointer"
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
    );
}