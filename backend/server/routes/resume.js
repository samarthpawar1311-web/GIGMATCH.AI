import path from "node:path";
import { MAX_UPLOAD_BYTES } from "../requestSecurity.js";
import { extractResumeText } from "../services/resumeParser.js";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt"]);

export default async function resumeRoutes(app) {
  app.post("/parse-resume", {
    config: { rateLimit: { max: 10, timeWindow: "1 minute" } }
  }, async (request, reply) => {
    const file = await request.file({
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0, parts: 1 }
    });

    if (!file) {
      return reply.code(400).send({ success: false, error: "A resume file is required" });
    }

    const extension = path.extname(file.filename).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return reply.code(415).send({
        success: false,
        error: "Unsupported resume type. Allowed types: .pdf, .docx, .txt"
      });
    }

    const buffer = await file.toBuffer();
    let text;
    try {
      text = await extractResumeText(file.filename, buffer);
    } catch (error) {
      if (error.statusCode === 415) throw error;
      request.log.warn({ err: error }, "Resume text extraction failed");
      const extractionError = new Error("Unable to extract text from the uploaded resume");
      extractionError.statusCode = 400;
      throw extractionError;
    }

    if (!text.trim()) {
      return reply.code(422).send({
        success: false,
        error: "The uploaded resume contains no extractable text"
      });
    }

    const data = await app.resumeParser(text);
    return { success: true, data };
  });
}
