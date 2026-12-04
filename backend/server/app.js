import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import pino from "pino";
import { repository as defaultRepository } from "./db/repository.js";
import { DEFAULT_ALLOWED_ORIGINS, getAllowedOrigins, isAllowedOrigin, MAX_UPLOAD_BYTES } from "./requestSecurity.js";
import { validateRequest } from "./validation.js";
import healthRoutes from "./routes/health.js";
import authRoutes from "./routes/auth.js";
import companyRoutes from "./routes/companies.js";
import workerRoutes from "./routes/workers.js";
import jobRoutes from "./routes/jobs.js";
import applicationRoutes from "./routes/applications.js";
import notificationRoutes from "./routes/notifications.js";
import contractRoutes from "./routes/contracts.js";
import attendanceRoutes from "./routes/attendance.js";
import verificationRoutes from "./routes/verifications.js";
import voiceHireRoutes from "./routes/voicehire.js";
import uploadRoutes from "./routes/upload.js";
import resumeRoutes from "./routes/resume.js";
import { parseResumeText } from "./services/resumeParser.js";



export async function buildApp({
  repository = defaultRepository,
  initializeDatabase = true,
  logger = true,
  allowedOrigins = getAllowedOrigins(),
  jwtSecret = process.env.JWT_SECRET,
  resumeParser = parseResumeText
} = {}) {
  if (initializeDatabase) {
    await repository.connect();
  }

  const app = Fastify({
    ...(logger
      ? { loggerInstance: pino({ level: process.env.LOG_LEVEL || "info" }) }
      : { logger: false }),
    bodyLimit: 50 * 1024 * 1024
  });
  app.decorate("repository", repository);
  app.decorate("resumeParser", resumeParser);
  if (jwtSecret) {
    await app.register(jwt, {
      secret: jwtSecret,
      verify: { algorithms: ["HS256"] }
    });
  }
  app.decorate("authenticate", async (request, reply) => {
    if (!jwtSecret) {
      return reply.code(503).send({
        success: false,
        error: "JWT authentication is not configured"
      });
    }

    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({
        success: false,
        error: "A valid bearer token is required"
      });
    }
  });
  if (initializeDatabase) {
    app.addHook("onClose", async () => repository.disconnect());
  }

  
 

  await app.register(cors, {
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin, allowedOrigins)),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  });
  await app.register(helmet);
  await app.register(rateLimit, { global: true, max: 100, timeWindow: "1 minute" });
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES } });

  app.addHook("onRequest", async (request, reply) => {
    if (!isAllowedOrigin(request.headers.origin, allowedOrigins)) {
      return reply.code(403).send({ success: false, error: "Origin is not allowed" });
    }
    if (request.url.split("?")[0] === "/api/upload") {
      const contentLength = Number(request.headers["content-length"]);
      if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES) {
        request.raw.resume();
        return reply.code(413).send({
          success: false,
          error: "Request body exceeds the 5 MB limit"
        });
      }
    }
  });
  app.addHook("preValidation", validateRequest);
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const statusCode = Number.isInteger(error.statusCode) && error.statusCode >= 400
      ? error.statusCode
      : 500;
    return reply.code(statusCode).send({
      success: false,
      error: error.message || "Internal server error"
    });
  });
  app.setNotFoundHandler((request, reply) => reply.code(404).send({
    success: false,
    error: `Route ${request.method} ${request.url.split("?")[0]} not found`
  }));

  const routeModules = [
    healthRoutes,
    authRoutes,
    companyRoutes,
    workerRoutes,
    jobRoutes,
    applicationRoutes,
    notificationRoutes,
    contractRoutes,
    attendanceRoutes,
    verificationRoutes,
    uploadRoutes,
    voiceHireRoutes,
    resumeRoutes
  ];
  for (const routes of routeModules) {
    await app.register(routes, { prefix: "/api" });
  }

  app.decorate("allowedOrigins", allowedOrigins);
  return app;
}

export { DEFAULT_ALLOWED_ORIGINS };
