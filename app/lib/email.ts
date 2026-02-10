import nodemailer from "nodemailer";

export async function sendOrderEmails(opts: {
  from: string;
  salesTo: string;
  customerTo: string;
  subject: string;
  text: string;
  pdfBytes: Buffer;
  filename: string;
}) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) throw new Error("Missing SMTP env vars (SMTP_HOST/SMTP_USER/SMTP_PASS)");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: false,
    auth: { user, pass },
  });

  const attachment = { filename: opts.filename, content: opts.pdfBytes, contentType: "application/pdf" };

  await transporter.sendMail({
    from: opts.from,
    to: opts.salesTo,
    subject: opts.subject,
    text: opts.text,
    attachments: [attachment],
  });

  await transporter.sendMail({
    from: opts.from,
    to: opts.customerTo,
    subject: opts.subject.replace("New Order", "Order Confirmation"),
    text: `Thanks! We’ve received your order.\n\n${opts.text}`,
    attachments: [attachment],
  });
}
