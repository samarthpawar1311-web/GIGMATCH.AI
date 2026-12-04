# AI-Powered B2B Gig Workforce Platform (GigMatch AI)
## Comprehensive Technical & Operational Documentation

---

### 1. Project Overview
**GigMatch AI** is an industrial-level B2B gig workforce platform engineered to streamline talent requisition, candidate ranking, shift attendance, wage tracking, and contract provisioning across diverse labor domains. The platform supports 10 specialized workforce categories—ranging from commercial sanitation, electrical trades, logistics, and healthcare support to software engineering and creative freelance work.

---

### 2. Problem Statement
Traditional gig staffing and recruitment portals suffer from significant operational bottlenecks:
- **Keyword-Only Matching**: Job boards rely on brittle text queries that fail to evaluate domain-specific skills, commute feasibility, shift compatibility, or prior reliability.
- **Fragmented Workflows**: Employers manage job postings on one site, track attendance on paper/spreadsheets, and handle legal documentation in disconnected email threads.
- **Manual Verification Latency**: Institutional compliance checks, identity validation, and skill verification take days or weeks.
- **Literacy and Language Barriers**: Blue-collar and frontline shift workers struggle with complex web forms and English-only interfaces.
- **Misleading Metrics**: Many recruitment systems rely on opaque, unverified AI scores or fake statistical claims that compromise trust.

---

### 3. Main Features
- **Unified 10-Domain Architecture**: Standardized candidate modeling across Sanitation, Electrical, Construction, Security, Logistics, Healthcare, IT/Software, Retail/Hospitality, Financial/Office Support, and Creative Freelancing.
- **Explainable 6-Factor Algorithmic Ranking**: Evaluates candidates across Skills, Experience, Location, Availability, Rating, and Past Performance with interactive score breakdowns.
- **Drag-and-Drop Hiring Pipeline**: 6-stage Kanban board (`Applied`, `Shortlisted`, `Interview`, `Selected`, `Hired`, `Rejected`) with real-time status transitions.
- **Contextual Actions & Bulk Operations**: Bulk job requisitions, bulk CSV candidate import, side-by-side candidate comparison, and batch agreement creation.
- **Shift Attendance & Wage Tracker**: Digital shift check-in logs, editable working hours and daily wages, automated wage calculations, and CSV export.
- **Digital Workforce Agreements**: Standardized contract drafts featuring structured payment milestone schedules, compliance disclosures, and client/associate roles.
- **Multilingual VoiceHire AI**: Voice-first navigation, automated resume creation, and objective interview practice in English, Hindi, and Marathi.
- **Regulatory Administration Console**: Review queues for enterprise KYC and worker identity records with audit trail exports.

---

### 4. User Roles
1. **Business (Employer / Facility Manager)**:
   - Posts single and bulk workforce requisitions.
   - Evaluates candidate pools using weighted match scores and Explainable AI (XAI) modal breakdowns.
   - Manages candidates across the 6-stage Kanban pipeline.
   - Provisions digital workforce agreements upon hiring.
   - Logs shift attendance and tracks daily wage disbursements.
2. **Talent (Gig Worker / Candidate / Apprentice)**:
   - Registers profile details and uploads resumes.
   - Reviews category-tailored job openings.
   - Tracks shift check-ins and wage records.
   - Uses VoiceHire AI for voice-guided resume generation and interview preparation.
3. **Admin (Compliance Officer / Regulator)**:
   - Manages institutional compliance and employer KYC queues.
   - Inspects uploaded compliance documents.
   - Approves or rejects verification requests.
   - Exports regulatory audit reports in JSON and CSV formats.

---

### 5. Frontend Architecture
- **Framework**: React 19 single-page application built with Vite 8.
- **Styling**: Tailwind CSS v4 using utility-first modern styles and responsive layouts.
- **Component Hierarchy**:
  - `frontend/src/App.jsx`: Root component managing application state, backend synchronization, modal routing, and role switching.
  - `frontend/src/components/Navbar.jsx`: Sticky navigation header with portal switching, voice assistant trigger, and live backend connection badge.
  - `frontend/src/components/BusinessPortal.jsx`: Employer dashboard, candidate leaderboard, Kanban board, and bulk actions.
  - `frontend/src/components/WorkerPortal.jsx`: Talent dashboard, competency list, and resume upload dropzone.
  - `frontend/src/components/AdminPortal.jsx`: Administrative dashboard, verification queues, and audit exports.
  - `frontend/src/components/MatchingEngine.jsx`: Standalone simulation tool with interactive weight sliders and tier visualizers.
  - `frontend/src/components/VoiceHireAI/*`: Modular voice subsystem (Chatbox, ResumeBuilder, InterviewPractice, VoiceService).
- **Client-Side State & Fallback**:
  - `frontend/src/services/api.js`: Centralized REST API client using native `fetch` with configurable timeouts (2.5s for standard endpoints, 12s for AI operations).
  - When the backend server is offline, the client seamlessly falls back to a local storage cache and displays a visible "Backend Offline • Demo Mode" badge.

---

### 6. Backend Architecture
- **Server**: Fastify (`backend/server/server.js`) listening on port 5000.
- **Database Access**: Prisma ORM through `backend/server/db/repository.js`, backed by MySQL.
- **CORS Handling**: Full cross-origin support for local development (`Access-Control-Allow-*`).
- **Error Handling**: Graceful error catching with standard JSON response wrappers (`{ success: boolean, data?: any, error?: string }`).

---

### 7. Database Architecture
MySQL is the single source of truth. The Prisma schema, migrations, and repository are in `backend/prisma/` and `backend/server/db/repository.js`; `DATABASE_URL` is required. Category-specific worker and job details are stored in JSON fields. Initialize and seed the database with:
```bash
npx prisma migrate dev
npm run db:seed
```

---

### 8. AI Matching Methodology
The candidate matching engine evaluates applicants against job requisitions using a transparent, deterministic 6-factor weighted algorithm:

$$\text{Match Score} = \sum_{i=1}^{6} (S_i \times W_i)$$

Where:
1. **Skills Match ($W_1 = 30\%$)**: Ratio of candidate competencies matching the job's required skills.
2. **Experience ($W_2 = 20\%$)**: Candidate's verified years of experience compared to the job requirement threshold.
3. **Location Proximity ($W_3 = 15\%$)**: Geographic vicinity match (Remote = 100%, Same city = 100%, Metro hub = 85%, Out-of-area = 70%).
4. **Availability & Shift Match ($W_4 = 15\%$)**: Match between candidate availability string and required shift schedule.
5. **Client Rating ($W_5 = 10\%$)**: Normalized client review score (out of 5.0). Unrated new profiles receive a neutral baseline (70%).
6. **Past Performance & Verification ($W_6 = 10\%$)**: Evaluates completed gig volume combined with KYC verification status.

**Tier Classification**:
- **Very Strong Match**: Total Score $\ge 88\%$ (a score tier, not a population percentile)
- **Strong Match**: Total Score $\ge 78\%$
- **Average Fit (Review Recommended)**: Total Score $\ge 65\%$
- **Skill Gap Alert**: Total Score $< 65\%$

---

### 9. VoiceHire AI Functionality
The VoiceHire AI subsystem provides hands-free accessibility for frontline workers:
- **Speech-to-Text (STT)**: Utilizes the browser's native `webkitSpeechRecognition` / `SpeechRecognition` API.
- **Text-to-Speech (TTS)**: Utilizes browser native `window.speechSynthesis` with language matching.
- **Supported Locales**:
  - English (`en-IN`)
  - Hindi (`hi-IN`)
  - Marathi (`mr-IN`)
- **Hands-Free Live Call Mode**: Enables continuous conversational turns with audio waveform visualization.
- **Graceful Error Handling**: Detects microphone permission blocks, unsupported browsers, and network timeouts with visible fallback notifications and keyboard typing support.

---

### 10. Resume Builder
- **Voice or Form Ingestion**: Gathers worker information (name, trade category, experience, skills, location, availability).
- **Printable Clean Output**: Generates an A4-formatted, professional printable resume.
- **Profile Persistence**: Direct option to save the built resume to the worker's active profile in the database.

---

### 11. Interview Practice
- **Role-Specific Question Pool**: Curated technical and situational questions across sanitation, electrical work, security, delivery, software, and nursing.
- **Objective Answer Assessment**:
  - When `GEMINI_API_KEY` is provided, requests evaluation via Google Gemini Flash API.
  - When offline or without API key, uses a deterministic heuristic evaluator.
  - Scores answers objectively across Relevance & Clarity, Completeness, and Logical Structure.
  - Provides constructive coaching tips and strengths without subjective claims regarding personality.

---

### 12. Attendance Management
- **Shift Logging Form**:
  - Worker selector
  - Shift date picker
  - Shift type (Morning, General, Evening, Night)
  - Attendance status (`Present`, `Half-Day`, `Absent`)
  - **Editable Working Hours**: Default 8h for Present, 4h for Half-Day, 0h for Absent.
  - **Editable Daily Wage**: Base rate in INR (default ₹750/day).
- **Calculated Payable Amount**:
  $$\text{Payable Amount} = \begin{cases} 0 & \text{if Absent} \\ \left\lfloor \frac{\text{Hours}}{8} \times \text{Daily Wage} \right\rfloor & \text{otherwise} \end{cases}$$
- **Data Persistence**: Records saved to active backend database (`/api/attendance`).
- **CSV Import & Export**: Batch import daily biometric or supervisor attendance logs and export payroll reports.

---

### 13. Contract Management
- **Digital Workforce Agreements**: Formalized engagement documents linking employer, worker, job description, duration, and worksite.
- **Milestone Schedule**: Defines progressive delivery stages with allocated compensation amounts.
- **Status Lifecycle**: `Contract Draft` ➔ `Contract Generated` ➔ `In Progress` ➔ `Completed`.
- **Truthful Execution Disclosure**: Explicitly discloses that generated documents represent digital agreements and milestone records rather than financial escrow transfers.

---

### 14. API Overview
All API endpoints are hosted on `http://localhost:5000/api`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server uptime and entity count health check |
| `GET` | `/api/workers` | Retrieve worker profiles (supports `?categoryId=`) |
| `POST` | `/api/workers` | Register new candidate/worker profile |
| `GET` | `/api/jobs` | Retrieve job requisitions (supports `?categoryId=`) |
| `POST` | `/api/jobs` | Post new job requisition |
| `POST` | `/api/jobs/bulk` | Bulk create job postings |
| `GET` | `/api/applications` | Retrieve job applications |
| `PATCH`| `/api/applications/:id` | Update individual application status |
| `POST` | `/api/applications/bulk-update` | Batch update application statuses |
| `GET` | `/api/contracts` | Retrieve all workforce contracts |
| `POST` | `/api/contracts` | Create and persist new contract record |
| `POST` | `/api/hiring/bulk` | Execute bulk hiring and generate multiple agreements |
| `GET` | `/api/attendance` | Retrieve shift attendance records |
| `POST` | `/api/attendance` | Log new shift attendance record |
| `POST` | `/api/attendance/bulk-import` | Batch import attendance records |
| `GET` | `/api/verifications` | Retrieve compliance verification queue |
| `PATCH`| `/api/verifications/:id` | Update verification status (`Verified` / `Rejected`) |
| `POST` | `/api/voicehire/chat` | AI conversation endpoint (Gemini / RAG local fallback) |
| `POST` | `/api/voicehire/save-resume` | Save resume data to worker account |
| `POST` | `/api/voicehire/interview-evaluate` | Score interview answer |
| `POST` | `/api/parse-resume` | Authenticated PDF, DOCX, or TXT text extraction and Gemini parsing; max 5 MB |

---

### 15. Installation Instructions
1. Install Node.js v20.19+ (excluding v21) or v22.12+ and npm.
2. Clone repository and install dependencies:
   ```bash
   npm install
   ```

---

### 16. Environment Variable Configuration
Create a `.env` file from `.env.example`:
```bash
copy .env.example .env
```
Available variables:
```env
PORT=5000
DATABASE_URL=mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/gigmatch_db
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
JWT_SECRET=replace_with_a_long_random_secret
```
The resume parser expects an HS256 bearer token. The frontend reads it from `localStorage.authToken`; parsed skills remain unverified until separately reviewed.

---

### 17. How to Start the Frontend
```bash
npm run dev
```
Available in browser at `http://localhost:5173`.

---

### 18. How to Start the Backend
```bash
npm run server
```
Running at `http://localhost:5000`.

---

### 19. How to Configure the Database
1. Run MySQL locally or use a MySQL service.
2. Set `DATABASE_URL` in `.env`.
3. Apply Prisma migrations and seed the sample records:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```

---

### 20. Known Limitations and Future Improvements
- **Speech Recognition Browser Support**: Web Speech API is natively supported in Chromium-based browsers (Chrome, Edge); Safari and Firefox require fallback to text input.
- **Payment Processing**: Payment milestones and wage amounts are currently recorded and tracked as digital ledgers; direct banking integration (UPI / NEFT) is planned for future phases.
- **Aadhaar / DigiLocker Verification**: Identity verification currently operates through document upload and administrative review; direct government API integration can be added when credentials are provided.
