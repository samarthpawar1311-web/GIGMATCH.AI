-- GigMatch MySQL database bootstrap
-- Run this file in MySQL Workbench or with the mysql command-line client.
CREATE DATABASE IF NOT EXISTS gigmatch_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gigmatch_db;

-- The application tables are managed by Prisma from backend/prisma/schema.prisma.
-- After running this bootstrap, execute from the project root:
--   npm run db:generate
--   npm run db:push
--   npm run db:seed
