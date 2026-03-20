import { Resend } from 'resend';

const resend   = new Resend(process.env.RESEND_API_KEY!);
const FROM     = process.env.EMAIL_FROM    ?? 'noreply@jewishdenver.app';
const APP_URL  = process.env.APP_URL       ?? 'http://localhost:3000';

export async function sendVerificationEmail(to: string, firstName: string, token: string) {
  const url = `${APP_URL}/verify-email?token=${token}`;
  await resend.emails.send({
    from: FROM, to,
    subject: 'Verify your Jewish Denver account',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px">
        <h2 style="color:#1e3a5f">Welcome to Jewish Denver, ${firstName}!</h2>
        <p>Please verify your email address to activate your account.</p>
        <a href="${url}" style="display:inline-block;padding:12px 28px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0">
          Verify Email Address
        </a>
        <p style="color:#6b7280;font-size:13px;margin-top:24px">This link expires in 24 hours.</p>
        <p style="color:#9ca3af;font-size:12px;word-break:break-all">Or copy: ${url}</p>
      </div>`,
  });
}

export async function sendPasswordResetEmail(to: string, firstName: string, token: string) {
  const url = `${APP_URL}/reset-password?token=${token}`;
  await resend.emails.send({
    from: FROM, to,
    subject: 'Reset your Jewish Denver password',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px">
        <h2 style="color:#1e3a5f">Password Reset Request</h2>
        <p>Hi ${firstName}, we received a request to reset your password.</p>
        <a href="${url}" style="display:inline-block;padding:12px 28px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0">
          Reset Password
        </a>
        <p style="color:#6b7280;font-size:13px;margin-top:24px">This link expires in 1 hour. If you didn't request this, ignore it.</p>
        <p style="color:#9ca3af;font-size:12px;word-break:break-all">Or copy: ${url}</p>
      </div>`,
  });
}
