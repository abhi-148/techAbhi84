import nodemailer from "nodemailer";

const smtpRequiredEnv = [
  "MAIL_HOST",
  "MAIL_PORT",
  "MAIL_USER",
  "MAIL_PASS",
  "MAIL_FROM",
];

const BREVO_EMAIL_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_ACCOUNT_URL = "https://api.brevo.com/v3/account";

export function isEmailConfigured() {
  const brevoReady = !!process.env.BREVO_API_KEY && !!process.env.MAIL_FROM;
  const smtpReady = smtpRequiredEnv.every((key) => !!process.env[key]);
  return brevoReady || smtpReady;
}

function createSmtpTransporter() {
  const missing = smtpRequiredEnv.filter((key) => !process.env[key]);

  if (missing.length) {
    throw new Error(
      `Missing email environment variables: ${missing.join(", ")}`
    );
  }

  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT || 587),
    secure: process.env.MAIL_SECURE === "true",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
}

async function brevoRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      accept: "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${details}`);
  }

  if (response.status === 204) return {};
  return response.json();
}

export async function verifyEmailConnection() {
  if (process.env.BREVO_API_KEY) {
    await brevoRequest(BREVO_ACCOUNT_URL);
    return true;
  }

  const transporter = createSmtpTransporter();
  await transporter.verify();
  return true;
}

export async function sendEmail({ to, subject, text, html }) {
  if (!to || !subject || (!text && !html)) {
    throw new Error("Recipient, subject, and email content are required.");
  }

  if (process.env.BREVO_API_KEY) {
    if (!process.env.MAIL_FROM) {
      throw new Error("MAIL_FROM must be set to a verified Brevo sender email.");
    }

    const sender = {
      email: process.env.MAIL_FROM,
      name: process.env.MAIL_FROM_NAME || "TechAbhi",
    };

    return brevoRequest(BREVO_EMAIL_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        ...(text ? { textContent: text } : {}),
        ...(html ? { htmlContent: html } : {}),
      }),
    });
  }

  const transporter = createSmtpTransporter();
  return transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}
