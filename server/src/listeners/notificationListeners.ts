import { eventEmitter } from "../utils/eventEmitter";
import { NotificationService } from "../services/notification.service";

export function setupNotificationListeners(notificationService: NotificationService) {
    // USER ADDED TO PROJECT
    eventEmitter.on("user-added-to-project", async (event) => {
        await notificationService.createNotification({
            userId: event.userId,
            type: "project_add",
            title: "Du wurdest zu einem Projekt hinzugefügt",
            content: `${event.addedByName} hat dich zum Projekt "${event.projectTitle}" hinzugefügt.`,
            relatedEntityType: "project",
            relatedEntityId: event.projectId,
        });
    });

    // USER REMOVED FROM PROJECT
    eventEmitter.on("user-removed-from-project", async (event) => {
        await notificationService.createNotification({
            userId: event.userId,
            type: "project_remove",
            title: "Du wurdest aus einem Projekt entfernt",
            content: `${event.removedByName} hat dich aus dem Projekt "${event.projectTitle}" entfernt.`,
            relatedEntityType: "project",
            relatedEntityId: event.projectId,
        });
    });

    // USER ASSIGNED TO TASK
    eventEmitter.on("user-assigned-to-task", async (event) => {
        await notificationService.createNotification({
            userId: event.userId,
            type: "task_assign",
            title: "Dir wurde eine Aufgabe zugewiesen",
            content: `${event.assignedByName} hat dir die Aufgabe "${event.taskTitle}" zugewiesen.`,
            relatedEntityType: "task",
            relatedEntityId: event.taskId,
        });
    });

    // USER UNASSIGNED FROM TASK
    eventEmitter.on("user-unassigned-from-task", async (event) => {
        await notificationService.createNotification({
            userId: event.userId,
            type: "task_unassign",
            title: "Du wurdest von einer Aufgabe entfernt",
            content: `${event.unassignedByName} hat dich von der Aufgabe "${event.taskTitle}" entfernt.`,
            relatedEntityType: "task",
            relatedEntityId: event.taskId,
        });
    });

    // TASK COMMENT CREATED
    eventEmitter.on("task-comment-created", async (event) => {
        for (const assigneeId of event.assigneeIds) {
            if (assigneeId === event.authorId) continue;

            await notificationService.createNotification({
                userId: assigneeId,
                type: "task_comment",
                title: "Neuer Kommentar zu deiner Aufgabe",
                content: `${event.authorName} hat einen Kommentar zu "${event.taskTitle}" geschrieben.`,
                relatedEntityType: "task",
                relatedEntityId: event.taskId,
            });
        }
    });
}
