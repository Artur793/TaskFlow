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
    async getUserProjects(req: Request, res: Response): Promise<void> {
        // Wir greifen auf den User zu, den die 'prepareAuthentication' Middleware
        // in den Request gelegt hat.
        const userId = req.user?.id;

        // Sicherheitscheck: Falls die Route versehentlich ohne 'verifyAccess' aufgerufen wird
        if (!userId) {
            res.status(401).json({ errors: 'Unauthorized: User not logged in' });
            return;
        }

        try {
            const projects = await this.projectRepository.getProjectsByUserId(userId);
            res.send(projects);
        } catch (error) {
            console.error(error);
            res.status(500).json({ errors: 'Internal Server Error' });
        }
    }

    // POST /projects
    async createProjects(req: Request, res: Response): Promise<void> {
        // validate request body with zod ; throws ValidationError of invalid
        const data = createProjectSchema.parse(req.body);
        
        // Optional: Du könntest hier auch direkt den eingeloggten User als Owner setzen,
        // falls das Frontend die ID nicht mitschickt:
        // if (req.user) data.createdByUserId = req.user.id;

        const project = await this.projectRepository.create_Project(data);
        res.status(201).send(project); // return created project with HTpp 201
    }

    // PATCH /projects/:id
    async updateProject(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        const data = updateProjectSchema.parse(req.body);
        const project = await this.projectRepository.update_Project(id,data);
        if (!project) {
            res.status(404).json({errors:'Project not found'});
        }
        res.send(project);
    }

    //DELETE /projects/:id
    async delete_Project(req: Request, res: Response): Promise<void> {
        const id = Number(req.params.id);
        await this.projectRepository.delete_Project(id);
        res.status(204).send(); // 204 -> No content , deletion successful
    }
}