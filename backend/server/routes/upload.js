import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requestSchemas } from "../validation.js";
import { MAX_UPLOAD_BYTES, sanitizeUploadFilename } from "../requestSecurity.js";

const uploadDirectory = process.env.VERCEL
  ? path.join(os.tmpdir(), "gigmatch-uploads")
  : path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "uploads");

export default async function uploadRoutes(app) {
  app.post("/upload", {
    bodyLimit: MAX_UPLOAD_BYTES,
    config: { zod: { body: requestSchemas.uploadBody } }
  }, async (request, reply) => {
    const { filename, fileData } = request.body;
    const safeFilename = `${randomUUID()}_${sanitizeUploadFilename(filename)}`;
    const filePath = path.join(uploadDirectory, safeFilename);

    await fs.mkdir(uploadDirectory, { recursive: true });
    if (fileData) {
      const base64Data = fileData.replace(/^data:([A-Za-z-+/]+);base64,/, "");
      await fs.writeFile(filePath, Buffer.from(base64Data, "base64"));
    } else {
      await fs.writeFile(filePath, `Uploaded document metadata: ${filename}`);
    }

    return reply.send({
      success: true,
      filename: safeFilename,
      originalName: filename,
      url: `/uploads/${safeFilename}`,
      uploadedAt: new Date().toISOString()
    });
  });
}
