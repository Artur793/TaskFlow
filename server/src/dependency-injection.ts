import { db, Database } from "./database/db";
import { ProjectRepository } from "./database/repository/project.repository";
import { TaskRepository } from "./database/repository/task.repository";
import { CommentRepository } from "./database/repository/comment.repository";
import { TaskAssignmentRepository } from "./database/repository/taskAssignment.repository";
import { UserRepository } from "./database/repository/user.repository";
import { ProjectMemberRepository } from "./database/repository/projectMembers.repository";
import { NotificationRepository } from "./database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "./database/repository/userNotificationPreference.repository";
import { FileRepository } from "./database/repository/file.repository";

import { CreateProjectController } from "./controller/project.controller";
import { AuthController } from "./controller/auth.controller";
import { UserController } from "./controller/user.controller";
import { TaskController } from "./controller/task.controller";
import { CommentController } from "./controller/comment.controller";
import { TaskAssignmentController } from "./controller/taskAssignment.controller";
import { ProjectMembersController } from "./controller/projectMembers.controller";
import { NotificationController } from "./controller/notification.controller";
import { FileController } from "./controller/file.controller";

import { App } from "./app";
import { Server } from "./server";
import { ENV, EnvType } from "./config/env.config";

import { PasswordHasher } from "./utils/password-hasher";
import { Jwt } from "./utils/jwt";
import { NotificationService } from "./services/notification.service";
import { setupNotificationListeners } from "./listeners/notificationListeners";

export const DI = {} as {
    db: Database;
    env: EnvType;
    repositories: {
        project: ProjectRepository;
        task: TaskRepository;
        comment: CommentRepository;
        taskAssignment: TaskAssignmentRepository;
        user: UserRepository;
        projectMember: ProjectMemberRepository;
        file: FileRepository;
        notification: NotificationRepository;
        userNotificationPreference: UserNotificationPreferenceRepository;
    };
    controllers: {
        project: CreateProjectController;
        auth: AuthController;
        user: UserController;
        task: TaskController;
        comment: CommentController;
        taskAssignment: TaskAssignmentController;
        projectMember: ProjectMembersController;
        notification: NotificationController;
        file: FileController;
    };
    services: {
        notification: NotificationService;
    }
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
            expiresIn: 7 * 24 * 60 * 60, // 7 days in seconds
            issuer: "taskflow-api",
        }),
    };

    DI.repositories = {
        project: new ProjectRepository(DI.db),
        task: new TaskRepository(DI.db),
        comment: new CommentRepository(DI.db),
        taskAssignment: new TaskAssignmentRepository(DI.db),
        user: new UserRepository(DI.db),
        projectMember: new ProjectMemberRepository(DI.db),
        notification: new NotificationRepository(DI.db),
        userNotificationPreference: new UserNotificationPreferenceRepository(DI.db),
        file: new FileRepository(DI.db),
    };

    DI.services = {
        notification: new NotificationService(
            DI.repositories.notification,
            DI.repositories.userNotificationPreference,
        ),
    };

    setupNotificationListeners(DI.services.notification);

    DI.controllers = {
        project: new CreateProjectController(DI.repositories.project),
        auth: new AuthController(DI.repositories.user, DI.utils.passwordHasher, DI.utils.jwt),
        user: new UserController(DI.repositories.user, DI.utils.passwordHasher),
        task: new TaskController(
            DI.repositories.task,
            DI.repositories.taskAssignment,
            DI.repositories.projectMember,
            DI.repositories.project,
        ),
        comment: new CommentController(DI.repositories.comment, DI.repositories.task),
        taskAssignment: new TaskAssignmentController(
            DI.repositories.taskAssignment,
            DI.repositories.task,
            DI.repositories.user,
            DI.repositories.projectMember,
        ),
        projectMember: new ProjectMembersController(
            DI.repositories.project,
            DI.repositories.projectMember,
        ),
        file: new FileController(
            DI.repositories.file,
            DI.repositories.project
        ),
        notification: new NotificationController(
            DI.services.notification,
            DI.repositories.userNotificationPreference,
        ),
    };

    DI.app = new App(
        DI.controllers.project,
        DI.controllers.auth,
        DI.controllers.user,
        DI.controllers.task,
        DI.controllers.comment,
        DI.controllers.taskAssignment,
        DI.controllers.projectMember,
        DI.controllers.notification,
        DI.controllers.file,
        );
    DI.server = new Server(DI.app, DI.env);
}
