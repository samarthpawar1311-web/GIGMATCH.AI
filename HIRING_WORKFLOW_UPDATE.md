# Hiring workflow update

This update separates an offer from a completed hire. Bulk hiring now creates an `offer_sent` application and an `Offer Sent` contract. A worker acceptance (contract status `Active`) changes the application to `hired` and increments the job hired count. A declined offer marks the application `offer_declined`.

The Kanban board now includes an Offer Sent stage. Dragging cards updates the application through the API and no longer creates a contract merely because a card was dragged into Hired. The application status UI updates only after the API confirms the change and displays an error if persistence fails.

## Apply to your existing MySQL database

1. Keep your existing `backend/.env` file outside this ZIP (it contains private credentials). Copy it into this project at `backend/.env` if it is not already present. Keep your existing `DATABASE_URL`, `PORT`, and `JWT_SECRET` values.
2. From the project root run `npm run db:generate`.
3. Run `npm run db:push`. This synchronizes the updated Prisma schema with the existing `gigmatch_db`; it does not require creating a new database. Back up your database first.
4. Run `npm run db:seed` only if you intentionally want to seed demo records; do not reseed an existing database unnecessarily.
5. Start backend and frontend using the existing batch files.

No database password is included in this ZIP. Credentials should remain in your local ignored `.env` file and should not be committed or shared.

## Verification

Test shortlist, interview, selected, offer sent, offer accepted, offer declined, and Kanban moves with a test job and test worker. Confirm `applications.status`, `contracts.status`, and `jobs.hired_count` in MySQL.
