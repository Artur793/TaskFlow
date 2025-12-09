import { db, Database } from "./database/db";
import { ProjectRepository } from "./database/repository/project.repository";
import { TaskRepository } from "./database/repository/task.repository";
import { CommentRepository } from "./database/repository/comment.repository";
import { TaskAssignmentRepository } from "./database/repository/taskAssignment.repository";
import { CreateProjectController } from "./controller/project.controller";
import { App } from "./app";
import { Server } from "./server";
import { ENV, EnvType } from "./config/env.config";

export const DI = {} as {
    db: Database;
    env: EnvType;
    repositories: {
        project: ProjectRepository;
        task: TaskRepository;
        comment: CommentRepository;
        taskAssignment: TaskAssignmentRepository;
    };
    controllers: {
        project: CreateProjectController;
    };
    app: App;
    server: Server;
};

export function initializeDependencyInjection() {
    DI.db = db;
    DI.env = ENV;

    DI.repositories = {
        project: new ProjectRepository(DI.db),
        task: new TaskRepository(DI.db),
        comment: new CommentRepository(DI.db),
        taskAssignment: new TaskAssignmentRepository(DI.db),
    };

    DI.controllers = {
        project: new CreateProjectController(DI.repositories.project),
    };

    DI.app = new App(DI.controllers.project);
    DI.server = new Server(DI.app, DI.env);
}
