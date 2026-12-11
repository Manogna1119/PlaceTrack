# AI-Assisted Development Log

This document records three read-only Code0 reviews conducted during the development of PlaceTrack. Code0 provided technical findings and recommendations, while GitHub Copilot Agent was used separately for source inspection, implementation and technical testing.

## Activity 1 — Code0 backend review and independent verification

### Development task

Review the backend implementation, API controllers, database models, business logic, validation, security and automated test coverage.

### Review prompt and evidence

The original review request and Code0's analysis are recorded in the following screenshots:

- [`code0_backend_review_1.png`](./screenshots/code0_backend_review_1.png)
- [`code0_backend_review_2.png`](./screenshots/code0_backend_review_2.png)
- [`code0_backend_review_3.png`](./screenshots/code0_backend_review_3.png)
- [`code0_backend_review_4.png`](./screenshots/code0_backend_review_4.png)
- [`code0_backend_review_5.png`](./screenshots/code0_backend_review_5.png)
- [`code0_backend_review_6.png`](./screenshots/code0_backend_review_6.png)
- [`code0_backend_review_7.png`](./screenshots/code0_backend_review_7.png)

The screenshots show a review-only request and a final Code0 summary stating that no files were modified. One capture also shows an initial Copilot CLI unavailable message. No implementation or subsequent test execution is attributed to Code0.

### Findings checked against the source

The following findings were evaluated through separate source inspection and implementation using GitHub Copilot Agent.

| Code0 finding | Verification and action |
| --- | --- |
| Round results can leave application status stale or contradictory. | Confirmed in the round handler. Round updates now derive status from all round results, handle reversals, preserve explicit `Selected`/`Withdrawn` statuses, and never infer `Selected` from cleared rounds. |
| Drive updates can bypass registration-deadline/drive-date validation. | Confirmed: the update route used `findByIdAndUpdate`, which bypassed the document validation hook. It now loads, updates and saves the document so cross-field validation runs. |
| Deadline status and deadline filtering have boundary inconsistencies. | The specific claimed `$lt`/three-day mismatch was not present. However, exact expiration was incorrectly labelled “Closing Soon.” The implementation now uses a shared filter definition and captured time. Deadlines at or before that time are “Closed,” while the exact three-day boundary remains “Closing Soon.” |
| Filter values are not validated and malformed search regex can fail. | Confirmed. Invalid enum filters now return HTTP 400. Search input is validated, length-limited and regex-escaped. |
| Automated-test setup could delete application data. | Confirmed. Cleanup now requires an explicit test database name, refuses the configured application database, verifies the connected database before cleanup and disconnects even if cleanup fails. |
| Round and deadline edge-case tests are missing. | Confirmed in part. Additional coverage includes round-result reversals, invalid round data, explicit selection preservation and deadline boundaries. |
| Eligibility boundary behavior may need changes. | No corresponding defect was identified during this review. Existing inclusive CGPA and backlog thresholds were retained. |

### Suggestions intentionally deferred

- **Authentication and authorization:** Outside the scope of the local, single-user application.
- **Least-privilege database credentials:** External MongoDB Atlas configuration rather than a repository-level change.
- **Identity and ownership controls:** Dependent on the deferred authentication and multi-user architecture.
- **Eligibility changes:** No implementation change was justified by the findings at this stage.

### Verification

GitHub Copilot Agent reported the following results after implementing the accepted changes:

- **4 test suites passed; 40 tests passed; 0 snapshots; exit code 0.**
- Tests used the isolated `placetrack_test` database.
- API integration tests were executed through Supertest.
- Database safety guards verified the connected database before cleanup.
- No application database was used by the automated test setup.

The developer subsequently executed the complete final backend suite and confirmed 66 passing tests.

**Associated commit:** `47480c0` — feat: complete backend APIs, testing, Code0 review and React setup.

---

## Activity 2 — Code0 drive management review and independent verification

### Development task

Review the Phase 7.4 placement drive management implementation, focusing on creation, editing, deletion, recruitment rounds, search, filtering, validation and data integrity.

### Prompt given to Code0

> Perform a read-only review of PlaceTrack's Phase 7.4 implementation.
>
> Review DriveFormDrawer.jsx, DeleteDriveDialog.jsx, PlacementDrivesPage.jsx and their integration with the backend Drive model and controllers.
>
> Check:
> - Frontend and backend validation consistency.
> - Preservation of existing recruitment round data.
> - IST date and timestamp handling.
> - Duplicate submissions and concurrent mutations.
> - Search, filtering and sorting accuracy.
> - Accessibility and error handling.
> - Potential data loss or edge cases.
>
> Provide specific findings with file names, line references, severity and suggested fixes.
>
> Distinguish confirmed bugs from optional improvements. Do not modify any files.

### Review evidence

- [`code0_backend_review_8.png`](./screenshots/code0_backend_review_8.png)
- [`code0_backend_review_9.png`](./screenshots/code0_backend_review_9.png)
- [`code0_backend_review_10.png`](./screenshots/code0_backend_review_10.png)
- [`code0_backend_review_11.png`](./screenshots/code0_backend_review_11.png)

These screenshots document the original prompt, source inspection and final Code0 findings. The original filenames have been retained despite belonging to the drive management review.

### Findings checked against the source

The following findings were evaluated and addressed separately using GitHub Copilot Agent. Line references correspond to the source at the time of the Code0 review.

| Code0 finding | Verification and action |
| --- | --- |
| Concurrent drive edits can overwrite recruitment round changes. **High severity.** `DriveFormDrawer.jsx:211–244`, `driveController.js:198–218`. | Confirmed. Revision-aware optimistic concurrency using `__v` was implemented. Stale revision-aware updates return HTTP 409 instead of overwriting newer data. |
| Editing selection rounds through PUT does not recompute application status. **High severity.** `driveController.js:198–218`. | Confirmed. Shared status reconciliation was implemented for PUT and PATCH operations. Explicit Selected and Withdrawn statuses remain preserved. |
| Retrying POST requests can create duplicate drives. **Medium severity.** `PlacementDrivesPage.jsx:256–290`, `driveRoutes.js:11–18`. | Existing submission locks and disabled controls were verified. Network-level retry idempotency remains deferred. |
| Failure of an auxiliary count request can hide valid filtered results. **Medium severity.** `PlacementDrivesPage.jsx:109–112`. | Confirmed. Filtered drive results and auxiliary count requests are now handled independently. |
| Keyboard focus is not restored reliably after deletion. **Low severity.** `DeleteDriveDialog.jsx:17–22`. | Focus restoration was improved so keyboard users can continue interacting with a surviving drive or stable control. |
| Discard confirmation does not reliably restore focus. **Low severity.** `DriveFormDrawer.jsx:327–332, 1005–1029`. | Focus restoration was improved when returning to the form. |
| Registration URL validation could be strengthened. | Frontend and backend validation were updated to accept HTTP and HTTPS registration URLs. |
| Deadline sorting places expired drives before active opportunities. | Addressed subsequently during Phase 7.6. Active deadlines are prioritized and closed deadlines appear last. |

### Suggestions intentionally deferred

- **Network-level POST idempotency:** Existing submission locks prevent ordinary repeated clicks but do not guarantee protection against retries after a lost network response.
- **Mandatory revision fields for every API caller:** Requests without `__v` remain supported for compatibility. Stale-revision protection requires the revision to be supplied.
- **Additional search and filter changes:** No further search or filter accuracy defect was established during the review.

### Verification

GitHub Copilot Agent reported the following results:

- **4 test suites passed; 58 tests passed; 0 failures.**
- Frontend lint and production build passed.
- A stale revision-aware update returned HTTP 409.
- Newer recruitment round data remained preserved.
- Filtered results remained visible during an auxiliary count request failure.
- Invalid FTP registration URLs were rejected, while HTTPS URLs were accepted.
- Temporary records were removed from the isolated test database.

These are agent-reported technical verification results rather than personally executed browser automation.

The developer subsequently performed manual application workflow checks and executed the final backend suite containing 66 passing tests.

**Associated commits:**

- `5286d7b` — feat: add drive management and resolve Code0 review findings.
- `98d5768` — fix: ALL-branch eligibility, deadline sorting and UI polish.

---

## Activity 3 — Code0 student profile review and independent verification

### Development task

Review the Phase 7.5 student profile and eligibility implementation, focusing on profile validation, partial saves, eligibility accuracy, asynchronous operations and navigation protection.

### Prompt given to Code0

> Perform a read-only review of PlaceTrack's Phase 7.5 Student Profile and Eligibility implementation.
>
> Review StudentProfilePage.jsx, App.jsx, AppShell.jsx and their integration with the backend Profile model, profile controller and eligibility utilities.
>
> Check:
> - Partial profile saves and empty fields.
> - CGPA and backlog values of zero.
> - Branch suggestions and case-insensitive matching.
> - Frontend and backend validation consistency.
> - Eligibility accuracy and dashboard synchronization.
> - Unsaved-change protection.
> - Stale API responses and concurrent saves.
> - Accessibility and responsive design.
>
> Identify specific issues with file names, line references, severity and suggested fixes.
>
> Distinguish confirmed bugs from optional improvements. Do not modify any files.

### Review evidence

- [`code0_backend_review_12.png`](./screenshots/code0_backend_review_12.png)
- [`code0_backend_review_13.png`](./screenshots/code0_backend_review_13.png)
- [`code0_backend_review_14.png`](./screenshots/code0_backend_review_14.png)
- [`code0_backend_review_15.png`](./screenshots/code0_backend_review_15.png)

The screenshots document Code0's source inspection, confirmed findings, optional recommendations and original review prompt.

### Findings checked against the source

The following findings were evaluated and addressed separately using GitHub Copilot Agent.

| Code0 finding | Verification and action |
| --- | --- |
| Discarding navigation during an active save can still persist profile changes. **Medium severity.** `AppShell.jsx:38–53`, `StudentProfilePage.jsx:334–351`. | Confirmed. Navigation and discard actions are now blocked while a profile save is in progress. |
| Concurrent saves lack request sequencing or optimistic concurrency. **Medium severity.** `StudentProfilePage.jsx:315–351`, `profileController.js:42–50`. | A synchronous submission lock and edit-version checks were implemented to reduce overlapping submissions and stale-response risks. |
| Empty text fields can clear existing saved profile values. **Low to medium severity.** `StudentProfilePage.jsx:89–103, 315–351`, `profileController.js:13–38`. | Intentional field clearing was retained. Interface instructions were clarified and regression assertions were added to verify clearing behavior. |
| Saving state should be separated from unsaved-change state. | Saving and dirty-state handling were improved to prevent misleading discard behavior. |
| A synchronous submit lock could prevent duplicate submissions before React rerenders. | Implemented a synchronous submission guard. |
| Zero CGPA and zero backlogs require correct handling. | Code0 confirmed that existing behavior was correct. It was preserved. |
| Branch matching should be trimmed and case-insensitive. | Code0 confirmed that the existing eligibility utility handled this correctly. |
| Successful profile saves should refresh drive eligibility and dashboard statistics. | Code0 confirmed that refresh integration already existed. Subsequent agent testing checked that the behavior remained functional. |

### Suggestions intentionally deferred

- **Advanced multi-tab concurrency:** Backend profile revision checks were deferred for the local, single-user application.
- **Router-specific navigation protection:** Not introduced because the application uses state-based navigation.
- **Automated frontend testing:** Additional automated end-to-end UI coverage remains a future improvement.

### Verification

GitHub Copilot Agent reported the following results:

- **4 test suites passed; 60 tests passed; 0 failures.**
- Frontend lint and production build passed.
- Navigation was blocked during a delayed profile save.
- A forced duplicate submission produced only one PUT request.
- Simulated save failure and subsequent retry were checked.
- Partial saves, zero values, field clearing and eligibility boundaries were checked.
- Dashboard synchronization was verified through browser testing.
- Temporary test records were removed from the isolated test database.

The edit-version guard was inspected in the source, but a forced programmatic edit during an active request was not separately exercised.

The developer subsequently performed manual profile checks and executed the final backend test suite.

**Associated commit:** `f707e47` — feat: implement student profile and eligibility integration.

---

## Final developer verification

The developer personally executed the following command from the `server/` directory:

```bash
npm test
```

The recorded result was:

```text
Test Suites: 4 passed, 4 total
Tests:       66 passed, 66 total
Snapshots:   0 total
Time:        27.11 s
Ran all test suites.
```

The developer also executed the following read-only API request:

```bash
curl.exe http://localhost:5000/api/stats
```

The endpoint returned a successful statistics response, confirming that the application could access MongoDB Atlas after connectivity was restored.

Additional testing procedures, manual checks, agent-reported browser verification and known limitations are documented in [`TESTING.md`](./TESTING.md).

**Testing documentation commit:** `d9832a6`.

---

## Overall AI-assisted development experience

Code0 was used for three read-only code reviews covering backend implementation, drive management and student profile functionality.

Its contributions included identifying potential data-loss risks, inconsistent application status transitions, validation gaps, accessibility issues and asynchronous save problems.

GitHub Copilot Agent was used separately to inspect the recommendations, implement accepted changes and conduct technical testing. Recommendations outside the project's intended scope were deferred rather than implemented automatically.

The final developer-executed backend test suite recorded 66 passing tests across four suites.

PlaceTrack remains a local, single-user MERN application. Authentication, advanced multi-user concurrency, network-level POST idempotency and automated frontend testing remain acknowledged limitations.