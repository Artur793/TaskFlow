import { setupNotificationListeners } from "../../src/listeners/notificationListeners";
import { NotificationService } from "../../src/services/notification.service";
import { eventEmitter } from "../../src/utils/eventEmitter";

describe("Notification Listeners", () => {
    let mockNotificationService: jest.Mocked<NotificationService>;

    beforeEach(() => {
        // Clear all listeners before each test
        eventEmitter.removeAllListeners();

        // Create mock NotificationService
        mockNotificationService = {
            createNotification: jest.fn().mockResolvedValue({
                id: 1,
                userId: 1,
                type: "project_add",
                title: "Test",
                content: "Test content",
                relatedEntityType: "project",
                relatedEntityId: 1,
                isRead: false,
                createdAt: new Date(),
            }),
        } as any;

        // Setup listeners with mocked service
        setupNotificationListeners(mockNotificationService);
    });

    describe("user-added-to-project", () => {
        it("should create notification when user is added to project", async () => {
            const event = {
                userId: 5,
                projectId: 10,
                projectTitle: "Test Project",
                addedByName: "John Doe",
            };

            eventEmitter.emit("user-added-to-project", event);

            // Give async handler time to complete
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 5,
                type: "project_add",
                title: "Du wurdest zu einem Projekt hinzugefügt",
                content: 'John Doe hat dich zum Projekt "Test Project" hinzugefügt.',
                relatedEntityType: "project",
                relatedEntityId: 10,
            });
        });

        it("should handle different project names correctly", async () => {
            const event = {
                userId: 3,
                projectId: 20,
                projectTitle: "My Awesome Project",
                addedByName: "Jane Smith",
            };

            eventEmitter.emit("user-added-to-project", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 3,
                type: "project_add",
                title: "Du wurdest zu einem Projekt hinzugefügt",
                content: 'Jane Smith hat dich zum Projekt "My Awesome Project" hinzugefügt.',
                relatedEntityType: "project",
                relatedEntityId: 20,
            });
        });
    });

    describe("user-removed-from-project", () => {
        it("should create notification when user is removed from project", async () => {
            const event = {
                userId: 7,
                projectId: 15,
                projectTitle: "Old Project",
                removedByName: "Admin User",
            };

            eventEmitter.emit("user-removed-from-project", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 7,
                type: "project_remove",
                title: "Du wurdest aus einem Projekt entfernt",
                content: 'Admin User hat dich aus dem Projekt "Old Project" entfernt.',
                relatedEntityType: "project",
                relatedEntityId: 15,
            });
        });

        it("should handle different project names correctly", async () => {
            const event = {
                userId: 2,
                projectId: 25,
                projectTitle: "Completed Project",
                removedByName: "Project Manager",
            };

            eventEmitter.emit("user-removed-from-project", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 2,
                type: "project_remove",
                title: "Du wurdest aus einem Projekt entfernt",
                content: 'Project Manager hat dich aus dem Projekt "Completed Project" entfernt.',
                relatedEntityType: "project",
                relatedEntityId: 25,
            });
        });
    });

    describe("user-assigned-to-task", () => {
        it("should create notification when user is assigned to task", async () => {
            const event = {
                userId: 4,
                taskId: 100,
                taskTitle: "Important Task",
                projectId: 5,
                assignedByName: "Team Lead",
            };

            eventEmitter.emit("user-assigned-to-task", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 4,
                type: "task_assign",
                title: "Dir wurde eine Aufgabe zugewiesen",
                content: 'Team Lead hat dir die Aufgabe "Important Task" zugewiesen.',
                relatedEntityType: "task",
                relatedEntityId: 100,
            });
        });

        it("should handle different task titles correctly", async () => {
            const event = {
                userId: 8,
                taskId: 200,
                taskTitle: "Fix Bug #123",
                projectId: 5,
                assignedByName: "Developer",
            };

            eventEmitter.emit("user-assigned-to-task", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 8,
                type: "task_assign",
                title: "Dir wurde eine Aufgabe zugewiesen",
                content: 'Developer hat dir die Aufgabe "Fix Bug #123" zugewiesen.',
                relatedEntityType: "task",
                relatedEntityId: 200,
            });
        });
    });

    describe("user-unassigned-from-task", () => {
        it("should create notification when user is unassigned from task", async () => {
            const event = {
                userId: 6,
                taskId: 150,
                taskTitle: "Completed Task",
                projectId: 5,
                unassignedByName: "Manager",
            };

            eventEmitter.emit("user-unassigned-from-task", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 6,
                type: "task_unassign",
                title: "Du wurdest von einer Aufgabe entfernt",
                content: 'Manager hat dich von der Aufgabe "Completed Task" entfernt.',
                relatedEntityType: "task",
                relatedEntityId: 150,
            });
        });

        it("should handle different task names correctly", async () => {
            const event = {
                userId: 9,
                taskId: 300,
                taskTitle: "Research Implementation",
                projectId: 5,
                unassignedByName: "Supervisor",
            };

            eventEmitter.emit("user-unassigned-from-task", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 9,
                type: "task_unassign",
                title: "Du wurdest von einer Aufgabe entfernt",
                content: 'Supervisor hat dich von der Aufgabe "Research Implementation" entfernt.',
                relatedEntityType: "task",
                relatedEntityId: 300,
            });
        });
    });

    describe("task-comment-created", () => {
        it("should create notifications for all assignees except author", async () => {
            const event = {
                taskId: 250,
                taskTitle: "Comment Test Task",
                authorId: 10,
                authorName: "John Commenter",
                assigneeIds: [10, 11, 12, 13],
            };

            eventEmitter.emit("task-comment-created", event);

            await new Promise((resolve) => setTimeout(resolve, 100));

            // Should be called 3 times (for assignees 11, 12, 13) since author (10) is excluded
            expect(mockNotificationService.createNotification).toHaveBeenCalledTimes(3);

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 11,
                type: "task_comment",
                title: "Neuer Kommentar zu deiner Aufgabe",
                content: 'John Commenter hat einen Kommentar zu "Comment Test Task" geschrieben.',
                relatedEntityType: "task",
                relatedEntityId: 250,
            });

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 12,
                type: "task_comment",
                title: "Neuer Kommentar zu deiner Aufgabe",
                content: 'John Commenter hat einen Kommentar zu "Comment Test Task" geschrieben.',
                relatedEntityType: "task",
                relatedEntityId: 250,
            });

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 13,
                type: "task_comment",
                title: "Neuer Kommentar zu deiner Aufgabe",
                content: 'John Commenter hat einen Kommentar zu "Comment Test Task" geschrieben.',
                relatedEntityType: "task",
                relatedEntityId: 250,
            });
        });

        it("should not create notification for author", async () => {
            const event = {
                taskId: 260,
                taskTitle: "Self Comment Task",
                authorId: 20,
                authorName: "Self Commenter",
                assigneeIds: [20],
            };

            eventEmitter.emit("task-comment-created", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            // Should not be called at all since author is the only assignee
            expect(mockNotificationService.createNotification).not.toHaveBeenCalled();
        });

        it("should handle multiple assignees with author excluded", async () => {
            const event = {
                taskId: 270,
                taskTitle: "Multi Assignee Task",
                authorId: 30,
                authorName: "Commenter",
                assigneeIds: [30, 31, 32],
            };

            eventEmitter.emit("task-comment-created", event);

            await new Promise((resolve) => setTimeout(resolve, 100));

            // Should be called exactly 2 times (31, 32)
            expect(mockNotificationService.createNotification).toHaveBeenCalledTimes(2);
        });

        it("should handle single assignee who is not author", async () => {
            const event = {
                taskId: 280,
                taskTitle: "Single Assignee Task",
                authorId: 40,
                authorName: "Author User",
                assigneeIds: [41],
            };

            eventEmitter.emit("task-comment-created", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(mockNotificationService.createNotification).toHaveBeenCalledWith({
                userId: 41,
                type: "task_comment",
                title: "Neuer Kommentar zu deiner Aufgabe",
                content: 'Author User hat einen Kommentar zu "Single Assignee Task" geschrieben.',
                relatedEntityType: "task",
                relatedEntityId: 280,
            });
        });

        it("should handle empty assignee list", async () => {
            const event = {
                taskId: 290,
                taskTitle: "No Assignees Task",
                authorId: 50,
                authorName: "Commenter",
                assigneeIds: [],
            };

            eventEmitter.emit("task-comment-created", event);

            await new Promise((resolve) => setTimeout(resolve, 50));

            // Should not create any notifications
            expect(mockNotificationService.createNotification).not.toHaveBeenCalled();
        });
    });


});
