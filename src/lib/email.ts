export interface EmailResult {
  sent: boolean;
  reason?: "not_configured" | "failed";
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

/** Sends through Resend when configured; otherwise reports not_configured so the UI can show the link. */
export async function sendEmail(to: string, subject: string, html: string): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, reason: "not_configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    return res.ok ? { sent: true } : { sent: false, reason: "failed" };
  } catch {
    return { sent: false, reason: "failed" };
  }
}

export function inviteEmailHtml(params: { ownerName: string; restaurantName: string; link: string; expiresHours: number }): string {
  const name = escapeHtml(params.ownerName);
  const restaurant = escapeHtml(params.restaurantName);
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
<h2>Welcome to DinePlus, ${name}</h2>
<p>Your workspace for <strong>${restaurant}</strong> is ready. Set your password to get started.</p>
<p><a href="${params.link}" style="background:#f97316;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;display:inline-block">Activate workspace</a></p>
<p style="color:#64748b;font-size:13px">This link works once and expires in ${params.expiresHours} hours.</p></div>`;
}
