# GigMatch — MySQL setup and notification workflow

## 1. Configure the database

1. Create the database in MySQL Workbench:

   ```sql
   CREATE DATABASE IF NOT EXISTS gigmatch_db;
   ```

2. Copy `backend/.env.example` to `backend/.env`.
3. Set `DATABASE_URL` in `backend/.env` using your own MySQL credentials.
   - URL-encode special characters in the password. For example, `@` must be written as `%40` inside the URL.
   - Do not commit or share `backend/.env`.
4. From the project root, run:

   ```powershell
   npm run install:all
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

## 2. Start the application

Open two terminals at the project root:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

Backend API: `http://localhost:5000/api`
Frontend: `http://localhost:5173`

## 3. Shortlist notification flow

- The Business Portal checkbox selects worker IDs.
- `BusinessPortal.jsx` resolves those worker IDs to application IDs for the selected job before calling the bulk application endpoint.
- `POST /api/applications/bulk-update` updates the applications.
- `repository.js` creates a `Notification` record for each newly shortlisted application in the same database transaction.
- `GET /api/notifications?workerId=<worker-id>` returns that worker's notifications.
- Worker Portal polls for notifications every 10 seconds.
- Shortlisting does not create a contract or job offer. Offers are created only through the hire flow.

To inspect notifications in MySQL Workbench:

```sql
SELECT id, worker_id, type, title, message, job_id, application_id, created_at
FROM notifications
ORDER BY created_at DESC;
```

## 4. Important notes

- The ZIP intentionally does not include `backend/.env`, credentials, or `node_modules`.
- Use `backend/.env.example` as the template for your local credentials.
- The notification route is registered in `backend/server/app.js`.
- If the Worker Portal shows no notifications, confirm that the selected worker has an application for the currently selected job and that the application status changes to `shortlisted` in MySQL.
