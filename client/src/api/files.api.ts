// client/src/api/files.api.ts
import { apiFetch } from "./http";

export type ProjectFile = {
    id: number;
    fileName: string;
    fileSize: number; // in Bytes
    mimeType: string;
    uploadedByUserId: number;
    projectId: number;
    createdAt: string;
    uploader?: {
        firstName: string;
        lastName: string;
    };
};

/**
 * GET /projects/:projectId/files
 */
export function getProjectFiles(projectId: number) {
    return apiFetch<ProjectFile[]>(`/projects/${projectId}/files`);
}

/**
 * POST /projects/:projectId/files
 * Nutzt FormData für den File-Upload
 */
export function uploadProjectFile(projectId: number, file: File) {
    const formData = new FormData();
    formData.append("file", file);

    // WICHTIG: Wir nutzen hier direkt fetch(), weil apiFetch oft json-Header
    // mitschickt, die bei FormData stören (Browser setzt Boundary automatisch).
    const token = localStorage.getItem("accessToken");

    return fetch(`/api/projects/${projectId}/files`, {
        method: "POST",
        headers: {
            Authorization: token ? token : "",
        },
        body: formData,
    }).then(async (res) => {
        if (!res.ok) {
            let errorMsg = "Upload failed";
            try {
                const err = await res.json();
                errorMsg = err.errors || errorMsg;
            } catch (_e) {
                /* ignore json parse error */
            }
            throw new Error(errorMsg);
        }
        return res.json() as Promise<ProjectFile>;
    });
}

export async function downloadFile(fileId: number, fileName: string) {
    const token = localStorage.getItem("accessToken");

    const response = await fetch(`/api/files/${fileId}/download`, {
        method: "GET",
        headers: {
            Authorization: token || "",
        },
    });

    if (!response.ok) {
        let errMsg = "Download fehlgeschlagen";
        try {
            // Versuche Fehlertext zu lesen
            const errJson = await response.json();
            errMsg = errJson.errors || errMsg;
        } catch (_e) {
            // ignore parse error
        }
        throw new Error(errMsg);
    }

    // PRÜFUNG: Ist es wirklich ein Blob oder versehentlich JSON?
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
        const json = await response.json();
        throw new Error(json.errors || "Server sandte JSON statt Datei");
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}
/**
 * DELETE /files/:fileId
 */
export function deleteFile(fileId: number) {
    return apiFetch<void>(`/files/${fileId}`, {
        method: "DELETE",
    });
}
