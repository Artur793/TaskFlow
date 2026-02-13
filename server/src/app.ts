import express, { Application } from "express";
import cors from "cors";
import path from "path";

import { CreateProjectController } from "./controller/project.controller";
import { AuthController } from "./controller/auth.controller";
import { UserController } from "./controller/user.controller";
import { TaskController } from "./controller/task.controller";
import { CommentController } from "./controller/comment.controller";
import { TaskAssignmentController } from "./controller/taskAssignment.controller";
import { ProjectMembersController } from "./controller/projectMembers.controller";
import { NotificationController } from "./controller/notification.controller";
import { FileController } from "./controller/file.controller";
import { MessageController } from "./controller/message.controller";
import { ConversationController } from "./controller/conversation.controller";

import { prepareAuthentication } from "./middleware/auth.middleware";
import { createRoutes } from "./routes/routes";

export class App {
    private readonly app: Application;

    constructor(
        private readonly projectController: CreateProjectController,
        private readonly authController: AuthController,
        private readonly userController: UserController,
        private readonly taskController: TaskController,
        private readonly commentController: CommentController,
        private readonly taskAssignmentController: TaskAssignmentController,
        private readonly projectMembersController: ProjectMembersController,
        private readonly notificationController: NotificationController,
        private readonly fileController: FileController,
        private readonly conversationController: ConversationController,
        private readonly messageController: MessageController,
    ) {
        this.app = express();
        this.registerMiddlewares();
        this.registerRoutes();
    }

    get expressApp(): Application {
        return this.app;
    }

    private registerMiddlewares() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use("/uploads/avatars", express.static(path.join(process.cwd(), "uploads/avatars")));
        this.app.use(prepareAuthentication);
    }

    private registerRoutes() {
        const router = createRoutes(
            this.projectController,
            this.authController,
            this.userController,
            this.taskController,
            this.commentController,
            this.taskAssignmentController,
            this.projectMembersController,
            this.notificationController,
            this.fileController,
            this.conversationController,
            this.messageController,
        );
        this.app.use(router);
    }
}
