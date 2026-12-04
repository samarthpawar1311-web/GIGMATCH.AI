import process from "node:process";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

try {
  process.loadEnvFile();
} catch {
  // Environment variables may be supplied by the host.
}

const globalForPrisma = globalThis;

function buildPoolConfig(connectionString) {
  const url = new URL(connectionString);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error("DATABASE_URL must use the postgresql:// or postgres:// protocol");
  }
  const host = url.hostname || "127.0.0.1";
  const isLocalhost = host === "localhost" || host === "127.0.0.1" || host === "::1";

  // Remove sslmode query param so pg uses our explicit SSL configuration cleanly
  url.searchParams.delete("sslmode");
  url.searchParams.delete("pgbouncer");

  return {
    connectionString: url.toString(),
    max: Number(process.env.DB_CONNECTION_LIMIT || (process.env.VERCEL ? 3 : 10)),
    ssl: isLocalhost ? false : { rejectUnauthorized: false }
  };
}

export function getPrismaClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set to connect to PostgreSQL");
  }
  if (!globalForPrisma.__gigmatchPrisma) {
    const pool = new pg.Pool(buildPoolConfig(process.env.DATABASE_URL));
    const adapter = new PrismaPg(pool);
    globalForPrisma.__gigmatchPool = pool;
    globalForPrisma.__gigmatchPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.__gigmatchPrisma;
}
