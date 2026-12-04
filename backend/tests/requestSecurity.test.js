import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import {
  getAllowedOrigins,
  isAllowedOrigin,
  MAX_UPLOAD_BYTES,
  parseJsonBody,
  RequestPayloadTooLargeError,
  sanitizeUploadFilename,
  UnsupportedUploadTypeError
} from "../server/requestSecurity.js";

describe("request security", () => {
  it("uses the localhost CORS default and supports an explicit allowlist", () => {
    expect([...getAllowedOrigins("")]).toEqual(["http://localhost:5173"]);
    expect([...getAllowedOrigins("https://app.example, https://admin.example")]).toEqual([
      "https://app.example",
      "https://admin.example"
    ]);
    expect(isAllowedOrigin("https://app.example", getAllowedOrigins("https://app.example"))).toBe(true);
    expect(isAllowedOrigin("https://other.example", getAllowedOrigins("https://app.example"))).toBe(false);
    expect(isAllowedOrigin(undefined, getAllowedOrigins())).toBe(true);
  });

  it("sanitizes upload basenames and restricts file extensions", () => {
    expect(sanitizeUploadFilename("..\\folder\\report file.PDF")).toBe("report_file.PDF");
    expect(sanitizeUploadFilename("photo.jpg")).toBe("photo.jpg");
    expect(() => sanitizeUploadFilename("archive.exe")).toThrow(UnsupportedUploadTypeError);
    expect(() => sanitizeUploadFilename("no-extension")).toThrow(UnsupportedUploadTypeError);
  });

  it("accepts JSON requests up to the upload limit", async () => {
    const body = JSON.stringify({ filename: "file.pdf" });
    const request = Readable.from([Buffer.from(body)]);
    await expect(parseJsonBody(request, MAX_UPLOAD_BYTES)).resolves.toEqual({ filename: "file.pdf" });
  });

  it("rejects request bodies larger than 5 MB", async () => {
    const request = Readable.from([
      Buffer.alloc(MAX_UPLOAD_BYTES, 0x61),
      Buffer.from("x")
    ]);
    await expect(parseJsonBody(request, MAX_UPLOAD_BYTES)).rejects.toBeInstanceOf(
      RequestPayloadTooLargeError
    );
  });
});
