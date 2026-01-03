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

    // POST /projects
    async createProjects(req: Request, res: Response): Promise<void> {
        // validate request body with zod ; throws ValidationError of invalid
        const data = createProjectSchema.parse(req.body);
        const project = await this.projectRepository.create_Project(data);
        res.status(201).send(project); // return created project with HTpp 201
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

    // GET /pojeccts/users/
    async getProjectsWithUsers(req: Request, res: Response): Promise<void> {
        const rows = await this.projectRepository.getProjectsWithUsers( );
        res.send(rows);
    }
}