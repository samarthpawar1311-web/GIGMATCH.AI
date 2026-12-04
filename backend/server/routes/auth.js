import { hashPassword, normalizeMatchWeights, normalizeSelectedDomains, verifyPassword } from "../authHelpers.js";
import { requestSchemas } from "../validation.js";

function issueCompanyToken(app, user, company) {
  if (!app.jwt) {
    const error = new Error("JWT authentication is not configured");
    error.statusCode = 503;
    throw error;
  }
  return app.jwt.sign({
    userId: user.id,
    email: user.email,
    role: user.role,
    companyId: company.id,
    companyName: company.name
  });
}

export default async function authRoutes(app) {
  app.post("/auth/register-company", {
    config: { zod: { body: requestSchemas.registerCompanyBody } }
  }, async (request, reply) => {
    const domains = normalizeSelectedDomains(request.body.domains);
    const matchWeights = normalizeMatchWeights(request.body.matchWeights);
    const passwordHash = hashPassword(request.body.password);

    const created = await app.repository.registerCompanyAccount({
      entity: request.body.entity,
      type: request.body.type || "Enterprise Employer",
      regNumber: request.body.regNumber || "",
      location: request.body.location || "",
      email: request.body.email,
      passwordHash,
      domains,
      matchWeights
    });

    const token = issueCompanyToken(app, created.user, created.company);
    return reply.code(201).send({
      success: true,
      message: "Company registered successfully",
      data: {
        token,
        user: created.user,
        company: created.company,
        verification: created.verification
      }
    });
  });

  app.post("/auth/login", {
    config: { zod: { body: requestSchemas.loginBody } }
  }, async (request, reply) => {
    const user = await app.repository.findUserByEmail(request.body.email);
    if (!user || !verifyPassword(request.body.password, user.passwordHash)) {
      return reply.code(401).send({
        success: false,
        error: "Invalid email or password"
      });
    }

    if (user.role !== "BUSINESS" || !user.company) {
      return reply.code(403).send({
        success: false,
        error: "This login endpoint is for registered company accounts"
      });
    }

    const company = await app.repository.getCompanyById(user.companyId);
    const token = issueCompanyToken(app, user, company);
    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          companyId: user.companyId
        },
        company
      }
    });
  });

  app.get("/auth/me", {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    if (request.user?.role !== "BUSINESS" || !request.user?.companyId) {
      return reply.code(403).send({
        success: false,
        error: "Company account authentication is required"
      });
    }

    const company = await app.repository.getCompanyById(request.user.companyId);
    if (!company) {
      return reply.code(404).send({
        success: false,
        error: "Company profile not found"
      });
    }

    return reply.send({
      success: true,
      data: {
        user: {
          id: request.user.userId,
          email: request.user.email,
          role: request.user.role,
          companyId: request.user.companyId
        },
        company
      }
    });
  });
}
