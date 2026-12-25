import express, { Express } from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import authRoutes from "./routes/auth.routes";
import blogRoutes from "./routes/blog.routes";
import blogPublicRoutes from "./routes/blogPublic.routes";
import uploadRoutes from "./routes/upload.routes";
import noticesRoutes from "./routes/notices.routes";
import eventsRoutes from "./routes/events.routes";
import galleryRoutes from "./routes/gallery.routes";
import careersRoutes from "./routes/careers.routes";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp(): Express {
  const app = express();

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser tools (curl, server-to-server, no Origin header).
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS: origin ${origin} not allowed`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true }));

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // Serve uploaded files statically, e.g. http://localhost:4000/uploads/<file>
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./uploads");
  app.use("/uploads", express.static(uploadDir));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const v1 = express.Router();

  v1.use("/auth", authRoutes);

  // Public blog routes MUST be mounted before the authenticated /blog
  // router below, so requests to /blog/public/* never pass through
  // requireAuth (Express matches app.use()/Router.use() prefixes in the
  // order they were registered).
  v1.use("/blog/public", blogPublicRoutes);
  v1.use("/blog", requireAuth, blogRoutes);

  v1.use("/upload", requireAuth, uploadRoutes);

  // Stubbed domains (see README) — public-only, no admin CRUD yet.
  v1.use("/notices", noticesRoutes);
  v1.use("/events", eventsRoutes);
  v1.use("/gallery", galleryRoutes);
  v1.use("/careers", careersRoutes);

  app.use("/api/v1", v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
