# CampusReady College Placement Preparation Portal

A beginner-friendly full-stack placement preparation portal built with plain HTML, CSS and JavaScript on the frontend and Node.js, Express and Mongoose on the backend. MongoDB Atlas stores all application data. No frontend framework or code execution service is used.

## Features

- Student registration and login with bcrypt-hashed passwords and an HTTP-only JWT cookie.
- Admin accounts created locally through a protected setup script; public registration can only create student accounts.
- Student dashboard, editable profile and saved progress.
- Aptitude, logical reasoning and verbal question practice with server-calculated scores and explanations.
- Coding problem bank and saved solution submissions. Submitted code is stored for review; it is **not executed or automatically graded**.
- Technical and HR interview preparation with search, filters and saved preparation status.
- Timed mock tests with server-side answer validation and scoring.
- Admin statistics, student and attempt lists, and create/read/update/delete controls for questions, coding problems, interviews and mock tests.
- MongoDB-backed data; no JSON-file database or permanent browser storage.

## Requirements

- Node.js 18 or newer and npm.
- MongoDB Atlas database and a database user with read/write access.
- Optional: MongoDB Compass for viewing database records.

## Configure the backend

1. Open a terminal in `backend`.
2. Install dependencies if they are not installed:

   ```powershell
   npm install
   ```

3. Keep your existing `backend/.env` file private. It must contain:

   ```env
   PORT=5000
   MONGO_URI=your_atlas_connection_string
   DB_NAME=collegePlacementPortal
   JWT_SECRET=at_least_32_random_characters
   NODE_ENV=development
   CLIENT_URL=http://127.0.0.1:5500
   ```

   `DB_NAME` is optional if the database name is already present in `MONGO_URI`. Set `CLIENT_URL` to the exact local frontend origin.

4. Start the server:

   ```powershell
   npm run dev
   ```

   Expected messages include `MongoDB Atlas connected successfully` and `Portal is running at http://127.0.0.1:5000`.

5. In a second terminal, start the frontend's plain Node.js static server:

   ```powershell
   cd ..\frontend
   node server.js
   ```

   It listens on port `5500` and the backend API remains on port `5000`.

6. Open `http://127.0.0.1:5500` in your browser. The backend health endpoint is `http://127.0.0.1:5000/api/health`.

When using the local frontend server on port 5500, its Fetch API sends requests to `http://127.0.0.1:5000/api` and includes the HTTP-only session cookie. Express only serves APIs; it does not serve frontend files. Keep the hostname consistent between the frontend and API—for example, use `127.0.0.1` for both rather than mixing it with `localhost`. If you change the local frontend port or origin, update `CLIENT_URL` in `backend/.env` to that exact origin and restart the backend.

## Create the first admin

From the `backend` folder, run:

```powershell
node scripts/create-admin.js
```

Enter the admin name, email and password when prompted. The password is hidden in a terminal that supports interactive input. This utility refuses to change an existing account. Sign in at `/login.html`; the server uses the saved account role to show the admin dashboard. Never add an admin role field to public registration.

## Add sample preparation data

From the `backend` folder, run:

```powershell
npm run seed-sample-data
```

This connects to the database configured in `backend/.env` and adds original aptitude questions, coding problems, interview prompts, and a timed sample test. Existing records with matching question text, titles, or prompts are left unchanged, so the command can be run again safely. New records are available in the app without a code redeploy.

## Suggested first-run checks

1. Register a student and log in.
2. Create an admin using the setup command above, then log in as the admin in a separate browser session.
3. Add several questions in different categories from the admin dashboard.
4. Add a coding problem, interview prompts, and a mock test. A mock test requires question IDs shown in the admin question list.
5. Log in as a student, complete practice and a mock test, save a coding solution, mark an interview prompt prepared, and check the dashboard/progress page.
6. In MongoDB Compass, connect to the same Atlas cluster and inspect the `users`, `questions`, `codingproblems`, `interviewquestions`, `mocktests`, `attempts`, `activities`, and `codingsubmissions` collections. The coding submissions collection stores student code separately from scored question attempts.

## API overview

All private routes require the HTTP-only session cookie.

| Area | Routes |
| --- | --- |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Questions | `GET /api/questions`, `GET /api/questions/:id`, `POST /api/questions/attempts`, admin `POST/PUT/DELETE /api/questions` |
| Coding | `GET /api/coding`, `GET /api/coding/:id`, `GET /api/coding/:id/attempts`, `POST /api/coding/:id/attempt`, admin CRUD at `/api/coding` |
| Interviews | `GET /api/interviews`, `POST /api/interviews/:id/progress`, admin CRUD at `/api/interviews` |
| Mock tests | `GET /api/mock-tests`, `GET /api/mock-tests/:id`, `GET /api/mock-tests/attempts`, `POST /api/mock-tests/:id/submit`, admin CRUD at `/api/mock-tests` |
| Student | `GET /api/students/dashboard`, `GET/PUT /api/students/profile`, `GET /api/progress` |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/students`, `GET /api/admin/attempts` |

## Security notes

- The Atlas URI and JWT secret remain in `backend/.env`; `.env` is ignored by Git.
- Passwords are hashed before storage. The password field is excluded from normal user queries.
- JWTs are only sent using an HTTP-only cookie and private APIs check the user's current database role.
- Question and mock-test reads do not send answer keys to students; the server computes submitted scores.
- Admin CRUD routes require the admin role. Public account creation always creates a student.
- Coding submissions are stored as text only. Do not run student code in the web server.
- For deployment, use HTTPS, a strong unique JWT secret, a restricted Atlas network policy, and the exact deployed frontend origin in `CLIENT_URL`.

## Deploy to Vercel

The repository is configured as one Vercel project: Vercel publishes the static files from `frontend/` and routes `/api/*` to the Express serverless function in `api/index.js`. Production frontend requests use the same-origin `/api` path. Local development continues to use ports 5500 and 5000.

1. Import `tanu09007/placement` from the Vercel dashboard and keep the project root at the repository root.
2. Select **Other** as the framework preset, leave the build command empty, and set the output directory to `frontend` (the committed `vercel.json` also sets this).
3. Before deploying, add these environment variables in **Project Settings → Environment Variables** for Production (and Preview if needed):
   - `MONGO_URI`: the Atlas connection URI.
   - `DB_NAME`: the Atlas database name, if it is not already in the URI.
   - `JWT_SECRET`: a new, unique production secret with at least 32 characters. Do not reuse the development secret.
   - `NODE_ENV`: `production`.
4. Configure MongoDB Atlas Network Access to allow the Vercel deployment to connect. Use a restricted network policy where possible; do not put Atlas credentials in frontend files or GitHub.
5. Deploy from Vercel. Open the assigned deployment URL and verify `/api/health`, registration, login and logout over HTTPS.

Vercel environment variable values are not stored in this repository. For a custom domain or a separately hosted frontend, additional CORS and cookie-domain configuration is required; the included setup expects the frontend and API to share one Vercel origin.
