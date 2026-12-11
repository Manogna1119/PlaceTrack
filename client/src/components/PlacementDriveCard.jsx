import Button from "./Button";
import Icon from "./Icon";
import RecruitmentRoundTracker from "./RecruitmentRoundTracker";
import { formatIstDateTime, parseDateTime } from "../utils/date";

const NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

function getCompanyMonogram(companyName) {
  const initials = companyName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
  return initials || "PT";
}

function getCountdown(deadline, deadlineStatus, now) {
  if (deadlineStatus === "Closed") {
    return "Registration closed";
  }
  if (now === null) {
    return "Checking countdown";
  }

  const deadlineTime = parseDateTime(deadline);
  if (deadlineTime === null) {
    return "Deadline unavailable";
  }

  const remaining = deadlineTime - now;
  if (remaining <= 0) {
    return "Registration closed";
  }

  const remainingMinutes = Math.ceil(remaining / 60_000);
  const days = Math.floor(remainingMinutes / (24 * 60));
  const hours = Math.floor((remainingMinutes % (24 * 60)) / 60);
  const minutes = remainingMinutes % 60;
  const parts = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

  return `${parts.join(" ")} remaining`;
}

function getApplicationStatusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function PlacementDriveCard({
  drive,
  now,
  isUpdating,
  onMarkRegistered,
  onEdit,
  onDelete,
  onRoundResultChange,
}) {
  const deadlineTime = parseDateTime(drive.registrationDeadline);
  const localDeadlinePassed =
    now !== null && deadlineTime !== null && deadlineTime <= now;
  const deadlineStatus =
    drive.deadlineStatus === "Closed" || localDeadlinePassed
      ? "Closed"
      : drive.deadlineStatus;
  const eligibility = drive.eligibility;
  const eligibilityClass = !eligibility.complete
    ? "incomplete"
    : eligibility.eligible
      ? "eligible"
      : "ineligible";
  const canRegister =
    eligibility.complete &&
    eligibility.eligible &&
    deadlineStatus !== "Closed" &&
    drive.applicationStatus === "Not Registered";
  const registrationReason = !eligibility.complete
    ? "Complete your profile to check eligibility before registering."
    : !eligibility.eligible
      ? "Your profile does not meet all of this drive’s eligibility requirements."
      : deadlineStatus === "Closed"
        ? "The registration deadline has passed."
        : "";
  const countdown = getCountdown(
    drive.registrationDeadline,
    deadlineStatus,
    now
  );

  return (
    <article
      className="drive-card"
      aria-labelledby={`drive-title-${drive._id}`}
      aria-busy={isUpdating}
      data-drive-id={drive._id}
    >
      <header className="drive-card__header">
        <div className="drive-company">
          <span className="drive-company__monogram" aria-hidden="true">
            {getCompanyMonogram(drive.companyName)}
          </span>
          <div className="drive-company__identity">
            <p className="drive-company__name">{drive.companyName}</p>
            <span className="drive-company__type">{drive.employmentType}</span>
          </div>
        </div>
        <div className="drive-card__header-actions">
          <span
            className={`application-status application-status--${getApplicationStatusClass(drive.applicationStatus)}`}
          >
            {drive.applicationStatus}
          </span>
          <button
            className="drive-manage-button"
            type="button"
            aria-label={`Edit ${drive.companyName} drive`}
            disabled={isUpdating}
            onClick={() => onEdit(drive)}
          >
            <Icon name="edit" />
          </button>
          <button
            className="drive-manage-button drive-manage-button--danger"
            type="button"
            aria-label={`Delete ${drive.companyName} drive`}
            disabled={isUpdating}
            onClick={() => onDelete(drive)}
          >
            <Icon name="trash" />
          </button>
        </div>
      </header>

      <div className="drive-card__role">
        <div>
          <h2 id={`drive-title-${drive._id}`}>{drive.jobRole}</h2>
          <p>{drive.jobLocation}</p>
        </div>
        <p className="drive-card__ctc">
          <span>CTC</span>
          <strong>{NUMBER_FORMATTER.format(drive.ctc)}</strong>
        </p>
      </div>

      <div className="drive-date-strip">
        <div>
          <span className="drive-section__eyebrow">Placement date</span>
          <time dateTime={drive.driveDate}>
            {formatIstDateTime(drive.driveDate)} IST
          </time>
        </div>
        <div
          className={`drive-deadline-status drive-deadline-status--${deadlineStatus.toLowerCase().replace(/\s+/g, "-")}`}
        >
          {deadlineStatus}
        </div>
      </div>

      <section
        className={`drive-eligibility drive-eligibility--${eligibilityClass}`}
        aria-labelledby={`eligibility-title-${drive._id}`}
      >
        <div className="drive-eligibility__heading">
          <span
            className={`eligibility-badge eligibility-badge--${eligibilityClass}`}
          >
            {!eligibility.complete
              ? "Profile incomplete"
              : eligibility.eligible
                ? "Eligible"
                : "Not eligible"}
          </span>
          <h3 id={`eligibility-title-${drive._id}`}>Eligibility</h3>
        </div>
        <ul className="eligibility-requirements">
          <li>Minimum CGPA: {NUMBER_FORMATTER.format(drive.minimumCgpa)} / 10</li>
          <li>Eligible branches: {drive.eligibleBranches.join(", ")}</li>
          <li>Maximum active backlogs: {drive.maxActiveBacklogs}</li>
        </ul>
        {eligibility.reasons.length > 0 ? (
          <ul className="eligibility-reasons" aria-label="Eligibility details">
            {eligibility.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : (
          <p className="eligibility-confirmation">
            Your profile meets this drive’s listed requirements.
          </p>
        )}
      </section>

      <section className="drive-deadline" aria-label="Registration deadline">
        <div className="drive-deadline__copy">
          <span className="drive-section__eyebrow">
            Registration deadline
          </span>
          <time dateTime={drive.registrationDeadline}>
            {formatIstDateTime(drive.registrationDeadline)} IST
          </time>
        </div>
        <span
          className={`drive-countdown${deadlineStatus === "Closed" ? " drive-countdown--closed" : ""}`}
          aria-label={countdown}
        >
          {countdown}
        </span>
      </section>

      <RecruitmentRoundTracker
        driveId={drive._id}
        rounds={drive.selectionRounds}
        isUpdating={isUpdating}
        onResultChange={onRoundResultChange}
      />

      {drive.applicationStatus === "Not Registered" ? (
        <footer className="drive-card__actions">
          <Button
            variant="primary"
            type="button"
            disabled={!canRegister || isUpdating}
            onClick={() => onMarkRegistered(drive)}
          >
            <Icon name="drives" />
            {isUpdating ? "Saving…" : "Mark as Registered"}
          </Button>
          {!canRegister ? (
            <span className="drive-card__action-hint">
              {registrationReason}
            </span>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}

export default PlacementDriveCard;
