import { buildApp } from "../backend/server/app.js";

let appPromise;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const app = await buildApp({
        logger: process.env.NODE_ENV !== "production"
      });
      await app.ready();
      return app;
    })().catch(error => {
      appPromise = null;
      throw error;
    });
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await getApp();
  app.server.emit("request", req, res);
}
