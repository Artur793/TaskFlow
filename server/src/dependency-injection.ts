import { db, Database } from "./database/db";
import { ProjectRepository } from "./database/repository/project.repository";
import { TaskRepository } from "./database/repository/task.repository";
import { CommentRepository } from "./database/repository/comment.repository";
import { TaskAssignmentRepository } from "./database/repository/taskAssignment.repository";
import { UserRepository } from "./database/repository/user.repository";

import { CreateProjectController } from "./controller/project.controller";
import { AuthController } from "./controller/auth.controller";

import { App } from "./app";
import { Server } from "./server";
import { ENV, EnvType } from "./config/env.config";

import { PasswordHasher } from "./utils/password-hasher";
import { Jwt } from "./utils/jwt";

export const DI = {} as {
    db: Database;
    env: EnvType;
    repositories: {
        project: ProjectRepository;
        task: TaskRepository;
        comment: CommentRepository;
        taskAssignment: TaskAssignmentRepository;
        user: UserRepository;
    };
    controllers: {
        project: CreateProjectController;
        auth: AuthController;
    };
    utils: {
        passwordHasher: PasswordHasher;
        jwt: Jwt;
    };
    app: App;
    server: Server;
};

export function initializeDependencyInjection() {
    DI.db = db;
    DI.env = ENV;

    DI.utils = {
        passwordHasher: new PasswordHasher(10),
        jwt: new Jwt(ENV.JWT_SECRET, {
            expiresIn: 3600,
            issuer: "taskflow-api",
        }),
    };

    DI.repositories = {
        project: new ProjectRepository(DI.db),
        task: new TaskRepository(DI.db),
        comment: new CommentRepository(DI.db),
        taskAssignment: new TaskAssignmentRepository(DI.db),
        user: new UserRepository(DI.db),
    };

    DI.controllers = {
        project: new CreateProjectController(DI.repositories.project),
        auth: new AuthController(
            DI.repositories.user,
            DI.utils.passwordHasher,
            DI.utils.jwt,
        ),
    };

    DI.app = new App(DI.controllers.project, DI.controllers.auth);
    DI.server = new Server(DI.app, DI.env);
}
