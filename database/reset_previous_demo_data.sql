-- GigMatch operational data reset for the new company-wise application workflow.
-- WARNING: This permanently deletes existing demo workers, jobs, applications,
-- contracts, attendance records, and notifications. It preserves User/Admin login
-- records and verification records. BACK UP THE DATABASE BEFORE RUNNING.
USE gigmatch_db;
SET FOREIGN_KEY_CHECKS = 0;
UPDATE users SET worker_id = NULL WHERE worker_id IS NOT NULL;
TRUNCATE TABLE notifications;
TRUNCATE TABLE attendance;
TRUNCATE TABLE contracts;
TRUNCATE TABLE applications;
TRUNCATE TABLE jobs;
TRUNCATE TABLE workers;
SET FOREIGN_KEY_CHECKS = 1;
