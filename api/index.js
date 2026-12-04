let appPromise;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const { buildApp } = await import("../backend/server/app.js");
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
  try {
    const app = await getApp();
    app.server.emit("request", req, res);
  } catch (error) {
    console.error("Serverless API startup failed:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({
      success: false,
      error: error?.message || "Serverless API startup failed",
      code: error?.code || null
    }));
  }
}
