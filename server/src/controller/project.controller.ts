import { Request, Response } from "express";
import { ProjectRepository, ProjectFilterOptions } from "../database/repository/project.repository";
import {
    createProjectSchema,
    dbCreateProject,
    updateProjectSchema,
} from "../validation/project.validation";
import { projects } from "../database/schema/projects.schema";
import { start } from "repl";
import { db } from "../database/db";

//controller class that handles HTTP requests for projects
export class CreateProjectController {
    // Inject the repository dependency (data access layer)
    constructor(private readonly projectRepository: ProjectRepository) {}

    // Get /project?withRelations=true
    async getProjects(req: Request, res: Response): Promise<void> {
        //process query parameter ; default : true -> load projects with theirs tasks
        const withRelations = req.query.withRelations !== "false";
        const searchTerm = req.query.search ? String(req.query.search) : "";
        const projects = await this.projectRepository.getAllProjects(withRelations, searchTerm);
        res.send(projects);
    }

    // GET /project/:id
    async getProjectById(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const project = await this.projectRepository.getProjectById(id, true);
        if (!project) {
            res.status(404).json({ errors: "Project not found" });
        }
        res.send(project);
    }

    // GET /projects/my-projects
    // Lädt alle Projekte, in denen der User Owner oder Mitglied ist
    async getUserProjects(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({ errors: "Unauthorized" });
            return;
        }

        // 1. Filter & Sortierung aus Query extrahieren
        const filter: ProjectFilterOptions = {
            searchTerm: req.query.search ? String(req.query.search) : undefined,
            sortBy: (req.query.sortBy as "title" | "startDate" | "dueDate") || undefined,
            sortOrder: (req.query.sortOrder as "asc" | "desc") || "asc",
        };

        try {
            // 2. An Repository übergeben
            const projects = await this.projectRepository.getProjectsByUserId(userId, filter);
            res.json(projects);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not fetch user projects" });
        }
    }

    // GET /projects/:id/users
    async getUsersForProject(req: Request, res: Response): Promise<void> {
        const projectId = Number(req.params.id);

        if (isNaN(projectId)) {
            res.status(400).json({ errors: "Invalid project ID" });
            return;
        }

        // Projekt existiert?
        const project = await this.projectRepository.getProjectById(projectId, false);
        if (!project) {
            res.status(404).json({ errors: "Project not found" });
            return;
        }

        // Sicherheitscheck: Nur Mitglieder oder Owner dürfen die Liste sehen
        const isAllowed = await this.projectRepository.isUserMemberOrOwner(projectId, req.user!.id);

        if (!isAllowed) {
            res.status(403).json({ errors: "Forbidden" });
            return;
        }

        const users = await this.projectRepository.getUsersForProject(projectId);
        res.json(users);
    }

    // GET /projects/:id/author
    async getAuthor(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            res.status(400).json({ errors: "Invalid project ID" });
            return;
        }

        try {
            const author = await this.projectRepository.getProjectAuthor(id);
            if (!author) {
                res.status(404).json({ errors: "Author not found" });
                return;
            }
            res.json(author);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: "Could not fetch project author" });
        }
    }

    // POST /projects
    async createProjects(req: Request, res: Response): Promise<void> {
        try {
            const parsedData = createProjectSchema.parse(req.body);

            const projectData = {
                ...parsedData,
                createdByUserId: req.user!.id,
            };

            const project = await this.projectRepository.create_Project(projectData);

            res.status(201).send(project);
        } catch (error) {
            if (error instanceof Error && "issues" in error) {
                const zodError = error as any;
                res.status(400).json({
                    error: zodError.issues?.[0]?.message || "Validation error",
                });
                return;
            }
            throw error;
        }
    }

    // PATCH /projects/:id
    async updateProject(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const data = req.body;

        // --- SICHERHEITS-CHECK START ---
        const existingProject = await this.projectRepository.getProjectById(id, false);

        if (!existingProject) {
            res.status(404).json({ errors: "Project not found" });
            return;
        }

        if (existingProject.createdByUserId !== req.user!.id) {
            res.status(403).json({ errors: "Forbidden: You can only update your own projects" });
            return;
        }
        // --- SICHERHEITS-CHECK ENDE ---

        const project = await this.projectRepository.update_Project(id, data);
        res.send(project);
    }

    // DELETE /projects/:id
    async delete_Project(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);

        // --- SICHERHEITS-CHECK START ---
        const existingProject = await this.projectRepository.getProjectById(id, false);

        if (!existingProject) {
            res.status(404).json({ errors: "Project not found" });
            return;
        }

        if (existingProject.createdByUserId !== req.user!.id) {
            res.status(403).json({ errors: "Forbidden: You can only delete your own projects" });
            return;
        }
        // --- SICHERHEITS-CHECK ENDE ---

        await this.projectRepository.delete_Project(id);
        res.status(204).send();
    }
}
