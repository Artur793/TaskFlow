import { NotificationRepository } from "../../src/database/repository/notification.repository";
import { notifications } from "../../src/database/schema/notifications.schema";
import { and, desc, eq, gt } from "drizzle-orm";

describe("NotificationRepository (unit)", () => {
    let repository: NotificationRepository;
    let db: any;

    beforeEach(() => {
        db = {
            insert: jest.fn(),
            update: jest.fn(),
            select: jest.fn(),
        };

        repository = new NotificationRepository(db);
    });

    describe("create", () => {
        it("should insert and return a notification", async () => {
            const input = {
                userId: 1,
                type: "task_assign",
                title: "New Task",
                content: "You have been assigned a task",
            };

            const returned = [{ id: 1, ...input, isRead: false }];

            db.insert.mockReturnValue({
                values: jest.fn().mockReturnThis(),
                returning: jest.fn().mockResolvedValue(returned),
            });

            const result = await repository.create(input as any);

            expect(db.insert).toHaveBeenCalledWith(notifications);
            expect(result).toEqual(returned[0]);
        });
    });

    describe("getByUserId", () => {
        it("should return all notifications for a user when no days specified", async () => {
            const mockNotifications = [
                { id: 1, userId: 1, title: "Notification 1" },
                { id: 2, userId: 1, title: "Notification 2" },
            ];

            const orderByMock = jest.fn().mockResolvedValue(mockNotifications);
            const whereMock = jest.fn().mockReturnValue({ orderBy: orderByMock });
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.getByUserId(1);

            expect(db.select).toHaveBeenCalled();
            expect(fromMock).toHaveBeenCalledWith(notifications);
            expect(whereMock).toHaveBeenCalledWith(eq(notifications.userId, 1));
            expect(orderByMock).toHaveBeenCalledWith(desc(notifications.createdAt));
            expect(result).toEqual(mockNotifications);
        });

        it("should return notifications within specified days", async () => {
            const mockNotifications = [{ id: 1, userId: 1, title: "Recent" }];

            const orderByMock = jest.fn().mockResolvedValue(mockNotifications);
            const whereMock = jest.fn().mockReturnValue({ orderBy: orderByMock });
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.getByUserId(1, 7);

            expect(db.select).toHaveBeenCalled();
            expect(fromMock).toHaveBeenCalledWith(notifications);
            expect(whereMock).toHaveBeenCalledWith(
                and(eq(notifications.userId, 1), expect.anything()),
            );
            expect(result).toEqual(mockNotifications);
        });
    });

    describe("markAsRead", () => {
        it("should update notification as read", async () => {
            const updated = [{ id: 1, isRead: true }];

            const returningMock = jest.fn().mockResolvedValue(updated);
            const whereMock = jest.fn().mockReturnValue({ returning: returningMock });
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            const result = await repository.markAsRead(1);

            expect(db.update).toHaveBeenCalledWith(notifications);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    isRead: true,
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(eq(notifications.id, 1));
            expect(result).toEqual(updated[0]);
        });
    });

    describe("markAllAsRead", () => {
        it("should mark all unread notifications as read for a user", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.markAllAsRead(1);

            expect(db.update).toHaveBeenCalledWith(notifications);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    isRead: true,
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(
                and(eq(notifications.userId, 1), eq(notifications.isRead, false)),
            );
        });
    });

    describe("getUnreadCount", () => {
        it("should return count of unread notifications", async () => {
            const whereMock = jest.fn().mockResolvedValue([{ count: 5 }]);
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.getUnreadCount(1);

            expect(db.select).toHaveBeenCalledWith(
                expect.objectContaining({ count: expect.anything() }),
            );
            expect(fromMock).toHaveBeenCalledWith(notifications);
            expect(whereMock).toHaveBeenCalledWith(
                and(eq(notifications.userId, 1), eq(notifications.isRead, false)),
            );
            expect(result).toBe(5);
        });

        it("should return 0 when no count is returned", async () => {
            const whereMock = jest.fn().mockResolvedValue([]);
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.getUnreadCount(1);

            expect(result).toBe(0);
        });
    });

    describe("existsForEntityAndType", () => {
        it("should return true when notification exists", async () => {
            const limitMock = jest.fn().mockResolvedValue([{ id: 1 }]);
            const whereMock = jest.fn().mockReturnValue({ limit: limitMock });
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.existsForEntityAndType({
                userId: 1,
                type: "task_assign",
                relatedEntityId: 10,
            });

            expect(db.select).toHaveBeenCalledWith({ id: notifications.id });
            expect(fromMock).toHaveBeenCalledWith(notifications);
            expect(whereMock).toHaveBeenCalledWith(
                and(
                    eq(notifications.userId, 1),
                    eq(notifications.type, "task_assign"),
                    eq(notifications.relatedEntityId, 10),
                ),
            );
            expect(limitMock).toHaveBeenCalledWith(1);
            expect(result).toBe(true);
        });

        it("should return false when notification does not exist", async () => {
            const limitMock = jest.fn().mockResolvedValue([]);
            const whereMock = jest.fn().mockReturnValue({ limit: limitMock });
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.existsForEntityAndType({
                userId: 1,
                type: "task_assign",
                relatedEntityId: 10,
            });

            expect(result).toBe(false);
        });
    });
});
