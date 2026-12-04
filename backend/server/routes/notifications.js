
export default async function notificationRoutes(app) {
  app.get("/notifications", async (request, reply) => {
    const workerId = String(request.query.workerId || "").trim();

    if (!workerId) {
      return reply.code(400).send({
        success: false,
        error: "workerId is required"
      });
    }

    const notifications = await app.repository.getNotifications(workerId);

    return {
      success: true,
      count: notifications.length,
      data: notifications
    };
  });
}
