/**
 * Provider-agnostic email sending.
 * EMAIL_PROVIDER: console (default) | smtp | resend
 * Email is best-effort in the MVP: failures are logged, never thrown,
 * so a mail outage cannot break an NDA or LOI flow.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

async function sendConsole(msg: EmailMessage): Promise<void> {
  console.log(
    [
      "",
      "=== EMAIL (console provider) ===",
      `To:      ${msg.to}`,
      `Subject: ${msg.subject}`,
      "--------------------------------",
      msg.text,
      "================================",
      "",
    ].join("\n"),
  );
}

async function sendSmtp(msg: EmailMessage): Promise<void> {
  const url = process.env.SMTP_URL;
  if (!url) throw new Error("SMTP_URL is not set");
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport(url);
  await transport.sendMail({
    from: process.env.EMAIL_FROM,
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  });
}

async function sendResend(msg: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [msg.to],
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
    }),
  });
  if (!res.ok) {
    throw new Error(`Resend API error ${res.status}: ${await res.text()}`);
  }
}

export async function sendEmail(msg: EmailMessage): Promise<void> {
  const provider = process.env.EMAIL_PROVIDER ?? "console";
  try {
    if (provider === "smtp") await sendSmtp(msg);
    else if (provider === "resend") await sendResend(msg);
    else await sendConsole(msg);
  } catch (err) {
    console.error(`[email] failed to send "${msg.subject}" to ${msg.to}:`, err);
  }
}
