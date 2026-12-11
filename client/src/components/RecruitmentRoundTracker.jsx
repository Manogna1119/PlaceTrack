import { formatIstDateTime } from "../utils/date";

const ROUND_RESULTS = ["Pending", "Cleared", "Failed", "Skipped"];

function RecruitmentRoundTracker({
  driveId,
  rounds,
  isUpdating,
  onResultChange,
}) {
  const headingId = `round-tracker-${driveId}`;

  return (
    <section
      className="round-tracker"
      aria-labelledby={headingId}
      aria-busy={isUpdating}
    >
      <div className="round-tracker__heading">
        <div>
          <p className="drive-section__eyebrow">Recruitment journey</p>
          <h3 id={headingId}>Selection rounds</h3>
        </div>
        {isUpdating ? (
          <span className="round-tracker__saving" role="status">
            Saving
          </span>
        ) : null}
      </div>

      {rounds.length > 0 ? (
        <>
          <p className="round-tracker__hint">
            Update results as they are confirmed by the company.
          </p>
          <ol className="round-timeline">
            {rounds.map((round, index) => (
              <li
                className={`round-timeline__step round-timeline__step--${round.result.toLowerCase()}`}
                key={round._id}
              >
                <span className="round-timeline__marker" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="round-timeline__content">
                  <div className="round-timeline__title">
                    <h4>{round.name}</h4>
                    <span
                      className={`round-result round-result--${round.result.toLowerCase()}`}
                    >
                      {round.result}
                    </span>
                  </div>
                  {round.scheduledDate ? (
                    <time
                      className="round-timeline__date"
                      dateTime={round.scheduledDate}
                    >
                      {formatIstDateTime(round.scheduledDate)} IST
                    </time>
                  ) : null}
                  {round.notes ? (
                    <p className="round-timeline__notes">{round.notes}</p>
                  ) : null}
                  <div
                    className="round-result-options"
                    role="group"
                    aria-label={`Set result for ${round.name}`}
                  >
                    {ROUND_RESULTS.map((result) => (
                      <button
                        className={`round-result-option${round.result === result ? " round-result-option--active" : ""}`}
                        type="button"
                        key={result}
                        aria-pressed={round.result === result}
                        aria-label={`${result} for ${round.name}`}
                        disabled={isUpdating}
                        onClick={() => onResultChange(round, result)}
                      >
                        {result}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="round-tracker__empty">
          Selection rounds have not been added for this drive.
        </p>
      )}
    </section>
  );
}

export default RecruitmentRoundTracker;
