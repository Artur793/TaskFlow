import { EventEmitter } from "events";

export const eventEmitter = new EventEmitter();

export type NotificationEvents =
    | {
    type: "user-added-to-project";
    userId: number;
    projectId: number;
    projectTitle: string;
    addedByName: string;
}
    | {
    type: "user-removed-from-project";
    userId: number;
    projectId: number;
    projectTitle: string;
    removedByName: string;
}
    | {
    type: "user-assigned-to-task";
    userId: number;
    taskId: number;
    taskTitle: string;
    projectId: number;
    assignedByName: string;
}
    | {
    type: "user-unassigned-from-task";
    userId: number;
    taskId: number;
    taskTitle: string;
    projectId: number;
    unassignedByName: string;
}
    | {
    type: "task-comment-created";
    taskId: number;
    taskTitle: string;
    authorId: number;
    authorName: string;
    assigneeIds: number[];
};


export function emitNotificationEvent(event: NotificationEvents) {
    eventEmitter.emit(event.type, event);
}
