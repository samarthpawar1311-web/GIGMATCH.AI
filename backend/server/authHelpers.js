import crypto from "node:crypto";
import { CUSTOM_DOMAIN_PREFIX, isCustomDomainId, WORKFORCE_CATEGORIES } from "../../frontend/src/data/categories.js";

export const VALID_DOMAIN_IDS = new Set(WORKFORCE_CATEGORIES.map(category => category.id));

export function isValidDomainId(domainId) {
  if (VALID_DOMAIN_IDS.has(domainId)) return true;
  if (!isCustomDomainId(domainId)) return false;
  const label = domainId.slice(CUSTOM_DOMAIN_PREFIX.length).trim();
  return label.length >= 2 && domainId.length <= 50;
}

/** Validate and deduplicate selected workforce domain IDs (canonical 10 + custom:<name>). */
export function normalizeSelectedDomains(domains) {
  const unique = Array.from(new Set(
    (Array.isArray(domains) ? domains : [])
      .map(value => {
        const raw = String(value || "").replace(/\s+/g, " ").trim();
        if (!raw) return "";
        if (raw.startsWith(CUSTOM_DOMAIN_PREFIX)) {
          return `${CUSTOM_DOMAIN_PREFIX}${raw.slice(CUSTOM_DOMAIN_PREFIX.length).trim()}`;
        }
        return raw;
      })
      .filter(Boolean)
  ));

  if (unique.length === 0) {
    const error = new Error("Select at least one workforce domain.");
    error.statusCode = 400;
    throw error;
  }

  const invalid = unique.filter(domainId => !isValidDomainId(domainId));
  if (invalid.length > 0) {
    const error = new Error(`Invalid workforce domain(s): ${invalid.join(", ")}`);
    error.statusCode = 400;
    throw error;
  }

  return unique;
}

const WEIGHT_KEYS = ["skills", "experience", "location", "availability", "rating", "pastPerf"];

/** Normalize company custom AI matching weights to sum cleanly to 100 (or return null to reset). */
export function normalizeMatchWeights(weights) {
  if (weights === null || weights === undefined) return null;

  const parsed = {};
  let total = 0;
  for (const key of WEIGHT_KEYS) {
    const num = Number(weights[key] ?? 0);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      const error = new Error(`Invalid weight for "${key}": must be between 0 and 100.`);
      error.statusCode = 400;
      throw error;
    }
    parsed[key] = num;
    total += num;
  }

  if (total <= 0) {
    const error = new Error("At least one matching factor weight must be greater than 0.");
    error.statusCode = 400;
    throw error;
  }

  if (Math.round(total) === 100 && WEIGHT_KEYS.every(k => Number.isInteger(parsed[k]))) {
    return parsed;
  }

  const scaled = {};
  let scaledSum = 0;
  let maxKey = WEIGHT_KEYS[0];
  for (const key of WEIGHT_KEYS) {
    scaled[key] = Math.round((parsed[key] / total) * 100);
    scaledSum += scaled[key];
    if (parsed[key] > parsed[maxKey]) maxKey = key;
  }
  scaled[maxKey] += 100 - scaledSum;
  return scaled;
}

/** Hash a password with a per-user random salt using Node's built-in scrypt KDF. */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

/** Verify a plaintext password against a stored salt:hash string in constant time. */
export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string" || !storedHash.includes(":")) {
    return false;
  }
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  const originalBuffer = Buffer.from(originalHex, "hex");
  if (derivedBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(derivedBuffer, originalBuffer);
}

/** Verify an optional Bearer JWT if provided; returns null when no Authorization header is sent. */
export async function getOptionalAuthUser(request) {
  const authHeader = request.headers.authorization;
  if (!authHeader) return null;

  if (!authHeader.startsWith("Bearer ")) {
    const error = new Error("Invalid authorization header format");
    error.statusCode = 401;
    throw error;
  }

  try {
    await request.jwtVerify();
    return request.user || null;
  } catch {
    const error = new Error("A valid bearer token is required");
    error.statusCode = 401;
    throw error;
  }
}

/** Require an authenticated BUSINESS user attached to a company record. */
export async function requireBusinessAuth(request, reply) {
  await request.server.authenticate(request, reply);
  if (reply.sent) return;

  if (request.user?.role !== "BUSINESS" || !request.user?.companyId) {
    return reply.code(403).send({
      success: false,
      error: "Company account authentication is required"
    });
  }
}
