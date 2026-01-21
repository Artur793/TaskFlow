import { UserNotificationPreferenceRepository } from "../../src/database/repository/userNotificationPreference.repository";
import { userNotificationPreferences } from "../../src/database/schema/userNotificationPreferences.schema";
import { eq } from "drizzle-orm";

describe("UserNotificationPreferenceRepository (unit)", () => {
    let repository: UserNotificationPreferenceRepository;
    let db: any;

    beforeEach(() => {
        db = {
            insert: jest.fn(),
            update: jest.fn(),
            select: jest.fn(),
        };

        repository = new UserNotificationPreferenceRepository(db);
    });

    describe("getOrCreate", () => {
        it("should return existing preferences if they exist", async () => {
            const existingPrefs = {
                id: 1,
                userId: 1,
                allNotificationsEnabled: true,
                notifyOnProjectAdd: true,
                notifyOnTaskAssign: true,
                notifyOnTaskComment: true,
                notifyOnTaskDue: true,
            };

            const whereMock = jest.fn().mockResolvedValue([existingPrefs]);
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const result = await repository.getOrCreate(1);

            expect(db.select).toHaveBeenCalled();
            expect(fromMock).toHaveBeenCalledWith(userNotificationPreferences);
            expect(whereMock).toHaveBeenCalledWith(eq(userNotificationPreferences.userId, 1));
            expect(result).toEqual(existingPrefs);
            expect(db.insert).not.toHaveBeenCalled();
        });

        it("should create new preferences if they do not exist", async () => {
            const newPrefs = {
                id: 1,
                userId: 1,
                allNotificationsEnabled: true,
            };

            const whereMock = jest.fn().mockResolvedValue([]);
            const fromMock = jest.fn().mockReturnValue({ where: whereMock });

            db.select.mockReturnValue({ from: fromMock });

            const returningMock = jest.fn().mockResolvedValue([newPrefs]);
            const valuesMock = jest.fn().mockReturnValue({ returning: returningMock });

            db.insert.mockReturnValue({ values: valuesMock });

            const result = await repository.getOrCreate(1);

            expect(db.insert).toHaveBeenCalledWith(userNotificationPreferences);
            expect(valuesMock).toHaveBeenCalledWith({ userId: 1 });
            expect(result).toEqual(newPrefs);
        });
    });

    describe("update", () => {
        it("should update preferences", async () => {
            const updateData = { allNotificationsEnabled: false };
            const updated = [{ id: 1, userId: 1, ...updateData }];

            const returningMock = jest.fn().mockResolvedValue(updated);
            const whereMock = jest.fn().mockReturnValue({ returning: returningMock });
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            const result = await repository.update(1, updateData);

            expect(db.update).toHaveBeenCalledWith(userNotificationPreferences);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    ...updateData,
                    updatedAt: expect.any(Date),
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(eq(userNotificationPreferences.userId, 1));
            expect(result).toEqual(updated[0]);
        });
    });

    describe("toggleNotificationType", () => {
        it("should toggle projectAdd notification", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleNotificationType({
                userId: 1,
                type: "projectAdd",
                enabled: false,
            });

            expect(db.update).toHaveBeenCalledWith(userNotificationPreferences);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    notifyOnProjectAdd: false,
                    updatedAt: expect.any(Date),
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(eq(userNotificationPreferences.userId, 1));
        });

        it("should toggle taskAssign notification", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleNotificationType({
                userId: 1,
                type: "taskAssign",
                enabled: true,
            });

            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    notifyOnTaskAssign: true,
                }),
            );
        });

        it("should toggle taskComment notification", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleNotificationType({
                userId: 1,
                type: "taskComment",
                enabled: false,
            });

            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    notifyOnTaskComment: false,
                }),
            );
        });

        it("should toggle taskDue notification", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleNotificationType({
                userId: 1,
                type: "taskDue",
                enabled: true,
            });

            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    notifyOnTaskDue: true,
                }),
            );
        });
    });

    describe("toggleAllNotifications", () => {
        it("should enable all notifications", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleAllNotifications(1, true);

            expect(db.update).toHaveBeenCalledWith(userNotificationPreferences);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    allNotificationsEnabled: true,
                    notifyOnProjectAdd: true,
                    notifyOnTaskAssign: true,
                    notifyOnTaskComment: true,
                    notifyOnTaskDue: true,
                    updatedAt: expect.any(Date),
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(eq(userNotificationPreferences.userId, 1));
        });

        it("should disable all notifications", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleAllNotifications(1, false);

            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    allNotificationsEnabled: false,
                    notifyOnProjectAdd: false,
                    notifyOnTaskAssign: false,
                    notifyOnTaskComment: false,
                    notifyOnTaskDue: false,
                }),
            );
        });
    });

    describe("toggleEmailNotifications", () => {
        it("should enable email notifications", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleEmailNotifications(1, true);

            expect(db.update).toHaveBeenCalledWith(userNotificationPreferences);
            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    emailNotificationsEnabled: true,
                    updatedAt: expect.any(Date),
                }),
            );
            expect(whereMock).toHaveBeenCalledWith(eq(userNotificationPreferences.userId, 1));
        });

        it("should disable email notifications", async () => {
            const whereMock = jest.fn();
            const setMock = jest.fn().mockReturnValue({ where: whereMock });

            db.update.mockReturnValue({ set: setMock });

            await repository.toggleEmailNotifications(1, false);

            expect(setMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    emailNotificationsEnabled: false,
                }),
            );
        });
    });
});
