import process from "node:process";
import { defineConfig, env } from "prisma/config";

try {
  process.loadEnvFile();
} catch {
  // The host may provide DATABASE_URL directly.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node server/db/seed.js"
  },
  datasource: {
    url: process.env.DIRECT_URL || env("DATABASE_URL")
  }
});
