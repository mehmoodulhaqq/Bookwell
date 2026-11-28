import { createHmac, timingSafeEqual } from "node:crypto";

const offlineMethods = new Set(["cash_on_delivery", "bank_transfer"]);
const provider = () => (process.env.PAYMENT_PROVIDER || "").toLowerCase();
const environment = () => (process.env.PAYMENT_ENV || "sandbox").toLowerCase();
const isSafepayConfigured = () =>
  provider() === "safepay" &&
  Boolean(process.env.PAYMENT_API_KEY && process.env.PAYMENT_API_SECRET && process.env.PAYMENT_WEBHOOK_SECRET);

export function getSupportedPaymentMethods() {
  return [
    { id: "cash_on_delivery", label: "Cash on Delivery", type: "offline", enabled: true },
    { id: "bank_transfer", label: "Bank Transfer", type: "offline", enabled: true },
    { id: "online", label: "Online Payment", type: "gateway", provider: "safepay", enabled: isSafepayConfigured() },
  ];
}

export function normalizePaymentMethod(method) {
  return method === "cod" ? "cash_on_delivery" : method;
}

export function validatePaymentMethod(method) {
  const normalized = normalizePaymentMethod(method);
  if (offlineMethods.has(normalized)) return normalized;
  if (normalized === "online" && isSafepayConfigured()) return normalized;
  const error = new Error("That payment method is not currently available. Choose Cash on Delivery or Bank Transfer.");
  error.status = normalized === "online" ? 503 : 400;
  throw error;
}

function safepayApiBase() {
  if (environment() === "sandbox") return "https://sandbox.api.getsafepay.com";
  if (environment() === "production") return "https://api.getsafepay.com";
  throw new Error("PAYMENT_ENV must be sandbox or production.");
}

async function safepayRequest(path, { method = "POST", body, bearer } = {}) {
  const response = await fetch(`${safepayApiBase()}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-SFPY-MERCHANT-SECRET": process.env.PAYMENT_API_SECRET,
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.status?.message || data?.message || `Safepay request failed (${response.status}).`);
    error.status = 502;
    throw error;
  }
  return data;
}

export async function createOnlineCheckoutSession({ order, customer }) {
  if (!isSafepayConfigured()) {
    const error = new Error("Safepay online payments are not configured. Add the Safepay credentials to the backend environment.");
    error.status = 503;
    throw error;
  }

  const trackerResponse = await safepayRequest("/order/payments/v3/", {
    body: {
      merchant_api_key: process.env.PAYMENT_API_KEY,
      intent: "CYBERSOURCE",
      mode: "payment",
      currency: "PKR",
      amount: Math.round(Number(order.totalAmount) * 100),
      metadata: { order_id: order.id, order_number: order.orderNumber, email: customer.email },
    },
  });
  const tracker = trackerResponse?.data?.tracker?.token || trackerResponse?.data?.tracker || trackerResponse?.tracker?.token;
  if (typeof tracker !== "string") throw new Error("Safepay did not return a payment tracker.");

  const tokenResponse = await safepayRequest("/client/passport/v1/token");
  const timeBasedToken = tokenResponse?.data?.token || tokenResponse?.data;
  if (typeof timeBasedToken !== "string") throw new Error("Safepay did not return an authentication token.");

  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
  const environmentName = environment();
  const checkoutBase = environmentName === "production" ? "https://getsafepay.com/embedded/" : "https://sandbox.api.getsafepay.com/embedded/";
  const successUrl = `${frontendUrl}/order-confirmation/${encodeURIComponent(order.orderNumber)}?payment=return`;
  const cancelUrl = `${frontendUrl}/order-confirmation/${encodeURIComponent(order.orderNumber)}?payment=cancelled`;
  const checkoutUrl = new URL(checkoutBase);
  checkoutUrl.search = new URLSearchParams({ tracker, tbt: timeBasedToken, environment: environmentName, source: "hosted", redirect_url: successUrl, cancel_url: cancelUrl }).toString();

  return { provider: "safepay", tracker, checkoutUrl: checkoutUrl.toString(), raw: trackerResponse };
}

export function verifyPaymentWebhook(rawBody, signature) {
  if (!process.env.PAYMENT_WEBHOOK_SECRET) throw new Error("PAYMENT_WEBHOOK_SECRET is not configured.");
  if (!Buffer.isBuffer(rawBody) || typeof signature !== "string") return false;
  const expected = createHmac("sha512", process.env.PAYMENT_WEBHOOK_SECRET).update(rawBody).digest();
  let actual;
  try { actual = Buffer.from(signature, "hex"); } catch { return false; }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
