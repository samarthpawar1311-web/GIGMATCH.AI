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

function issueUserToken(app, payload) {
  if (!app.jwt) {
    const error = new Error("JWT authentication is not configured");
    error.statusCode = 503;
    throw error;
  }
  return app.jwt.sign(payload);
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

  app.post("/auth/register-candidate", {
    config: { zod: { body: requestSchemas.registerCandidateBody } }
  }, async (request, reply) => {
    const passwordHash = hashPassword(request.body.password);
    const created = await app.repository.registerCandidateAccount({
      name: request.body.name,
      email: request.body.email,
      phoneNumber: request.body.phoneNumber || null,
      passwordHash,
      categoryId: request.body.categoryId || "general",
      preferredRole: request.body.preferredRole || "",
      location: request.body.location || "",
      experienceYears: request.body.experienceYears ?? 0,
      skills: request.body.skills || []
    });

    const token = issueUserToken(app, {
      userId: created.user.id,
      email: created.user.email,
      role: "TALENT",
      workerId: created.worker.id
    });

    return reply.code(201).send({
      success: true,
      message: "Candidate account created successfully",
      data: {
        token,
        user: created.user,
        worker: created.worker
      }
    });
  });

  app.post("/auth/login-candidate", {
    config: { zod: { body: requestSchemas.loginBody } }
  }, async (request, reply) => {
    const user = await app.repository.findUserByEmail(request.body.email);
    if (!user || !verifyPassword(request.body.password, user.passwordHash)) {
      return reply.code(401).send({
        success: false,
        error: "Invalid email or password"
      });
    }

    if (user.role !== "TALENT" || !user.workerId) {
      return reply.code(403).send({
        success: false,
        error: "This login is for registered candidate accounts"
      });
    }

    const worker = typeof app.repository.getWorkerById === "function"
      ? await app.repository.getWorkerById(user.workerId)
      : user.worker;

    const token = issueUserToken(app, {
      userId: user.id,
      email: user.email,
      role: user.role,
      workerId: user.workerId
    });

    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          workerId: user.workerId
        },
        worker
      }
    });
  });

  app.get("/auth/me-candidate", {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    if (request.user?.role !== "TALENT" || !request.user?.workerId) {
      return reply.code(403).send({
        success: false,
        error: "Candidate account authentication is required"
      });
    }
    const worker = typeof app.repository.getWorkerById === "function"
      ? await app.repository.getWorkerById(request.user.workerId)
      : null;
    if (!worker) {
      return reply.code(404).send({
        success: false,
        error: "Candidate profile not found"
      });
    }
    return reply.send({
      success: true,
      data: {
        user: {
          id: request.user.userId,
          email: request.user.email,
          role: request.user.role,
          workerId: request.user.workerId
        },
        worker
      }
    });
  });

  app.post("/auth/login-admin", {
    config: { zod: { body: requestSchemas.loginBody } }
  }, async (request, reply) => {
    const user = await app.repository.findUserByEmail(request.body.email);
    if (!user || !verifyPassword(request.body.password, user.passwordHash)) {
      return reply.code(401).send({
        success: false,
        error: "Invalid email or password"
      });
    }

    if (user.role !== "ADMIN") {
      return reply.code(403).send({
        success: false,
        error: "This login is for platform administrator accounts"
      });
    }

    const token = issueUserToken(app, {
      userId: user.id,
      email: user.email,
      role: user.role
    });

    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      }
    });
  });

  app.get("/auth/me-admin", {
    preHandler: [app.authenticate]
  }, async (request, reply) => {
    if (request.user?.role !== "ADMIN") {
      return reply.code(403).send({
        success: false,
        error: "Administrator authentication is required"
      });
    }
    return reply.send({
      success: true,
      data: {
        user: {
          id: request.user.userId,
          email: request.user.email,
          role: request.user.role
        }
      }
    });
  });

  app.post("/auth/change-password", {
    preHandler: [app.authenticate],
    config: { zod: { body: requestSchemas.changePasswordBody } }
  }, async (request, reply) => {
    const userId = request.user?.userId;
    const email = request.user?.email;
    const user = (userId && typeof app.repository.findUserById === "function"
      ? await app.repository.findUserById(userId)
      : null) || (email && typeof app.repository.findUserByEmail === "function"
      ? await app.repository.findUserByEmail(email)
      : null);

    if (!user || !verifyPassword(request.body.currentPassword, user.passwordHash)) {
      return reply.code(401).send({
        success: false,
        error: "Current password is incorrect"
      });
    }

    if (request.body.newPassword === request.body.currentPassword) {
      return reply.code(400).send({
        success: false,
        error: "New password must be different from your current password"
      });
    }

    if (typeof app.repository.updateUserPassword !== "function") {
      return reply.code(503).send({
        success: false,
        error: "Password update is unavailable right now"
      });
    }

    const updatedHash = hashPassword(request.body.newPassword);
    await app.repository.updateUserPassword(user.id, updatedHash);

    return reply.send({
      success: true,
      message: "Password updated successfully"
    });
  });
}
