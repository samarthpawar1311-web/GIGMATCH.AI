# Company-wise hiring workflow update

- Business Portal company selector filters company jobs and application records.
- Talent Portal company selector filters active jobs by company.
- Applying creates a database-backed application linked to the selected job and worker.
- Duplicate applications for the same worker/job are rejected.
- Dashboard data is loaded from MySQL as the source of truth, including empty tables after a reset.

## Clear old demo data (destructive)

1. Back up `gigmatch_db` first in MySQL Workbench (Server > Data Export).
2. Open `database/reset_previous_demo_data.sql` in MySQL Workbench.
3. Confirm you are connected to the `gigmatch_db` schema.
4. Execute the script only if you want to permanently remove the old demo workers, jobs, applications, contracts, attendance and notifications.
5. The script preserves login accounts and verification records. Worker links on existing user accounts are set to NULL; create/register fresh worker profiles after reset.

Do not run this script if you need any existing operational data.

## After reset

Run `npm run db:generate`, `npm run db:push`, then start backend and frontend in separate terminals using `npm run dev:backend` and `npm run dev:frontend`.
