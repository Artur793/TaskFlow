import { EmailService } from "../../src/services/email.service";
import nodemailer from "nodemailer";

jest.mock("nodemailer");

describe("EmailService", () => {
    let emailService: EmailService;
    let mockSendMail: jest.Mock;
    let mockTransporter: any;

    beforeEach(() => {
        mockSendMail = jest.fn().mockResolvedValue({ messageId: "123" });
        mockTransporter = {
            sendMail: mockSendMail,
        };

        (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);

        emailService = new EmailService();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe("sendNotificationEmail", () => {
        it("should send email with provided parameters", async () => {
            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content",
                "John",
                "Doe"
            );

            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    to: "user@example.com",
                    subject: "Test Subject",
                    text: "Test content",
                })
            );
        });

        it("should include sender email from environment", async () => {
            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content"
            );

            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    from: expect.stringContaining("TaskFlow"),
                })
            );
        });

        it("should include HTML template in email", async () => {
            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content"
            );

            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    html: expect.stringContaining("TaskFlow"),
                })
            );
        });

        it("should include user name in HTML template when provided", async () => {
            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content",
                "John",
                "Doe"
            );

            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    html: expect.stringContaining("John"),
                })
            );
        });

        it("should handle email sending errors gracefully", async () => {
            mockSendMail.mockRejectedValue(new Error("SMTP failed"));

            const consoleSpy = jest.spyOn(console, "error").mockImplementation();

            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content"
            );

            expect(consoleSpy).toHaveBeenCalledWith(
                "Email send failed:",
                expect.any(Error)
            );

            consoleSpy.mockRestore();
        });

        it("should not send email if recipient is empty", async () => {
            await emailService.sendNotificationEmail(
                "",
                "Test Subject",
                "Test content"
            );

            expect(mockSendMail).not.toHaveBeenCalled();
        });

        it("should log successful email sending", async () => {
            const consoleSpy = jest.spyOn(console, "log").mockImplementation();
            mockSendMail.mockResolvedValue({ messageId: "123" });

            await emailService.sendNotificationEmail(
                "user@example.com",
                "Test Subject",
                "Test content"
            );

            expect(consoleSpy).toHaveBeenCalledWith(
                expect.stringContaining("user@example.com")
            );

            consoleSpy.mockRestore();
        });
    });
});
