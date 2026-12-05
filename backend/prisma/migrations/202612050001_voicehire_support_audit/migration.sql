-- Additive migration: SupportTicket and AiAuditLog for VoiceHire AI Assistant
CREATE TABLE IF NOT EXISTS "support_tickets" (
  "id" VARCHAR(50) NOT NULL,
  "worker_id" VARCHAR(50),
  "company_id" VARCHAR(50),
  "category" VARCHAR(80) NOT NULL DEFAULT 'general',
  "subject" VARCHAR(255) NOT NULL,
  "description" TEXT NOT NULL,
  "status" VARCHAR(50) NOT NULL DEFAULT 'Open',
  "extra_data" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "support_tickets_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "workers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "support_tickets_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_support_tickets_worker" ON "support_tickets"("worker_id");
CREATE INDEX IF NOT EXISTS "idx_support_tickets_company" ON "support_tickets"("company_id");

CREATE TABLE IF NOT EXISTS "ai_audit_logs" (
  "id" VARCHAR(50) NOT NULL,
  "actor_role" VARCHAR(40) NOT NULL,
  "actor_id" VARCHAR(50),
  "action_type" VARCHAR(80) NOT NULL,
  "target_type" VARCHAR(80),
  "target_id" VARCHAR(50),
  "summary" TEXT NOT NULL,
  "payload" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_ai_audit_actor" ON "ai_audit_logs"("actor_id");
