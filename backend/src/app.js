import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import authRoutes, { addressRouter } from "./routes/authRoutes.js";
import bookRoutes from "./routes/bookRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { checkDatabaseConnection } from "./config/database.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { getMyReviews } from "./controllers/bookController.js";
import { authenticate } from "./middleware/authMiddleware.js";
import { handleSafepayWebhook } from "./controllers/orderController.js";

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Allow requests without Origin for local tools and server-to-server calls.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This origin is not allowed by CORS."));
  },
  credentials: true,
}));
// Keep the original bytes available for Safepay's HMAC webhook verification.
app.post("/api/payments/safepay/webhook", express.raw({ type: "application/json", limit: "256kb" }), handleSafepayWebhook);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

app.get("/api/health", async (_req, res, next) => {
  try {
    await checkDatabaseConnection();
    return res.json({ status: "ok", database: "connected" });
  } catch (error) {
    return next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users/me/addresses", addressRouter);
app.use("/api/books", bookRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.get("/api/reviews/my-reviews", authenticate, getMyReviews);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
