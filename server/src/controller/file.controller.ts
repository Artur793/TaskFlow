import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { FileRepository } from "../database/repository/file.repository";
import { ProjectRepository } from "../database/repository/project.repository";

export class FileController {
    constructor(
        private readonly fileRepository: FileRepository,
        private readonly projectRepository: ProjectRepository
    ) {}

    // POST /api/projects/:projectId/files
    // Erwartet Multer Middleware davor! z.B. upload.single('file')
    async uploadFile(req: Request, res: Response) {
        const projectId = Number(req.params.projectId);
        const userId = req.user?.id;
        const uploadedFile = req.file; // Von Multer bereitgestellt

        if (!userId || !uploadedFile) {
            // Falls Fehler, Datei direkt wieder löschen damit kein Müll bleibt
            if(uploadedFile) fs.unlinkSync(uploadedFile.path); 
            return res.status(400).json({ errors: 'Bad Request: No file or user' });
        }

        // Check Access (Ist User im Projekt?)
        const isMember = await this.projectRepository.isUserMemberOrOwner(projectId, userId);
        if(!isMember) {
            fs.unlinkSync(uploadedFile.path);
            return res.status(403).json({ errors: 'Forbidden' });
        }

        try {
            const newFile = await this.fileRepository.create({
                fileName: uploadedFile.originalname,
                filePath: uploadedFile.path, // Pfad den Multer generiert hat
                fileSize: uploadedFile.size,
                mimeType: uploadedFile.mimetype,
                projectId: projectId,
                uploadedByUserId: userId
            });

            res.status(201).json(newFile);
        } catch (error) {
            // Bei DB Fehler File löschen
            fs.unlinkSync(uploadedFile.path);
            console.error("Upload Error", error);
            res.status(500).json({ errors: 'Internal Server Error' });
        }
    }

    // GET /api/projects/:projectId/files
    async getProjectFiles(req: Request, res: Response) {
        const projectId = Number(req.params.projectId);
        const userId = req.user?.id;

        if(!userId) return res.status(401).send();

        // Check Access
        const isMember = await this.projectRepository.isUserMemberOrOwner(projectId, userId);
        if(!isMember) return res.status(403).json({ errors: 'Forbidden' });

        const files = await this.fileRepository.getFilesByProjectId(projectId);
        res.json(files);
    }

    // GET /api/files/:fileId/download
    async downloadFile(req: Request, res: Response) {
        const fileId = Number(req.params.fileId);
        const userId = req.user?.id;

        const fileRecord = await this.fileRepository.getFileById(fileId);
        if(!fileRecord) return res.status(404).json({ errors: 'File not found' });

        // Security Check: Darf der User das Projekt sehen zu dem die Datei gehört?
        const isMember = await this.projectRepository.isUserMemberOrOwner(fileRecord.projectId, userId!);
        if(!isMember) return res.status(403).json({ errors: 'Forbidden' });

        // Datei an Client senden
        const absolutePath = path.resolve(fileRecord.filePath);
        if (fs.existsSync(absolutePath)) {
            res.download(absolutePath, fileRecord.fileName);
        } else {
            res.status(404).json({ errors: 'File missing on disk' });
        }
    }

    // DELETE /api/files/:fileId
    async deleteFile(req: Request, res: Response) {
        const fileId = Number(req.params.fileId);
        const userId = req.user?.id;

        const fileRecord = await this.fileRepository.getFileById(fileId);
        if(!fileRecord) return res.status(404).json({ errors: 'File not found' });

        // Nur Uploader oder Project Owner darf löschen
        const project = await this.projectRepository.getProjectById(fileRecord.projectId);
        
        const isUploader = fileRecord.uploadedByUserId === userId;
        const isProjectOwner = project?.createdByUserId === userId;

        if (!isUploader && !isProjectOwner) {
            return res.status(403).json({ errors: 'Forbidden: Only uploader or project owner can delete' });
        }

        try {
            // 1. Aus DB löschen
            await this.fileRepository.delete(fileId);
            
            // 2. Von Festplatte löschen
            if (fs.existsSync(fileRecord.filePath)) {
                fs.unlinkSync(fileRecord.filePath);
            }
            res.status(204).send();
        } catch (error) {
            console.error("Delete Error", error);
            res.status(500).json({ errors: 'Could not delete file' });
        }
    }
}