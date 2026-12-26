import express, { Express } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import { ALLOWED_ORIGINS, IS_PROD, UPLOAD_DIR } from "./config";
import db from "./db";
import authRoutes from "./routes/auth.routes";
import blogRoutes from "./routes/blog.routes";
import blogPublicRoutes from "./routes/blogPublic.routes";
import uploadRoutes from "./routes/upload.routes";
import noticesRoutes from "./routes/notices.routes";
import eventsRoutes from "./routes/events.routes";
import galleryRoutes from "./routes/gallery.routes";
import careersRoutes from "./routes/careers.routes";
import admissionsRoutes from "./routes/admissions.routes";
import tcRoutes from "./routes/tc.routes";
import contactRoutes from "./routes/contact.routes";
import studentsRoutes from "./routes/students.routes";
import teachersRoutes, { classTeacherRouter } from "./routes/teachers.routes";
import feesRoutes from "./routes/fees.routes";
import progressReportRoutes from "./routes/progressReports.routes";
import chatRoutes from "./routes/chat.routes";
import { STAFF, guard, requireAuth } from "./middleware/auth";
import { apiLimiter, authLimiter } from "./middleware/rateLimit";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp(): Express {
  const app = express();

  // Railway (and most PaaS) terminate TLS at a proxy; needed for correct client IPs in rate limiting.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(compression());
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // same-origin proxy, curl, server-to-server
        const o = origin.replace(/\/+$/, "");
        if (ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(o)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));
  if (process.env.NODE_ENV !== "test") app.use(morgan(IS_PROD ? "combined" : "dev"));

  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true, fallthrough: false }));

  const health = (_req: express.Request, res: express.Response) => {
    try {
      db.prepare("SELECT 1").get();
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: "error", timestamp: new Date().toISOString() });
    }
  };
  app.get("/health", health);

  const v1 = express.Router();
  v1.use(apiLimiter);
  v1.get("/health", health);

  v1.use("/auth/login", authLimiter);
  v1.use("/auth/refresh", authLimiter);
  v1.use("/auth", authRoutes);

  // Public blog routes must be mounted before the authenticated /blog router.
  v1.use("/blog/public", blogPublicRoutes);
  v1.use("/blog", ...guard(...STAFF), blogRoutes);

  v1.use("/upload", requireAuth, uploadRoutes);

  // Each of these routers protects its own admin endpoints and leaves public ones open.
  v1.use("/notices", noticesRoutes);
  v1.use("/events", eventsRoutes);
  v1.use("/gallery", galleryRoutes);
  v1.use("/careers", careersRoutes);
  v1.use("/admissions", admissionsRoutes);
  v1.use("/tc", tcRoutes);
  v1.use("/contact", contactRoutes);
  v1.use("/chat", chatRoutes);

  v1.use("/students", studentsRoutes);
  v1.use("/teachers", teachersRoutes);
  v1.use("/class-teachers", classTeacherRouter);
  v1.use("/fees", feesRoutes);
  v1.use("/progress-reports", progressReportRoutes);

  app.use("/api/v1", v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
