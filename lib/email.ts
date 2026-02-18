import nodemailer from "nodemailer";

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
    // DEV MODE: Console Preview
    if (process.env.NODE_ENV === "development") {
        console.log(`
========== [EMAIL PREVIEW] ==========
TO: ${to}
SUBJECT: ${subject}
-------------------------------------
${html.replace(/<[^>]*>?/gm, '').substring(0, 200)}...
[Full HTML Content Hidden in Log]
=====================================
`);
    }

    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    if (!emailUser || !emailPass) {
        console.error("Missing EMAIL_USER or EMAIL_PASS in environment variables.");
        return { success: false, error: "Email configuration missing" };
    }

    try {
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: emailUser,
                pass: emailPass,
            },
        });

        const mailOptions = {
            from: `"Budget Alert" <${emailUser}>`,
            to,
            subject,
            html,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`[EMAIL SENT] MessageId: ${info.messageId} | To: ${to}`);

        return { success: true, data: info };
    } catch (error) {
        console.error("Failed to send email:", error);
        return { success: false, error };
    }
}
