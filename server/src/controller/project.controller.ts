import { Request , Response } from 'express';
import { ProjectRepository} from "../database/repository/project.repository";
import { createProjectSchema, updateProjectSchema} from "../validation/project.validation";

//controller class that handles HTTP requests for projects
export class CreateProjectController {
    // Inject the repository dependency (data access layer)
    constructor(private readonly projectRepository: ProjectRepository) {}

    // Get /project?withRelations=true
    async getProjects(req: Request, res: Response): Promise<void> {
        //process query parameter ; default : true -> load projects with theirs tasks
        const withRelations = req.query.withRelations !== "false";
        const projects = await this.projectRepository.getAllProjects(withRelations);
        res.send(projects);
    }

    // GET /project/:id
    async getProjectById(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const project = await this.projectRepository.getProjectById(id,true);
        if (!project) {
            res.status(404).json({errors:'Project not found'});
        }
        res.send(project);
    }

    // GET /projects/my-projects
    // Lädt alle Projekte, in denen der User Owner oder Mitglied ist
    async getUserProjects(req: Request, res: Response): Promise<void> {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({ errors: 'Unauthorized' });
            return;
        }

        try {
            const projects = await this.projectRepository.getProjectsByUserId(userId);
            res.json(projects);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: 'Could not fetch user projects' });
        }
    }

    // project.controller.ts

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
        const isAllowed = await this.projectRepository.isUserMemberOrOwner(
            projectId,
            req.user!.id
        );

        if (!isAllowed) {
            res.status(403).json({ errors: "Forbidden" });
            return;
        }

        const users = await this.projectRepository.getUsersForProject(projectId);
        res.json(users);
    }

    // POST /projects
    async createProjects(req: Request, res: Response): Promise<void> {
        // validate request body with zod ; throws ValidationError of invalid
        const data = createProjectSchema.parse(req.body);

        const project = await this.projectRepository.create_Project(data);
        res.status(201).send(project); // return created project with HTpp 201
    }

    // PATCH /projects/:id
     // PATCH /projects/:id
    async updateProject(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const data = req.body;

        // --- SICHERHEITS-CHECK START ---
        const existingProject = await this.projectRepository.getProjectById(id, false);
        
        if (!existingProject) {
            res.status(404).json({ errors: 'Project not found' });
            return;
        }

        if (existingProject.createdByUserId !== req.user!.id) {
            res.status(403).json({ errors: 'Forbidden: You can only update your own projects' });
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
            res.status(404).json({ errors: 'Project not found' });
            return;
        }

        if (existingProject.createdByUserId !== req.user!.id) {
            res.status(403).json({ errors: 'Forbidden: You can only delete your own projects' });
            return;
        }
        // --- SICHERHEITS-CHECK ENDE ---

        await this.projectRepository.delete_Project(id);
        res.status(204).send(); 
    }

}