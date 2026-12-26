import nodemailer from "nodemailer";

/** Sends a plain-text email through the Gmail account in SMTP_USER. */
export async function sendEmail(to: string, subject: string, text: string) {
  const { SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
  if (!user || !pass) throw new Error("SMTP_USER and SMTP_PASSWORD must be set to send email");

  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await transport.sendMail({ from: { name: "Inventra", address: user }, to, subject, text });
}
