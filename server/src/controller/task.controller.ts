import {Request, Response} from 'express';
import { TaskRepository}  from "../database/repository/task.repository";
import {TaskAssignmentRepository} from "../database/repository/taskAssignment.repository";
import {
    createTaskSchema,
    updateTaskSchema,
} from "../validation/task.validation";
import { ProjectRepository } from '../database/repository/project.repository';

export class TaskController {
    constructor(
        private readonly taskRepository: TaskRepository,
        private readonly taskAssignmentRepository: TaskAssignmentRepository,
        private readonly projectRepository: ProjectRepository,
    ) {}

    //Get /task?projectId=1&withRelations=true
    async getTasks(req: Request, res: Response) {
        const projectId = req.query.projectId
        ?Number(req.query.projectId) //convert query param to number if provided
        : undefined;
        const withRelations = req.query.withRelations !== "false"; // include relations unless explicitly set to "false"
        let tasks;
        if (projectId) {
            tasks = await this.taskRepository.getByProjectId(projectId);
        }else {
            // Get all tasks
            tasks = await this.taskRepository.getAllTasks(withRelations);
        }
        res.send(tasks); // return tasks as json response
    }

    // fetch a single task by its id GET /tasks/:id
    async getTaskById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const task = await this.taskRepository.getTaskById(id,true);
        if (!task) {
            res.status(404).json({errors:'Task not found'});
            return;
        }
        res.send(task);
    }

    //POST/tasks
    async createTask(req: Request, res: Response) {
        const data = createTaskSchema.parse(req.body);
        const userId = req.user?.id; // Aus Auth Middleware

        if (!userId) {
             return res.status(401).json({ errors: 'Unauthorized' });
        }

        // NEU: Check - Darf der User in diesem Projekt Tasks erstellen?
        const hasAccess = await this.projectRepository.isUserMemberOrOwner(data.projectId, userId);

        if (!hasAccess) {
            return res.status(403).json({ 
                errors: 'Forbidden: You are not a member of this project.' 
            });
        }

        const task = await this.taskRepository.create(data);
        res.status(201).send(task);
    }

    //PATCH /tasks/:id
    //updating an existing task by ID
    async updateTask(req: Request, res: Response) {
        const id = Number(req.params.id);
        const data = updateTaskSchema.parse(req.body);
        const updated = this.taskRepository.update(id,data);
        if (!updated) {
            res.status(404).json({errors:'Task not found'});
            return;
        }
        res.send(updated);
    }

    // DELETE /tasks/:id
    async deleteTask(req: Request, res: Response) {
        const id = Number(req.params.id);
        await this.taskRepository.delete(id);
        res.status(204).send(); // return 204 No content (successful deletion )

    }

    async getTaskByProjectId(req: Request, res: Response) {
        const projectId = Number(req.params.projectId);
        const tasks = await this.taskRepository.getByProjectId(projectId);
        res.send(tasks);
    }

   /* //POST /tasks/:id/assign (Body : {userId:number})
    //assign a user to a task
    async assignUser(req: Request, res: Response): Promise<void> {
        const taskId= Number(req.params.id);
        const {userId} = req.body;
        await this.taskAssignmentRepository.assignUser(taskId, userId);
        res.status(201).send();
    }

    //Delete /tasks/:taskId/unassign/:userId
    // Remove a user assignment from a task
    async unassignUser(req: Request, res: Response): Promise<void> {
        const taskId= Number(req.params.taskId);
        const userId = Number(req.params.userId);
        await this.taskAssignmentRepository.removeUser(taskId, userId);
        res.status(204).send();
    } */
}