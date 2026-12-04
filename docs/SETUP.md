# MySQL Setup Notes

1. Start the local MySQL service.
2. Execute `database/schema.sql` in MySQL Workbench.
3. Set `DATABASE_URL` in `backend/.env` using the MySQL URL format:
   `mysql://username:password@localhost:3306/gigmatch_db`
4. From the project root run `npm run db:generate`, `npm run db:push`, then `npm run db:seed`.
5. Start backend and frontend in separate terminals.

If a password contains reserved URL characters (for example `@`, `#`, `/` or `:`), URL-encode those characters in `DATABASE_URL`.
