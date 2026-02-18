
import { sendEmail } from "@/lib/email";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        const recipient = "anbuk6722@gmail.com";
        const subject = "Test Budget Alert Email";
        const html = `
            <h1>This is a test email</h1>
            <p>If you see this, your email configuration (Nodemailer + Gmail) is working correctly!</p>
            <p>Sent at: ${new Date().toLocaleString()}</p>
        `;

        const result = await sendEmail({ to: recipient, subject, html });

        if (result.success) {
            return NextResponse.json({ success: true, message: "Email sent successfully!" });
        } else {
            return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
