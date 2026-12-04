import { requestSchemas } from "../validation.js";

export default async function verificationRoutes(app) {
  app.get("/verifications", async () => {
    const verifications = await app.repository.getVerifications();
    return { success: true, count: verifications.length, data: verifications };
  });

  app.post("/verifications", {
    config: { zod: { body: requestSchemas.verificationBody } }
  }, async (request, reply) => {
    const verification = await app.repository.addVerification(request.body);
    return reply.code(201).send({
      success: true,
      message: "Verification request submitted",
      data: verification
    });
  });

  app.post("/verifications/:id/status", {
    config: { zod: { body: requestSchemas.verificationStatusBody } }
  }, async (request, reply) => {
    const { status } = request.body;
    const updated = await app.repository.updateVerificationStatus(request.params.id, status);
    return reply.send({
      success: true,
      message: `Verification status set to ${status}`,
      data: updated
    });
  });
}
