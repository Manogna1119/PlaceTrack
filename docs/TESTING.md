# PlaceTrack Testing Guide

## Objectives and environment

PlaceTrack's checks cover the backend API and models, database isolation, eligibility and deadline rules, application and recruitment-round status transitions, and the frontend's principal workflows. The backend test suite uses Jest and Supertest. There is currently no automated frontend test runner.

The application and test databases are configured separately:

- `MONGODB_URI` points to the normal `placetrack` database.
- `MONGODB_URI_TEST` points to the isolated `placetrack_test` database.

Do not use the normal application URI for automated or temporary manual tests. The API is a local single-user application and does not currently require authentication.

## Automated backend tests

Run from the `server` directory:

```powershell
npm test
```

The script runs Jest serially (`jest --runInBand`). API tests use Supertest to exercise the Express app without requiring a separately running HTTP server. Shared setup is in `server/tests/setupTests.js`.

### Test database safety

Before connecting, the test setup validates `MONGODB_URI_TEST` with `server/tests/helpers/testDatabaseSafety.js`. The guard requires a test-marked database name (`_test` or `-test`), checks that it is distinct from the application database, and confirms that the connected database name is the expected test database. It does not silently substitute a local URI.

The setup clears collections in the configured test database before and after each suite, then closes the connection. This makes the test suites repeatable, but means the configured test database must contain only disposable test data. The real `placetrack` database is not a test target.

### Coverage grouped by functionality

The four suites are `api.test.js`, `health.test.js`, `modelValidation.test.js`, and `utility.test.js`.

- **Health and HTTP errors:** health response, unknown routes, malformed JSON, validation errors, and generic server errors that do not expose internal details.
- **Drive API and validation:** drive creation, retrieval, update and deletion; accepted fields and validation; invalid identifiers; search and filter parameters; eligibility and deadline enrichment; and stale revision conflicts.
- **Application and recruitment rounds:** registration and status transitions, round result updates, missing round handling, and ensuring cleared rounds do not automatically set an application to `Selected`.
- **Profile and statistics:** empty-profile response, partial profile updates, field validation (including zero CGPA and zero backlogs), and dashboard statistics.
- **Eligibility and dates:** case-insensitive, trimmed branch matching; `ALL` as a branch wildcard; CGPA/backlog boundaries; incomplete profiles; date-only deadline normalization to the end of the day in IST; deadline states and ordering; and the rule that a drive date cannot precede its registration deadline.
- **Database protection:** rejection of unsafe or non-test database targets.

### Recorded automated results

The result supplied for this phase was **4 suites passed, 66 tests passed, 0 failures, in 27.11 seconds**. This is recorded as the user-provided result, not as a timing measured during the documentation update.

An independent run during this phase used the configured Atlas test URI and produced:

```text
Test Suites: 4 passed, 4 total
Tests:       66 passed, 66 total
Time:        21.848 s (Jest estimated 27 s)
```

The measured time varies between runs. Both results are reported separately rather than presenting one run's timing as the other's.

## MongoDB connectivity incident during Phase 8

During Phase 8, Atlas connectivity was initially unavailable, and a connection attempt reported an IP-allowlist/network error. Earlier browser workflow checks were run against an isolated local `placetrack_test` database while Atlas was unavailable. A MongoDB driver metadata error was also seen during an earlier test attempt using that local URI.

After updating the MongoDB Atlas IP access list, both configured database connections (placetrack and placetrack_test) were successfully restored without changing the existing database URIs. The test database contained no remaining temporary records after cleanup. All 66 backend tests passed, and the normal application's statistics API returned a successful response. The earlier driver metadata error did not recur with Atlas. No application code was changed to restore connectivity.

## Postman API testing

These are instructions and source-based expected responses; they are **not evidence that a Postman collection was executed**. Use only a disposable `placetrack_test` database. Do not send sample profile or drive data to the normal `placetrack` application.

### Start a test-only API process

From `server` in PowerShell, select an unused port and start the server with the configured test URI in that process only:

```powershell
$env:PORT = "5001"
node -e "require('dotenv').config({quiet:true}); const {assertSafeTestDatabase}=require('./tests/helpers/testDatabaseSafety'); assertSafeTestDatabase(process.env.MONGODB_URI_TEST); process.env.MONGODB_URI=process.env.MONGODB_URI_TEST; require('./server.js')"
```

The safety check runs before the process assigns the test URI to `MONGODB_URI`. The URI is not sent to Postman. Set a Postman environment variable such as `baseUrl` to `http://localhost:5001`; use `Content-Type: application/json` for JSON bodies. There is no authentication header.

The documented routes are:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/drives` | List drives; accepts `search`, `status`, `eligibility`, `deadlineStatus`, and `sort` query parameters |
| `POST` | `/api/drives` | Create a drive |
| `GET` | `/api/drives/:id` | Retrieve one drive |
| `PUT` | `/api/drives/:id` | Update drive fields and/or application status |
| `DELETE` | `/api/drives/:id` | Delete a drive |
| `PATCH` | `/api/drives/:id/rounds/:roundId` | Update a recruitment round |
| `GET` | `/api/profile` | Retrieve the profile; returns `data: null` if none exists |
| `PUT` | `/api/profile` | Create or partially update the profile |
| `GET` | `/api/stats` | Retrieve dashboard statistics |

### Suggested request sequence

1. **Health:** `GET {{baseUrl}}/api/health`

   Expected: HTTP 200 with `{"success":true,"message":"PlaceTrack API is running"}`.

2. **Read the profile:** `GET {{baseUrl}}/api/profile`

   With no profile, expected: `{"success":true,"data":null}`.

3. **Create a disposable test profile:** `PUT {{baseUrl}}/api/profile`

   ```json
   {
     "studentName": "Postman Test Student",
     "academicBranch": "CSE",
     "cgpa": 8,
     "activeBacklogs": 0,
     "graduationYear": 2027
   }
   ```

   Expected: HTTP 200 with `success: true` and the saved profile in `data`. Profile updates are partial; zero CGPA and zero backlogs are valid.

4. **Create a disposable drive:** `POST {{baseUrl}}/api/drives`

   ```json
   {
     "companyName": "Postman Test Company",
     "jobRole": "Graduate Engineer",
     "ctc": 8,
     "jobLocation": "Bengaluru",
     "employmentType": "Full-time",
     "eligibleBranches": ["CSE"],
     "minimumCgpa": 7,
     "maxActiveBacklogs": 1,
     "registrationDeadline": "2030-01-15",
     "driveDate": "2030-01-20T09:00:00+05:30",
     "selectionRounds": [
       {
         "name": "Online Assessment",
         "result": "Pending",
         "notes": "",
         "scheduledDate": "2030-01-17T10:00:00+05:30"
       }
     ]
   }
   ```

   Expected: HTTP 201 and the created drive in `data`, including its generated `_id`, `__v`, and round `_id`. The date-only registration deadline is normalized to the end of that day in IST. The sample dates and recruitment details are synthetic examples only.

5. **List, search, filter and sort:**

   `GET {{baseUrl}}/api/drives?search=Postman&status=Not%20Registered&eligibility=eligible&deadlineStatus=Open&sort=deadline`

   Expected: HTTP 200 with `success: true`, a result count, and matching enriched drive records in `data`. Supported sort values are `deadline`, `ctc`, and `recent`. Filter values are validated; invalid values return HTTP 400.

6. **Retrieve the created drive:**

   `GET {{baseUrl}}/api/drives/{{driveId}}`

   Copy `driveId` and the round ID from the create response. Expected: HTTP 200 with the drive in `data`.

7. **Exercise an update and registration:**

   `PUT {{baseUrl}}/api/drives/{{driveId}}`

   ```json
   {
     "__v": 0,
     "applicationStatus": "Registered"
   }
   ```

   Use the current `__v` from the last response rather than assuming it is zero. Expected: HTTP 200, updated drive in `data`, and `applicationStatus: "Registered"`. Supplying `__v` enables stale-write detection; updates without it are accepted for compatibility but do not get that protection.

8. **Update a round:**

   `PATCH {{baseUrl}}/api/drives/{{driveId}}/rounds/{{roundId}}`

   ```json
   {
     "__v": 1,
     "result": "Cleared"
   }
   ```

   Replace `__v` with its current value. Round results are `Pending`, `Cleared`, `Failed`, and `Skipped`. A cleared round does not automatically make the application `Selected`; the company-confirmed status remains explicit.

9. **Read dashboard statistics:** `GET {{baseUrl}}/api/stats`

   Expected: HTTP 200 and `success: true` with a `data` object containing `totalDrives`, `eligibleDrives`, `upcomingDrives`, `registeredDrives`, `applicationsInProgress`, `selectedApplications`, `rejectedApplications`, and `upcomingRegistrationDeadlines`. Counts depend on the current test fixtures.

10. **Optional status and concurrency checks:** set `applicationStatus` to `Selected` only to simulate an explicit company confirmation. To verify stale-write handling, repeat an update with an older `__v`; expected: HTTP 409 and no overwrite of the newer drive or its recruitment rounds.

11. **Clean up:** delete the test drive with `DELETE {{baseUrl}}/api/drives/{{driveId}}` (expected HTTP 200 and success). There is no profile-delete endpoint. Keep Postman data confined to the test database; remove only the synthetic profile by an exact identifier if restoring the empty-profile state.

### Error response expectations

API errors use `{"success":false,"message":"..."}`. Invalid JSON, invalid filters, invalid identifiers, and validation failures return HTTP 400; missing resources return HTTP 404; stale revisions return HTTP 409. Unexpected server errors return a generic `Internal server error` message rather than internal details.

## Manual frontend testing

The frontend has no automated test suite. The following workflows are appropriate for a manual browser pass using the API process connected to `placetrack_test`:

- **Drives:** verify loading, empty and populated states; add, edit and delete; required-field and backend validation; preservation of round IDs, results, notes and scheduled dates during edits.
- **Profile:** verify an empty profile, partial saves, complete creation and editing, intentional field clearing, validation, zero CGPA/backlogs, duplicate-submit blocking, and unsaved-change protection.
- **Eligibility:** verify incomplete-profile messaging, branch matching (including case and whitespace), `ALL`, CGPA/backlog thresholds, and drive eligibility refresh after profile changes.
- **Applications and rounds:** mark a drive registered, update each supported round result, check the resulting application status, and confirm that clearing rounds never automatically selects an application.
- **Dashboard:** confirm greeting, statistics and “What needs attention” update after profile or drive changes.
- **Search and list controls:** check company/job-role search, status/eligibility/deadline filters, deadline/CTC/recent sorting, live result count, clearing filters, and the distinct empty-database and no-match states.
- **Dates:** check date-only deadline normalization, IST display/countdown, deadline boundaries, and rejection of a drive date earlier than its registration deadline.
- **Reliability:** check API offline/error states and recovery, duplicate submission protection, stale-edit HTTP 409 handling, and persistence after page refresh/server restart.
- **Responsive/accessibility:** inspect desktop, tablet and narrow mobile widths; check for horizontal overflow, clipped headings, keyboard operation, focus restoration, readable contrast and visible disabled reasons.

### Phase 8 browser evidence and attribution

The Phase 8 browser checks were agent-executed against disposable test data, not Postman. They covered profile and drive CRUD, eligibility and status transitions, rounds, dashboard synchronization, search/filters/sorting, deadline display, stale revisions, duplicate submissions, refresh/server-restart persistence, and offline recovery. At approximately 1440px, 768px and 390px viewport widths, no horizontal overflow was observed. Connected browser checks reported no console errors. Temporary records were removed; the configured Atlas test database was also verified to have zero drives and profiles after the automated run.

These are agent-reported checks, not user-confirmed manual results. The 27.11-second automated result above is user-provided; the 21.848-second result is the agent's independently run suite. No Postman execution or new screenshots were produced for this guide.
### User-performed manual verification

The developer manually completed the browser checklist covering drive creation, editing, deletion, application registration, recruitment round updates, dashboard statistics, search, filtering, sorting, student profile management and eligibility. These checks are recorded separately from the agent-executed browser tests.
## Known limitations

- Frontend workflows are not covered by an automated browser test suite; browser results above are manual agent observations.
- Postman requests in this document are reproducible instructions, not recorded Postman execution evidence.
- MongoDB Atlas connectivity depends on network availability and IP access-list configuration. Changes to the public IP address may require updating the Atlas access list.
- There is no profile deletion endpoint; use only a disposable test database for profile creation during manual testing.
- The cause of the temporary Phase 8 Atlas connectivity interruption was not established, although connectivity later succeeded with the configured URIs.
