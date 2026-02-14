import nodemailer from "nodemailer";

export class EmailService {
    private transporter;

    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }

    async sendNotificationEmail(to: string, subject: string, content: string, firstName?: string, lastName?: string) {
        if (!to) return;

        const htmlTemplate = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
                
                <div style="padding: 20px 0; border-bottom: 1px solid #eaeaea; margin-bottom: 20px;">
                    <span style="font-weight: bold; font-size: 20px; color: #2F4858;">TaskFlow</span>
                </div>

                <div style="padding: 0 5px;">
                    <p style="font-size: 16px; margin-bottom: 20px;">Hallo ${firstName} ${lastName},</p>
                    
                    <p style="font-size: 16px; line-height: 1.6; whitespace: pre-wrap;">${content}</p>
                </div>

                <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eaeaea; color: #888; font-size: 12px; text-align: center;">
                    <p style="margin: 5px 0;">
                        Dies ist eine automatische Benachrichtigung von TaskFlow.<br>
                        Bitte antworten Sie nicht direkt auf diese E-Mail.
                    </p>
                    <p style="margin: 5px 0;">&copy; ${new Date().getFullYear()} TaskFlow Student Project</p>
                </div>
            </div>
        `;

        try {
            await this.transporter.sendMail({
                from: `"TaskFlow" <${process.env.EMAIL_USER}>`,
                to: to,
                subject: subject,
                text: content,
                html: htmlTemplate,
            });
            console.log(`Email sent to ${to}`);
        } catch (error) {
            console.error("Email send failed:", error);
        }
    }
}