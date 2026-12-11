# Backend Testing

## Requirements and database safety

- Install the server dependencies with `npm install` in `server/`.
- Configure `MONGODB_URI_TEST` for the isolated `placetrack_test` database.
- If `MONGODB_URI` is configured, it must target a different database name.

Jest checks the test URI and connected database before clearing collections. Never point `MONGODB_URI_TEST` at application or production data.

## Run automated tests

From `server/`, run:

```sh
npm test
```

**Verified 2026-12-11:** 4 test suites passed, 58 tests passed, 0 failed. The suite includes API integration tests against `placetrack_test`.

## Postman smoke testing

Run the API against the isolated test database, not the application database. From `server/`, start a server process with its Mongo URI explicitly set from the guarded test URI:

```sh
node -e "require('dotenv').config({quiet:true}); const {assertSafeTestDatabase}=require('./tests/helpers/testDatabaseSafety'); assertSafeTestDatabase(process.env.MONGODB_URI_TEST); process.env.MONGODB_URI=process.env.MONGODB_URI_TEST; require('./server.js')"
```

This uses the local `.env` values without printing dotenv's injection notice, validates the test database name, and overrides `MONGODB_URI` only for this process. Do not paste credentials into a Postman collection or commit them.

In Postman, set an environment variable `baseUrl` to `http://localhost:5000` (or the configured `PORT`) and send requests in this order:

1. **Health — `GET {{baseUrl}}/api/health`**

   Expected `200`:

   ```json
   { "success": true, "message": "PlaceTrack API is running" }
   ```

2. **Create a drive — `POST {{baseUrl}}/api/drives`**

   Set `Content-Type: application/json`. Use the actual drive fields:

   ```json
   {
     "companyName": "Postman Smoke Test",
     "jobRole": "Software Engineer",
     "ctc": 8,
     "jobLocation": "Bengaluru",
     "employmentType": "Full-time",
     "minimumCgpa": 7,
     "eligibleBranches": ["CSE", "IT"],
     "maxActiveBacklogs": 1,
     "registrationDeadline": "2030-01-15",
     "driveDate": "2030-01-20T09:00:00+05:30",
     "applicationStatus": "Not Registered",
     "selectionRounds": [{ "name": "Technical interview" }]
   }
   ```

   Expected `201`, with `{ "success": true, "message": "Placement drive created successfully", "data": { ... } }`. Save `data._id` as `driveId` and `data.selectionRounds[0]._id` as `roundId`. The date-only registration deadline is returned/stored as `2030-01-15T18:29:59.999Z` (end of day IST); explicit timestamps and offsets are retained as instants.

3. **Read and update — `GET {{baseUrl}}/api/drives`, `GET {{baseUrl}}/api/drives/{{driveId}}`, then `PUT {{baseUrl}}/api/drives/{{driveId}}` with `{"__v":0,"ctc":9}`**

   The list response is `{ "success": true, "count": n, "data": [...] }`; the single-drive response is `{ "success": true, "data": {...} }`. Use the drive's current `__v` from `data` in updates. A successful update returns `200` with the updated `data` and incremented revision; a stale supplied revision returns `409` without overwriting newer changes. For compatibility, older callers may omit `__v`, but they do not get stale-source detection.

4. **Update a round — `PATCH {{baseUrl}}/api/drives/{{driveId}}/rounds/{{roundId}}`**

   Send `{"__v":1,"result":"Cleared"}` using the latest revision. Expected `200` with `data.applicationStatus` equal to `"In Progress"` and an incremented `__v`, never automatically `"Selected"`. `"Selected"` remains an explicit company-confirmed status. Use the latest returned revision for every following update.

5. **Profile and statistics — `PUT {{baseUrl}}/api/profile`, `GET {{baseUrl}}/api/profile`, `GET {{baseUrl}}/api/stats`**

   Example profile update body:

   ```json
   {
     "studentName": "Postman Student",
     "academicBranch": "CSE",
     "cgpa": 8,
     "activeBacklogs": 0,
     "graduationYear": 2027
   }
   ```

   A successful profile update returns `200` with a success message and `data`. Statistics returns `200` with `success: true` and a `data` object containing `totalDrives`, `eligibleDrives`, `upcomingDrives`, `registeredDrives`, `applicationsInProgress`, `selectedApplications`, `rejectedApplications`, and `upcomingRegistrationDeadlines`.

6. **Clean up — `DELETE {{baseUrl}}/api/drives/{{driveId}}`**

   Expected `200` with `{ "success": true, "message": "Placement drive deleted successfully" }`.

Invalid filters, invalid field values, malformed JSON, and a drive date earlier than the registration deadline return `400` with `{ "success": false, "message": "..." }`. Unhandled server errors return `500` with `{ "success": false, "message": "Internal server error" }`; internal details are logged server-side, not returned in the response.

## Final isolated API smoke test

On 2026-12-11, a temporary local HTTP server connected only to `placetrack_test`. All 13 requests passed: health, date-only drive creation and IST normalization, list/search, get by ID, drive update, round update, empty-update rejection, invalid-filter rejection, malformed-JSON rejection, profile read, statistics read, drive deletion, and verification that the deleted drive returns `404`. The smoke drive was removed through the API. No application database was used.

Additional verification on 2026-12-11 used only temporary records in `placetrack_test`: a round update with the current `__v` returned `200` and `"In Progress"`; a subsequent full update with the stale revision returned `409` and preserved the company and round result. The browser rejected an FTP registration URL and accepted an HTTPS URL. When only the auxiliary total-count request was failed, the filtered drive remained visible with its result count and an explanatory toast. All temporary drives were deleted; the database had zero drives and no profile afterward.
