import { NotificationService } from "../../src/services/notification.service";
import { NotificationRepository } from "../../src/database/repository/notification.repository";
import { UserNotificationPreferenceRepository } from "../../src/database/repository/userNotificationPreference.repository";
import { EmailService } from "../../src/services/email.service";
import { UserRepository } from "../../src/database/repository/user.repository";

describe("NotificationService", () => {
    let notificationService: NotificationService;
    let mockNotificationRepository: jest.Mocked<NotificationRepository>;
    let mockUserNotificationPreferenceRepository: jest.Mocked<UserNotificationPreferenceRepository>;
    let mockEmailService: jest.Mocked<EmailService>;
    let mockUserRepository: jest.Mocked<UserRepository>;

    beforeEach(() => {
        mockNotificationRepository = {
            create: jest.fn(),
            getByUserId: jest.fn(),
            deleteOlderThan: jest.fn(),
            getUnreadCount: jest.fn(),
            markAsRead: jest.fn(),
            markAllAsRead: jest.fn(),
            markAllForEntityAsRead: jest.fn(),
            deleteByIdForUser: jest.fn(),
            deleteAllForUser: jest.fn(),
        } as any;

        mockUserNotificationPreferenceRepository = {
            getOrCreate: jest.fn(),
        } as any;

        mockEmailService = {
            sendNotificationEmail: jest.fn(),
        } as any;

        mockUserRepository = {
            getUserById: jest.fn(),
        } as any;

        notificationService = new NotificationService(
            mockNotificationRepository,
            mockUserNotificationPreferenceRepository,
            mockEmailService,
            mockUserRepository
        );
    });

    describe("createNotification", () => {
        it("should create notification when preferences allow", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: true,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_comment",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should not create notification if all notifications disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockNotificationRepository.create).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it("should send email if preferences allow and user email exists", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: true,
                emailNotificationsEnabled: true,
            } as any;

            const mockUser = {
                firstName: "John",
                lastName: "Doe",
                email: "john@example.com",
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockUserRepository.getUserById.mockResolvedValue(mockUser);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
            } as any);

            await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockEmailService.sendNotificationEmail).toHaveBeenCalledWith(
                "john@example.com",
                expect.stringContaining("New Comment"),
                "Someone commented",
                "John",
                "Doe"
            );
        });
    });

    describe("getNotifications", () => {
        it("should retrieve user notifications", async () => {
            const mockNotifications = [
                { id: 1, userId: 1, type: "task_comment" },
                { id: 2, userId: 1, type: "task_assign" },
            ] as any;

            mockNotificationRepository.deleteOlderThan.mockResolvedValue(undefined);
            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);

            const result = await notificationService.getNotifications(1);

            expect(mockNotificationRepository.deleteOlderThan).toHaveBeenCalledWith(14);
            expect(mockNotificationRepository.getByUserId).toHaveBeenCalledWith(1, undefined);
            expect(result).toEqual(mockNotifications);
        });

        it("should retrieve notifications with days filter", async () => {
            const mockNotifications = [{ id: 1, userId: 1, type: "task_comment" }] as any;

            mockNotificationRepository.deleteOlderThan.mockResolvedValue(undefined);
            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);

            const result = await notificationService.getNotifications(1, 7);

            expect(mockNotificationRepository.getByUserId).toHaveBeenCalledWith(1, 7);
            expect(result).toEqual(mockNotifications);
        });
    });

    describe("getUnreadCount", () => {
        it("should return unread notification count", async () => {
            mockNotificationRepository.getUnreadCount.mockResolvedValue(3);

            const result = await notificationService.getUnreadCount(1);

            expect(mockNotificationRepository.getUnreadCount).toHaveBeenCalledWith(1);
            expect(result).toBe(3);
        });
    });

    describe("markAsRead", () => {
        it("should mark notification as read", async () => {
            const mockNotification = { id: 1, isRead: true } as any;
            mockNotificationRepository.markAsRead.mockResolvedValue(mockNotification);

            const result = await notificationService.markAsRead(1);

            expect(mockNotificationRepository.markAsRead).toHaveBeenCalledWith(1);
            expect(result).toEqual(mockNotification);
        });
    });

    describe("markAllAsRead", () => {
        it("should mark all user notifications as read", async () => {
            mockNotificationRepository.markAllAsRead.mockResolvedValue(undefined);

            await notificationService.markAllAsRead(1);

            expect(mockNotificationRepository.markAllAsRead).toHaveBeenCalledWith(1);
        });
    });

    describe("createNotification - Email Preference Cases", () => {
        it("should not send email when email notifications disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_comment",
            } as any);

            await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockEmailService.sendNotificationEmail).not.toHaveBeenCalled();
        });

        it("should not send email when user has no email address", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: true,
                emailNotificationsEnabled: true,
            } as any;

            const mockUser = {
                firstName: "John",
                lastName: "Doe",
                email: null,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockUserRepository.getUserById.mockResolvedValue(mockUser);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
            } as any);

            await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockEmailService.sendNotificationEmail).not.toHaveBeenCalled();
        });

        it("should not send email when user not found", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: true,
                emailNotificationsEnabled: true,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockUserRepository.getUserById.mockResolvedValue(null as any);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
            } as any);

            await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockEmailService.sendNotificationEmail).not.toHaveBeenCalled();
        });
    });

    describe("createNotification - Notification Type Preference Mapping", () => {
        it("should map project_add type to notifyOnProjectAdd preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnProjectAdd: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "project_add",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "project_add",
                title: "Project Added",
                content: "You were added to a project",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should map project_remove type to notifyOnProjectAdd preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnProjectAdd: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "project_remove",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "project_remove",
                title: "Project Removed",
                content: "You were removed from a project",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should map task_assign type to notifyOnTaskAssign preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskAssign: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_assign",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_assign",
                title: "Task Assigned",
                content: "A task was assigned to you",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should map task_unassign type to notifyOnTaskAssign preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskAssign: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_unassign",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_unassign",
                title: "Task Unassigned",
                content: "A task was unassigned from you",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should map task_due_7days type to notifyOnTaskDue preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskDue: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_due_7days",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_due_7days",
                title: "Task Due Soon",
                content: "Your task is due in 7 days",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should map task_due_2days type to notifyOnTaskDue preference", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskDue: true,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);
            mockNotificationRepository.create.mockResolvedValue({
                id: 1,
                userId: 1,
                type: "task_due_2days",
            } as any);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_due_2days",
                title: "Task Due Very Soon",
                content: "Your task is due in 2 days",
            });

            expect(mockNotificationRepository.create).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should not create notification when specific type preference disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskComment: false,
                emailNotificationsEnabled: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_comment",
                title: "New Comment",
                content: "Someone commented",
            });

            expect(mockNotificationRepository.create).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it("should not create project_add notification when preference disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnProjectAdd: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "project_add",
                title: "Project Added",
                content: "Content",
            });

            expect(mockNotificationRepository.create).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it("should not create task_assign notification when preference disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskAssign: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_assign",
                title: "Task Assigned",
                content: "Content",
            });

            expect(mockNotificationRepository.create).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it("should not create task_due notification when preference disabled", async () => {
            const mockPrefs = {
                allNotificationsEnabled: true,
                notifyOnTaskDue: false,
            } as any;

            mockUserNotificationPreferenceRepository.getOrCreate.mockResolvedValue(mockPrefs);

            const result = await notificationService.createNotification({
                userId: 1,
                type: "task_due_7days",
                title: "Task Due",
                content: "Content",
            });

            expect(mockNotificationRepository.create).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });
    });

    describe("markEntityNotificationsAsRead", () => {
        it("should mark all notifications for entity as read when related entity exists", async () => {
            const mockNotifications = [
                {
                    id: 1,
                    userId: 1,
                    relatedEntityType: "task",
                    relatedEntityId: 10,
                    isRead: false,
                },
                {
                    id: 2,
                    userId: 1,
                    relatedEntityType: "task",
                    relatedEntityId: 10,
                    isRead: false,
                },
                {
                    id: 3,
                    userId: 1,
                    relatedEntityType: "task",
                    relatedEntityId: 20,
                    isRead: false,
                },
            ] as any;

            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);
            mockNotificationRepository.markAllForEntityAsRead.mockResolvedValue(undefined);
            mockNotificationRepository.getByUserId.mockResolvedValueOnce(mockNotifications);
            mockNotificationRepository.getByUserId.mockResolvedValueOnce(mockNotifications);

            const result = await notificationService.markEntityNotificationsAsRead({
                notificationId: 1,
                userId: 1,
            });

            expect(mockNotificationRepository.markAllForEntityAsRead).toHaveBeenCalledWith({
                userId: 1,
                relatedEntityType: "task",
                relatedEntityId: 10,
            });
            // Should return only notifications for the same entity
            expect(result.length).toBe(2);
            expect(result[0].relatedEntityId).toBe(10);
            expect(result[1].relatedEntityId).toBe(10);
        });

        it("should throw error when notification not found", async () => {
            mockNotificationRepository.getByUserId.mockResolvedValue([]);

            await expect(
                notificationService.markEntityNotificationsAsRead({
                    notificationId: 999,
                    userId: 1,
                })
            ).rejects.toThrow("Notification not found");
        });

        it("should mark only single notification when no related entity", async () => {
            const mockNotifications = [
                {
                    id: 1,
                    userId: 1,
                    relatedEntityType: null,
                    relatedEntityId: null,
                    isRead: false,
                },
            ] as any;

            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);
            mockNotificationRepository.markAsRead.mockResolvedValue({
                ...mockNotifications[0],
                isRead: true,
            });

            const result = await notificationService.markEntityNotificationsAsRead({
                notificationId: 1,
                userId: 1,
            });

            expect(mockNotificationRepository.markAsRead).toHaveBeenCalledWith(1);
            expect(result.length).toBe(1);
            expect(result[0].isRead).toBe(true);
        });

        it("should mark only single notification when related entity id is null", async () => {
            const mockNotifications = [
                {
                    id: 1,
                    userId: 1,
                    relatedEntityType: "task",
                    relatedEntityId: null,
                    isRead: false,
                },
            ] as any;

            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);
            mockNotificationRepository.markAsRead.mockResolvedValue({
                ...mockNotifications[0],
                isRead: true,
            });

            const result = await notificationService.markEntityNotificationsAsRead({
                notificationId: 1,
                userId: 1,
            });

            expect(mockNotificationRepository.markAsRead).toHaveBeenCalledWith(1);
            expect(result.length).toBe(1);
        });

        it("should filter results correctly for different entity types", async () => {
            const mockNotifications = [
                {
                    id: 1,
                    userId: 1,
                    relatedEntityType: "project",
                    relatedEntityId: 5,
                    isRead: false,
                },
                {
                    id: 2,
                    userId: 1,
                    relatedEntityType: "project",
                    relatedEntityId: 5,
                    isRead: false,
                },
                {
                    id: 3,
                    userId: 1,
                    relatedEntityType: "task",
                    relatedEntityId: 5,
                    isRead: false,
                },
            ] as any;

            mockNotificationRepository.getByUserId.mockResolvedValue(mockNotifications);
            mockNotificationRepository.markAllForEntityAsRead.mockResolvedValue(undefined);
            mockNotificationRepository.getByUserId.mockResolvedValueOnce(mockNotifications);
            mockNotificationRepository.getByUserId.mockResolvedValueOnce(mockNotifications);

            const result = await notificationService.markEntityNotificationsAsRead({
                notificationId: 1,
                userId: 1,
            });

            // Should return only project notifications with id 5
            expect(result.length).toBe(2);
            expect(result.every((n) => n.relatedEntityType === "project")).toBe(true);
        });
    });

    describe("deleteNotification", () => {
        it("should delete notification for user", async () => {
            mockNotificationRepository.deleteByIdForUser.mockResolvedValue(undefined);

            await notificationService.deleteNotification(1, 1);

            expect(mockNotificationRepository.deleteByIdForUser).toHaveBeenCalledWith(1, 1);
        });
    });

    describe("deleteAllNotifications", () => {
        it("should delete all notifications for user", async () => {
            mockNotificationRepository.deleteAllForUser.mockResolvedValue(undefined);

            await notificationService.deleteAllNotifications(1);

            expect(mockNotificationRepository.deleteAllForUser).toHaveBeenCalledWith(1);
        });
    });});