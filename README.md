# GigMatch — B2B Gig Workforce Management Platform

A full-stack workforce platform starter based on the supplied project. The codebase is organized into separate frontend and backend applications and uses **MySQL** as its database through Prisma ORM.

## Technology

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Fastify
- Database: MySQL 8+
- ORM: Prisma 7 with the MariaDB driver adapter
- API: REST (`http://localhost:5000/api`)

## Project structure

```text
GigMatch/
├── frontend/                 # React + Vite application
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env.example
├── backend/                  # Fastify API and Prisma
│   ├── server/
│   ├── prisma/schema.prisma
│   ├── tests/
│   ├── package.json
│   └── .env.example
├── database/schema.sql       # Creates the MySQL database
├── docs/                     # Project documentation and demo files
├── setup.bat
├── run_backend.bat
└── run_frontend.bat
```

## Requirements

- Windows 10/11
- Node.js 20.19+ (or 22.12+)
- MySQL Server 8.0+
- MySQL Workbench (recommended)

## Setup

1. Extract the ZIP.
2. Open the `GigMatch` folder in VS Code.
3. Run `setup.bat` to install frontend and backend dependencies and generate Prisma Client.
4. Open MySQL Workbench and execute `database/schema.sql`. This creates the `gigmatch_db` database.
5. Edit `backend/.env` and enter your MySQL username and password:

   ```env
   DATABASE_URL="mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/gigmatch_db"
   PORT=5000
   JWT_SECRET="replace_with_a_long_random_secret_at_least_32_characters"
   CORS_ALLOWED_ORIGINS="http://localhost:5173"
   ```

6. From the project root, run:

   ```powershell
   npm run db:push
   npm run db:seed
   ```

   `db:push` creates/updates the MySQL tables from `backend/prisma/schema.prisma`. The seed command inserts the included demo workers, jobs, applications, contracts, attendance and verification records.

## Run the project

Open two VS Code terminals, both from the project root:

**Terminal 1 — Backend**

```powershell
npm run dev:backend
```

Backend: `http://localhost:5000`

Health endpoint: `http://localhost:5000/api/health`

**Terminal 2 — Frontend**

```powershell
npm run dev:frontend
```

Frontend: `http://localhost:5173`

Alternatively, use `run_backend.bat` and `run_frontend.bat` in separate windows, or `run_project.bat` to open both.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run install:all` | Install both applications' dependencies |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:push` | Apply Prisma schema to MySQL |
| `npm run db:seed` | Insert demo records |
| `npm run dev:backend` | Start Fastify API |
| `npm run dev:frontend` | Start Vite frontend |
| `npm run build` | Build frontend for production |
| `npm test` | Run backend test suite |

## Important notes

- Do not share your real `backend/.env` file. Only `.env.example` files belong in source control.
- The previous PostgreSQL migration history was removed because PostgreSQL migrations cannot be applied to MySQL. Prisma schema synchronization is performed with `prisma db push` for this development baseline. Create reviewed MySQL migrations before production deployment.
- Existing product modules and demo workflows from the supplied ZIP have been retained and reorganized. The full business lifecycle (separate account onboarding, role-enforced access, offers, shifts, payment settlement and notifications) still requires staged implementation and verification; the presence of a UI component does not mean its workflow is production-complete.
- ML source material is retained under `docs/ml-reference` for later integration. The current core application does not require ML to run.
- This is a development setup, not a production deployment. Before production, implement and test authentication/authorization on every protected endpoint, secure file storage, audit logging, payment provider integration and database backups.
