import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

export interface EmailResult {
  sent: boolean;
  reason?: "not_configured" | "failed";
  error?: string;
  messageId?: string;
}

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c] ?? c)
  );
}

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST?.trim();
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const service = process.env.SMTP_SERVICE?.trim();

  // If a preset service is given (e.g. "gmail")
  if (service && user && pass) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
  }

  // Standard host/port SMTP
  if (host) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  return null;
}

export function getFromAddress(): string | undefined {
  return (
    process.env.SMTP_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim()
  );
}

/**
 * Sends an email using Nodemailer (SMTP/Gmail) if configured, or falls back to Resend API.
 * If neither is configured, reports { sent: false, reason: "not_configured" }
 * so the Super Admin UI can show the invitation/activation link directly on screen.
 */
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<EmailResult> {
  const from = getFromAddress();

  // 1. Try Nodemailer (SMTP / Gmail / Custom SMTP)
  const transporter = getTransporter();
  if (transporter && from) {
    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });
      return { sent: true, messageId: info.messageId };
    } catch (err) {
      console.error("[nodemailer] Failed to send email to", to, err);
      return {
        sent: false,
        reason: "failed",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // 2. Fallback to Resend API
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && from) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to: [to], subject, html }),
      });
      if (res.ok) {
        return { sent: true };
      }
      return { sent: false, reason: "failed" };
    } catch (err) {
      console.error("[resend] Failed to send email:", err);
      return {
        sent: false,
        reason: "failed",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return { sent: false, reason: "not_configured" };
}

/**
 * Sends an email specifically to the Super Admin (configured via SUPER_ADMIN_EMAIL).
 */
export async function sendAdminEmail(
  subject: string,
  html: string
): Promise<EmailResult> {
  const adminEmail = process.env.SUPER_ADMIN_EMAIL?.trim();
  if (!adminEmail) return { sent: false, reason: "not_configured" };
  return sendEmail(adminEmail, subject, html);
}

/**
 * Tests the configured SMTP transporter connection.
 */
export async function verifySmtpConnection(): Promise<{ ok: boolean; message: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { ok: false, message: "SMTP / Nodemailer is not configured (missing SMTP_HOST or SMTP_SERVICE with credentials)" };
  }
  try {
    await transporter.verify();
    return { ok: true, message: "SMTP server connection verified successfully" };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
}

export function inviteEmailHtml(params: {
  ownerName: string;
  restaurantName: string;
  link: string;
  expiresHours: number;
}): string {
  const name = escapeHtml(params.ownerName);
  const restaurant = escapeHtml(params.restaurantName);
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:540px;margin:24px auto;padding:32px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px">
<h2 style="color:#0f172a;margin-top:0;font-size:22px">Welcome to DinePlus, ${name}</h2>
<p style="color:#334155;font-size:15px;line-height:1.6">Your restaurant admin workspace for <strong>${restaurant}</strong> is ready. Set your password and activate your account to get started.</p>
<div style="margin:28px 0;text-align:center">
  <a href="${params.link}" style="background:#ea580c;color:#ffffff;font-size:15px;font-weight:600;padding:14px 28px;border-radius:999px;text-decoration:none;display:inline-block">Activate Workspace</a>
</div>
<p style="color:#64748b;font-size:13px;line-height:1.5">Or copy and paste this link into your browser:<br/><a href="${params.link}" style="color:#ea580c;word-break:break-all">${params.link}</a></p>
<hr style="border:none;border-top:1px solid #f1f5f9;margin:24px 0" />
<p style="color:#94a3b8;font-size:12px;margin-bottom:0">This invitation is single-use and expires in ${params.expiresHours} hours.</p>
</div>`;
}

export function adminAlertEmailHtml(params: {
  title: string;
  message: string;
  details?: Record<string, unknown>;
}): string {
  const title = escapeHtml(params.title);
  const message = escapeHtml(params.message);
  const detailsHtml = params.details
    ? `<table style="width:100%;margin-top:16px;border-collapse:collapse;font-size:13px">
        ${Object.entries(params.details)
          .map(
            ([k, v]) =>
              `<tr><td style="padding:6px 0;color:#64748b;font-weight:600">${escapeHtml(k)}:</td><td style="padding:6px 0;color:#0f172a">${escapeHtml(String(v))}</td></tr>`
          )
          .join("")}
       </table>`
    : "";

  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:540px;margin:24px auto;padding:32px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px">
<h2 style="color:#0f172a;margin-top:0;font-size:20px">${title}</h2>
<p style="color:#334155;font-size:15px;line-height:1.6">${message}</p>
${detailsHtml}
<hr style="border:none;border-top:1px solid #f1f5f9;margin:24px 0" />
<p style="color:#94a3b8;font-size:12px;margin-bottom:0">DinePlus Platform Notification</p>
</div>`;
}
