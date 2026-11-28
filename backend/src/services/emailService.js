import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASS must be configured to send email.");
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: String(SMTP_SECURE).toLowerCase() === "true",
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  if (!to || !subject || (!text && !html)) {
    throw new TypeError("Email recipient, subject, and message content are required.");
  }

  return getTransporter().sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
}

export async function sendOrderConfirmation({ to, customerName, orderNumber, total }) {
  const name = customerName || "Customer";

  return sendEmail({
    to,
    subject: `Payment confirmed for Bookwell order ${orderNumber}`,
    text: [
      `Hello ${name},`,
      "",
      `Your payment for Bookwell order ${orderNumber} is confirmed.`,
      `Order total: PKR ${total}.`,
      "",
      "Thank you for shopping with Bookwell. We are preparing your order.",
    ].join("\n"),
  });
}

export async function sendOrderReceived({ to, customerName, orderNumber, total }) {
  const name = customerName || "Customer";

  return sendEmail({
    to,
    subject: `Bookwell order ${orderNumber} received`,
    text: [
      `Hello ${name},`,
      "",
      `We received your Bookwell order ${orderNumber}.`,
      `Order total: PKR ${total}.`,
      "",
      "Thank you for shopping with Bookwell. We will begin processing your order shortly.",
    ].join("\n"),
  });
}
 
export async function sendAdminOrderNotification({
  orderNumber,
  customerName,
  customerEmail,
  customerPhone,
  total,
  paymentMethod,
  items,
}) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;

  if (!adminEmail) {
    throw new Error("ADMIN_NOTIFICATION_EMAIL must be configured.");
  }

  const itemList = (items || [])
    .map((item) => {
      const name = item.title || item.name || "Book";
      const quantity = item.quantity || 1;
      return `${name} × ${quantity}`;
    })
    .join("\n");

  return sendEmail({
    to: adminEmail,
    subject: `New Bookwell order: ${orderNumber}`,
    text: [
      "A new order has been placed on Bookwell.",
      "",
      `Order number: ${orderNumber}`,
      `Customer: ${customerName || "N/A"}`,
      `Email: ${customerEmail || "N/A"}`,
      `Phone: ${customerPhone || "N/A"}`,
      `Total: PKR ${total}`,
      `Payment method: ${paymentMethod || "N/A"}`,
      "",
      "Items:",
      itemList || "No item details available.",
    ].join("\n"),
  });
}
