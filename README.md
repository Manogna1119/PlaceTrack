# PlaceTrack

### Campus Placement Drive Tracker

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Runtime-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-Testing-C21325?logo=jest)
![Tests](https://img.shields.io/badge/Tests-66%20Passed-brightgreen)
![Code0](https://img.shields.io/badge/Code0-AI%20Assisted-blue)

PlaceTrack is a local, single-user MERN application for organizing campus placement opportunities and tracking a student's progress through recruitment. It brings drive details, eligibility, registration deadlines, applications, selection rounds, and a student profile into one workspace.

> **Project scope:** PlaceTrack is designed for local single-user use. It does not include authentication or multi-user access controls.

## Application Demo

Watch the recorded demonstration of PlaceTrack, covering the dashboard, placement drive management, recruitment round tracking, student profile, eligibility assessment, and responsive interface.

[▶ Watch the PlaceTrack Application Demo](https://drive.google.com/file/d/1KWqbKCBa_Jc97p801eGvxwxY5HkjRuO3/view?usp=sharing)

## The problem

Students often track placement announcements, eligibility rules, registration deadlines, and interview progress across separate messages, spreadsheets, and notes. That makes it easy to miss a deadline or lose sight of application status.

PlaceTrack centralizes those details and calculates eligibility from the saved profile and each drive's requirements. Students can see which opportunities need attention and keep recruitment progress up to date.

## Features

- **Placement drive management:** create, view, edit, search, filter, sort, and delete drives.
- **Eligibility assessment:** calculate eligibility from academic branch, minimum CGPA, and maximum active backlogs; recognize `ALL` as a wildcard for eligible branches.
- **Deadline awareness:** display deadline states and countdowns, normalize date-only deadlines to the end of the day in IST, and prioritize open deadlines when sorting by deadline.
- **Student profile:** create and edit a single profile, save fields partially, and review profile completion and drive eligibility.
- **Application tracking:** record registration and application status for each drive.
- **Recruitment round tracker:** track `Pending`, `Cleared`, `Failed`, and `Skipped` round results, with notes and scheduled dates.
- **Dashboard:** view placement statistics, profile-aware greeting, and actionable upcoming deadlines, scheduled rounds, and eligible opportunities.
- **Data integrity:** validate drive and profile fields, preserve selection-round details when editing, and use revision-aware protection against stale drive updates when the revision is supplied.
- **Responsive interface:** a purpose-built workspace styled with PlaceTrack's navy, ivory, teal, and amber palette, Fraunces display typography, and Manrope body type.

Eligibility is calculated by the backend and returned with drive records; the client presents that result rather than treating its own calculation as authoritative.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Testing | Jest, Supertest |
| Interface | CSS, responsive layouts, Fraunces and Manrope fonts |

## Architecture

```mermaid
flowchart LR
    Browser["Browser"]
    React["React + Vite client"]
    Axios["Axios API client"]
    Express["Express REST API"]
    Controllers["Controllers and validation"]
    Models["Mongoose models"]
    MongoDB[("MongoDB Atlas")]

    Browser --> React
    React --> Axios
    Axios -->|"HTTP / JSON"| Express
    Express --> Controllers
    Controllers --> Models
    Models --> MongoDB
    MongoDB --> Models
    Models --> Controllers
    Controllers --> Express
    Express --> Axios
```

The Vite development server runs on port `5173`; the API defaults to port `5000`. The Express app allows the configured `CLIENT_ORIGIN` (by default, `http://localhost:5173`). The frontend API base URL is configured with `VITE_API_URL`.

## Project structure

```text
placetrack/
├── client/
│   ├── src/
│   │   ├── api/                 # Axios client and API error handling
│   │   ├── components/          # Dashboard, drive, profile and shared UI
│   │   ├── styles/              # Design tokens and page/component styles
│   │   └── utils/               # Client-side date helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── screenshots/             # Application screenshots and Code0 review evidence
│   ├── AI_DEVELOPMENT_LOG.md
│   └── TESTING.md
├── server/
│   ├── config/                  # MongoDB connection and Atlas DNS handling
│   ├── controllers/             # Drive, profile and statistics endpoints
│   ├── middleware/              # API error handling
│   ├── models/                  # Drive and student profile schemas
│   ├── routes/                  # Express API routes
│   ├── tests/                   # Jest and Supertest suites and DB guard
│   ├── utils/                   # Eligibility, date and drive-status logic
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js compatible with Vite 8 (Node.js `20.19+` or `22.12+`).
- npm.
- A MongoDB Atlas cluster and database user with access to the application database. A separate test database is required to run backend tests.
- Network access to the configured MongoDB Atlas cluster.

## Installation and configuration

### Clone the repository

```powershell
git clone https://github.com/Manogna1119/PlaceTrack.git
cd PlaceTrack
```

### Install dependencies

Install the backend and frontend dependencies separately:

```powershell
cd server
npm install

cd ..\client
npm install

cd ..
```

### Configure environment files

From the project root, create local environment files using the provided examples:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

### MongoDB Atlas configuration

In `server/.env`, set the application URI and a **separate** test URI. Use your own Atlas cluster host and database-user credentials; placeholders below are examples, not working credentials:

```dotenv
MONGODB_URI=mongodb+srv://<db_user>:<db_password>@<cluster-host>/placetrack?retryWrites=true&w=majority&appName=PlaceTrack
MONGODB_URI_TEST=mongodb+srv://<db_user>:<db_password>@<cluster-host>/placetrack_test?retryWrites=true&w=majority&appName=PlaceTrack
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Replace the placeholder values locally. If a password contains URI-reserved characters, URL-encode it. Configure the Atlas network access list to allow connections from your development machine. Never publish real connection strings or commit `.env` files.

The test database name must end in `_test` or `-test`, and must be different from the application database. The automated test safety guard validates this before clearing test collections. **Tests clear collections in the configured test database.** Do not point `MONGODB_URI_TEST` at data you need to preserve.

In `client/.env`, set:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Only the API base URL belongs in the client environment. Do not put database credentials or other secrets in `client/.env` or any `VITE_` variable.

## Run PlaceTrack locally

Open two separate terminals from the project root.

**Backend terminal:**

```powershell
cd server
npm run dev
```

The API connects to the database specified by `MONGODB_URI` and listens on port `5000` by default.

**Frontend terminal:**

```powershell
cd client
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The backend's `CLIENT_ORIGIN` must match the browser origin. For a production frontend build, run `npm run build` in `client`; this creates the Vite output in `client/dist`.

## API reference

All endpoints are under `/api`. The service is local and does not currently require authentication.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API health response. |
| `GET` | `/api/drives` | List drives with optional search, filtering, and sorting. |
| `POST` | `/api/drives` | Create a placement drive. |
| `GET` | `/api/drives/:id` | Retrieve one drive, including eligibility and deadline status. |
| `PUT` | `/api/drives/:id` | Update supported drive fields and/or application status. |
| `DELETE` | `/api/drives/:id` | Delete a drive. |
| `PATCH` | `/api/drives/:id/rounds/:roundId` | Update supported fields on one selection round. |
| `GET` | `/api/profile` | Retrieve the single student profile; `data` is `null` before one exists. |
| `PUT` | `/api/profile` | Create or partially update the profile. |
| `GET` | `/api/stats` | Retrieve dashboard statistics. |

### Drive list query parameters

`GET /api/drives` supports:

| Parameter | Accepted values / behavior |
|---|---|
| `search` | Searches company name and job role; maximum 200 characters. |
| `status` | `Not Registered`, `Registered`, `In Progress`, `Selected`, `Rejected`, or `Withdrawn`. |
| `eligibility` | `eligible`, `ineligible`, or `profile-incomplete`. |
| `deadlineStatus` | `Open`, `Closing Soon`, or `Closed`. |
| `sort` | `deadline`, `ctc`, or `recent`. Deadline sorting places active deadlines before closed ones. |

Filter and sort values are validated. Invalid values return HTTP 400. Search input is escaped before it is used as a regular expression.

### Drive fields

Drive requests use the schema's field names: `companyName`, `jobRole`, `ctc`, `jobLocation`, `employmentType`, `minimumCgpa`, `eligibleBranches`, `maxActiveBacklogs`, `registrationDeadline`, `driveDate`, `registrationLink`, `jobDescription`, `applicationStatus`, `selectionRounds`, and `additionalNotes`.

Supported `employmentType` values are `Full-time`, `Internship`, `Internship + PPO`, and `Contract`. Registration links, when provided, must use HTTP or HTTPS. Each selection round can include `name`, `scheduledDate`, `notes`, and `result`. API responses include a `success` flag and usually a `data` value; drive list responses also include `count`. Errors use `success: false` with a readable `message`.

For safe endpoint examples, request bodies, response expectations, and isolated test setup, see [docs/TESTING.md](docs/TESTING.md).

## Eligibility and recruitment progress

### Eligibility rules

The backend compares the saved student profile with each drive:

- The profile must have a student name, academic branch, CGPA, active backlog count, and graduation year; otherwise the result is **Profile Incomplete**.
- The student's branch must match one of `eligibleBranches`, ignoring case and trimming surrounding whitespace. An entry of `ALL` (also case-insensitive and trimmed) accepts every branch.
- The student's CGPA must be greater than or equal to `minimumCgpa`.
- Active backlogs must be less than or equal to `maxActiveBacklogs`.
- Failing one or more requirements produces an ineligible result with explanatory reasons.

The boundary values are inclusive: a CGPA equal to the minimum and backlogs equal to the maximum remain eligible. Zero CGPA and zero backlogs are valid values; whether they meet a particular drive's requirement depends on that drive.

### Application and selection rounds

Application status is stored per drive. Supported values are `Not Registered`, `Registered`, `In Progress`, `Selected`, `Rejected`, and `Withdrawn`. Recruitment rounds use `Pending`, `Cleared`, `Failed`, or `Skipped`, and may include a scheduled date and notes.

Round updates keep application status aligned with round results. A failed round can set the application to `Rejected`, and clearing a round can move it to `In Progress`. Clearing all rounds **does not** automatically set the application to `Selected`; selection represents company confirmation. Drive responses include a `__v` revision. Supplying the current revision when updating enables stale-update protection; a stale revision returns HTTP 409.

Date-only registration deadlines are normalized to the end of that day in IST. Drive dates cannot precede registration deadlines. Frontend date displays use IST.

## Testing

The backend test suite uses Jest and Supertest against the isolated database configured by `MONGODB_URI_TEST`:

```powershell
cd server
npm test
```

**Recorded result:** 66 tests passed across 4 suites, with zero failures (27.11 seconds, developer-reported result). The suites cover API behavior, health/error handling, model validation, eligibility/date utilities, status transitions, and database safety checks.

The frontend provides lint and production-build scripts:

```powershell
cd client
npm run lint
npm run build
```

There is currently no automated frontend test runner. For testing objectives, coverage details, Postman instructions, manual checks, and attribution of verification, see [docs/TESTING.md](docs/TESTING.md).

## Screenshots

The following captures show PlaceTrack's current desktop and mobile experience.

### Dashboard

Review placement statistics and the upcoming actions that need attention.

![PlaceTrack dashboard with placement statistics and upcoming actions](docs/screenshots/dashboard.png)

### Placement Drives

Browse placement opportunities, compare eligibility and deadlines, and search or filter the drive list.

![Placement Drives page with searchable placement opportunity cards](docs/screenshots/placement-drives.png)

### Add a Drive

Enter drive requirements, registration details, and recruitment rounds in the drive form.

![Add Drive form](docs/screenshots/add-drive.png)

### Recruitment Round Tracker

Follow each selection stage, its current result, and any scheduled round details.

![Recruitment round tracker](docs/screenshots/round-tracker.png)

### Student Profile

Manage academic details and review profile completion and personalized eligibility.

![Student Profile page](docs/screenshots/student-profile.png)

### Mobile View

The responsive layout adapts the PlaceTrack workspace for a narrow screen.

<p align="center">
  <img src="docs/screenshots/mobile-view.png" alt="PlaceTrack responsive mobile view" width="360" />
</p>

The existing Code0 review evidence is retained in [`docs/screenshots/`](docs/screenshots/) and documented in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md). Avoid sharing screenshots that expose credentials, private student information, or restricted registration links.

## Code0 and AI-assisted development

Code0 was used for three **read-only** reviews covering backend behavior, drive management, and student profile/eligibility. The Code0 reviews did not modify project files. Their findings were independently checked against the implementation; confirmed issues were addressed separately, while suggestions outside the single-user project scope were deferred.

GitHub Copilot Agent was used as a separate assistant for source inspection, implementation, and technical verification. The final backend test result was executed and recorded by the developer. The review prompts, findings, decisions, evidence links, and development history are in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md). Testing evidence and its attribution are in [docs/TESTING.md](docs/TESTING.md).

## Known limitations and possible future work

- **Single user, no authentication:** intentional for the current local application scope; it is not a multi-user hosted service.
- **No automated frontend/browser suite:** frontend workflows require manual verification; adding repeatable browser tests would improve regression coverage.
- **Profile multi-tab concurrency:** advanced concurrent profile-edit protection is deferred.
- **Drive retry idempotency:** duplicate-click submission protection exists, but network-retry idempotency for a lost response is not implemented.
- **MongoDB Atlas access:** connectivity depends on the configured network access list and the machine's network.

Potential future enhancements, subject to project scope, include automated browser-level tests, stronger concurrency controls, retry-safe mutation semantics, and authentication if PlaceTrack evolves beyond a local single-user tool.
