import path from "node:path";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const DEFAULT_ALLOWED_ORIGINS = ["http://localhost:5173"];

const ALLOWED_UPLOAD_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".csv", ".png", ".jpg"]);

export class RequestPayloadTooLargeError extends Error {
  constructor() {
    super("Request body exceeds the 5 MB limit");
    this.statusCode = 413;
  }
}

export class UnsupportedUploadTypeError extends Error {
  constructor() {
    super("Unsupported file type. Allowed types: .pdf, .docx, .txt, .csv, .png, .jpg");
    this.statusCode = 415;
  }
}

export function getAllowedOrigins(value = process.env.CORS_ALLOWED_ORIGINS) {
  const configuredOrigins = (value || DEFAULT_ALLOWED_ORIGINS.join(","))
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

  if (process.env.VERCEL_URL) {
    configuredOrigins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    configuredOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_BRANCH_URL) {
    configuredOrigins.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  }

  return new Set(configuredOrigins);
}

export function isAllowedOrigin(origin, allowedOrigins) {
  return !origin || allowedOrigins.has(origin);
}

export function sanitizeUploadFilename(filename) {
  const normalizedFilename = typeof filename === "string" ? filename.replace(/\\/g, "/") : "";
  const originalBasename = path.posix.basename(normalizedFilename);
  const extension = path.posix.extname(originalBasename).toLowerCase();

  if (!ALLOWED_UPLOAD_EXTENSIONS.has(extension)) {
    throw new UnsupportedUploadTypeError();
  }

  const safeBasename = originalBasename.replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!safeBasename || safeBasename === "." || safeBasename === "..") {
    throw new UnsupportedUploadTypeError();
  }

  return safeBasename;
}

export function parseJsonBody(req, maxBytes = Infinity) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let receivedBytes = 0;
    let tooLarge = false;

    req.on("data", chunk => {
      receivedBytes += chunk.length;
      if (receivedBytes > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }

      if (!tooLarge) chunks.push(chunk);
    });

    req.on("end", () => {
      if (tooLarge) {
        reject(new RequestPayloadTooLargeError());
        return;
      }

      const body = Buffer.concat(chunks).toString("utf8");
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        resolve({ raw: body });
      }
    });

    req.on("error", reject);
  });
}
