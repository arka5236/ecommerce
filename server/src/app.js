// import express from "express";
// import cors from "cors";
// import helmet from "helmet";
// import cookieParser from "cookie-parser";
// import morgan from "morgan";
// import { pool } from "./config/db.js";

// const app = express();

// const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
//   .split(",")
//   .map((o) => o.trim());

// app.use(helmet());
// app.use(
//   cors({
//     origin(origin, callback) {
//       // Allow non-browser tools (curl/Postman) and whitelisted frontends
//       if (!origin || allowedOrigins.includes(origin)) {
//         return callback(null, true);
//       }
//       return callback(new Error("Blocked by CORS policy"));
//     },
//     credentials: true,
//   })
// );
// app.use(morgan("dev"));
// app.use(express.json({ limit: "1mb" }));
// app.use(cookieParser());

// app.get("/api/health", async (_req, res) => {
//   try {
//     const { rows } = await pool.query("SELECT NOW() AS server_time");
//     res.json({ status: "ok", dbTime: rows[0].server_time });
//   } catch (err) {
//     res.status(500).json({ status: "error", message: err.message });
//   }
// });

// // Centralized error handler
// app.use((err, _req, res, _next) => {
//   console.error(err.stack);
//   res.status(err.status || 500).json({
//     error: err.message || "Internal server error",
//   });
// });

// export default app;

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/products.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/orders.routes.js";
import paymentRoutes, { stripeWebhookHandler } from "./routes/payments.routes.js";

const app = express();

// 1. Security & compression
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(cookieParser());

// 2. Stripe webhook MUST come BEFORE express.json() to preserve raw body signature
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookHandler
);

app.use(express.json({ limit: "1mb" }));

// 3. Brute-force protection on authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many auth attempts, try again in 15 minutes" },
});

// 4. Mount feature routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

export default app;