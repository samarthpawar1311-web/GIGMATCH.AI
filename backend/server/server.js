import process from "node:process";
import { buildApp } from "./app.js";

try {
  process.loadEnvFile();
} catch {
  // .env is optional; environment variables may be provided by the host.
}

const port = Number(process.env.PORT) || 5000;
const app = await buildApp();

try {
  await app.listen({ port, host: "0.0.0.0" });
  app.log.info(`API Server running on http://localhost:${port}`);
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
