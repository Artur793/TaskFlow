import { Request, Response } from "express";
import { TaskRepository } from "../database/repository/task.repository";
import { TaskAssignmentRepository } from "../database/repository/taskAssignment.repository";
import { createTaskSchema, updateTaskSchema } from "../validation/task.validation";
import { ProjectMemberRepository } from "../database/repository/projectMembers.repository";
import { ProjectRepository } from "../database/repository/project.repository";

export class TaskController {
    constructor(
        private readonly taskRepository: TaskRepository,
        private readonly taskAssignmentRepository: TaskAssignmentRepository,
        private readonly projectMemberRepository: ProjectMemberRepository,
        private readonly projectRepository: ProjectRepository,
    ) {}

    //Get /task?projectId=1&withRelations=true
    async getTasks(req: Request, res: Response) {
        const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
        const withRelations = req.query.withRelations !== "false";
        let tasks;
        if (projectId) {
            tasks = await this.taskRepository.getByProjectId(projectId);
        } else {
            tasks = await this.taskRepository.getAllTasks(withRelations);
        }
        res.send(tasks);
    }

    // fetch a single task by its id GET /tasks/:id
    async getTaskById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const task = await this.taskRepository.getTaskById(id, true);
        if (!task) {
            res.status(404).json({ errors: "Task not found" });
            return;
        }
        res.send(task);
    }

    //POST/tasks
    async createTask(req: Request, res: Response) {
        const data = createTaskSchema.parse(req.body);
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ errors: "Unauthorized" });
        }

        const hasAccess = await this.projectMemberRepository.isMember(data.projectId, userId);

        if (!hasAccess) {
            return res.status(403).json({
                errors: "Forbidden: You are not a member of this project.",
            });
        }

        const project = await this.projectRepository.getProjectById(data.projectId);

        if (!project) {
            return res.status(404).json({
                errors: "Project not found",
            });
        }

        if (data.startDate < project.startDate || data.dueDate > project.dueDate) {
            return res.status(400).json({
                errors: "Task dates must be within project start and due dates.",
            });
        }

        // Block wird nie erreicht, da die Validierung bereits im Schema erfolgt
        if (data.dueDate < data.startDate) {
            return res.status(400).json({
                errors: "Task due date cannot be earlier than start date.",
            });
        }

        const existingTasks = await this.taskRepository.getByProjectId(data.projectId, false);
        
        const maxPosition = existingTasks.reduce((max, t) => (t.position > max ? t.position : max), 0);
        
        const position = maxPosition + 1000;

        const task = await this.taskRepository.create({ ...data, position });
        res.status(201).send(task);
    }

    //PATCH /tasks/:id
    //updating an existing task by ID
    async updateTask(req: Request, res: Response) {
        const id = Number(req.params.id);
        const data = updateTaskSchema.parse(req.body);
        const updated = this.taskRepository.update(id, data);
        if (!updated) {
            res.status(404).json({ errors: "Task not found" });
            return;
        }
        res.send(updated);
    }

    // DELETE /tasks/:id
    async deleteTask(req: Request, res: Response) {
        const id = Number(req.params.id);
        await this.taskRepository.delete(id);
        res.status(204).send();
    }

    async getTaskByProjectId(req: Request, res: Response) {
        const projectId = Number(req.params.projectId);
        const tasks = await this.taskRepository.getByProjectId(projectId);
        res.send(tasks);
    }
}
