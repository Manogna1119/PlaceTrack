import { useCallback, useEffect, useRef, useState } from "react";
import apiClient, {
  DASHBOARD_DATA_CHANGED_EVENT,
  getApiErrorMessage,
} from "../api/api";
import {
  formatIstDate,
  formatIstDateTime,
  parseDateTime,
} from "../utils/date";
import Button from "./Button";
import Icon from "./Icon";
import PathIllustration from "./PathIllustration";
import StatisticCard from "./StatisticCard";

const STAT_FIELDS = [
  "totalDrives",
  "eligibleDrives",
  "upcomingDrives",
  "registeredDrives",
  "applicationsInProgress",
  "selectedApplications",
  "rejectedApplications",
  "upcomingRegistrationDeadlines",
];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const IST_DATE_PARTS_FORMATTER = new Intl.DateTimeFormat("en", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "Asia/Kolkata",
  year: "numeric",
});

function getIstDateKey(timestamp) {
  const parts = IST_DATE_PARTS_FORMATTER.formatToParts(new Date(timestamp));
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function getIstDateKeyOffset(dateKey, offset) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset));
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getAttentionData(drives, now) {
  const todayKey = getIstDateKey(now);
  const tomorrowKey = getIstDateKeyOffset(todayKey, 1);
  const deadlines = drives
    .filter((drive) => {
      const deadline = parseDateTime(drive.registrationDeadline);
      return (
        drive.applicationStatus === "Not Registered" &&
        deadline !== null &&
        deadline > now &&
        deadline <= now + THREE_DAYS_MS
      );
    })
    .map((drive) => ({
      id: drive._id,
      title: drive.companyName,
      detail: `${drive.jobRole} · ${formatIstDateTime(drive.registrationDeadline)} IST`,
    }));

  const rounds = drives.flatMap((drive) =>
    (drive.selectionRounds ?? [])
      .filter((round) => {
        const scheduledDate = parseDateTime(round.scheduledDate);
        if (scheduledDate === null) {
          return false;
        }
        const dateKey = getIstDateKey(scheduledDate);
        return dateKey === todayKey || dateKey === tomorrowKey;
      })
      .map((round) => ({
        id: `${drive._id}-${round._id ?? round.name}`,
        title: `${drive.companyName} · ${round.name}`,
        detail: `${formatIstDateTime(round.scheduledDate)} IST`,
      }))
  );

  const eligible = drives
    .filter(
      (drive) =>
        drive.applicationStatus === "Not Registered" &&
        (drive.deadlineStatus === "Open" ||
          drive.deadlineStatus === "Closing Soon") &&
        drive.eligibility?.complete === true &&
        drive.eligibility.eligible === true
    )
    .map((drive) => ({
      id: drive._id,
      title: drive.companyName,
      detail: drive.jobRole,
    }));

  return { deadlines, rounds, eligible };
}

function isProfileComplete(profile) {
  return Boolean(
    profile?.studentName?.trim() &&
      profile.academicBranch?.trim() &&
      profile.cgpa !== null &&
      profile.cgpa !== undefined &&
      profile.activeBacklogs !== null &&
      profile.activeBacklogs !== undefined &&
      profile.graduationYear
  );
}

function formatCount(value) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function Dashboard({ onNavigate, onAddDrive }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const requestId = useRef(0);

  const refreshDashboard = useCallback(async (showLoading = true) => {
    const currentRequestId = ++requestId.current;
    if (showLoading) {
      setIsLoading(true);
      setErrorMessage("");
    }

    try {
      const [statsResponse, profileResponse, drivesResponse] =
        await Promise.all([
          apiClient.get("/stats"),
          apiClient.get("/profile"),
          apiClient.get("/drives", { params: { sort: "deadline" } }),
        ]);
      const stats = statsResponse.data?.data;
      const profile = profileResponse.data?.data;
      const drives = drivesResponse.data?.data;

      if (
        statsResponse.data?.success !== true ||
        !stats ||
        typeof stats !== "object" ||
        STAT_FIELDS.some((field) => !Number.isFinite(stats[field]))
      ) {
        throw new Error("The API returned dashboard statistics in an unexpected format.");
      }
      if (
        profileResponse.data?.success !== true ||
        (profile !== null && (typeof profile !== "object" || Array.isArray(profile)))
      ) {
        throw new Error("The API returned profile data in an unexpected format.");
      }
      if (drivesResponse.data?.success !== true || !Array.isArray(drives)) {
        throw new Error("The API returned placement drives in an unexpected format.");
      }

      if (currentRequestId === requestId.current) {
        setDashboardData({ stats, profile, drives, loadedAt: Date.now() });
        setErrorMessage("");
        setIsLoading(false);
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setDashboardData(null);
        setErrorMessage(
          error?.isAxiosError
            ? getApiErrorMessage(error)
            : error instanceof Error
              ? error.message
              : "Unable to load dashboard data."
        );
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let isActive = true;
    const handleDataChanged = () => refreshDashboard();
    window.addEventListener(DASHBOARD_DATA_CHANGED_EVENT, handleDataChanged);
    Promise.resolve().then(() => {
      if (isActive) {
        refreshDashboard(false);
      }
    });

    return () => {
      isActive = false;
      requestId.current += 1;
      window.removeEventListener(
        DASHBOARD_DATA_CHANGED_EVENT,
        handleDataChanged
      );
    };
  }, [refreshDashboard]);

  const stats = dashboardData?.stats;
  const profile = dashboardData?.profile;
  const drives = dashboardData?.drives ?? [];
  const now = dashboardData?.loadedAt ?? 0;
  const upcomingDeadlines = drives
    .filter(
      (drive) =>
        (drive.deadlineStatus === "Open" ||
          drive.deadlineStatus === "Closing Soon") &&
        parseDateTime(drive.registrationDeadline) !== null
    )
    .sort(
      (first, second) =>
        parseDateTime(first.registrationDeadline) -
        parseDateTime(second.registrationDeadline)
    )
    .slice(0, 4);
  const upcomingDrives = drives
    .filter((drive) => {
      const driveDate = parseDateTime(drive.driveDate);
      return driveDate !== null && driveDate >= now;
    })
    .sort((first, second) => parseDateTime(first.driveDate) - parseDateTime(second.driveDate))
    .slice(0, 3);
  const attention = getAttentionData(drives, now);
  const attentionCount =
    attention.deadlines.length + attention.rounds.length + attention.eligible.length;
  const profileComplete = isProfileComplete(profile);
  const firstName = profile?.studentName?.trim().split(/\s+/)[0];

  if (isLoading) {
    return <DashboardLoading />;
  }

  if (errorMessage) {
    return (
      <section className="dashboard-error" role="alert">
        <span className="dashboard-error__icon" aria-hidden="true">
          !
        </span>
        <div>
          <h1>We couldn’t load your dashboard.</h1>
          <p>{errorMessage}</p>
          <Button
            variant="primary"
            type="button"
            onClick={() => refreshDashboard()}
          >
            <Icon name="refresh" />
            Try again
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-intro">
        <div className="dashboard-intro__copy">
          <p className="eyebrow">Your dashboard</p>
          <h1>
            {firstName ? `Welcome back, ${firstName}.` : "Welcome to PlaceTrack."}
          </h1>
          <p className="dashboard-intro__description">
            {profileComplete
              ? "Your opportunities, application progress, and deadlines at a glance."
              : "A few profile details will help us show the opportunities that fit you."}
          </p>
        </div>
        <Button
          className="dashboard-refresh"
          variant="quiet"
          type="button"
          onClick={() => refreshDashboard()}
          disabled={isLoading}
          aria-label="Refresh dashboard data"
        >
          <Icon name="refresh" />
          Refresh
        </Button>
      </header>

      {!profileComplete ? (
        <section className="dashboard-onboarding" aria-labelledby="onboarding-title">
          <span className="dashboard-onboarding__icon">
            <Icon name="profile" />
          </span>
          <div className="dashboard-onboarding__copy">
            <h2 id="onboarding-title">
              {profile ? "Finish setting up your profile" : "Start with your profile"}
            </h2>
            <p>
              Add your branch, CGPA, backlog count, and graduation year to see
              which drives match your eligibility.
            </p>
          </div>
          <Button
            variant="primary"
            type="button"
            onClick={() => onNavigate("profile")}
          >
            <Icon name="profile" />
            Complete profile
          </Button>
        </section>
      ) : null}

      <section className="dashboard-overview" aria-label="Placement overview">
        <div className="dashboard-stat-grid" aria-label="Placement statistics">
          <StatisticCard
            label="Placement drives"
            value={stats.totalDrives}
            detail="Available in your workspace"
          />
          <StatisticCard
            label="Eligible"
            value={stats.eligibleDrives}
            detail="Based on your profile"
          />
          <StatisticCard
            label="Upcoming drives"
            value={stats.upcomingDrives}
            detail="Scheduled ahead"
          />
          <StatisticCard
            label="Open deadlines"
            value={stats.upcomingRegistrationDeadlines}
            detail="Registration still open"
          />
        </div>

        <DeadlineRadar
          deadlines={upcomingDeadlines}
          count={stats.upcomingRegistrationDeadlines}
          onNavigate={onNavigate}
        />
      </section>

      <AttentionSection attention={attention} count={attentionCount} onNavigate={onNavigate} />

      <div className="dashboard-detail-grid">
        <ApplicationProgress stats={stats} />
        <UpcomingOpportunities
          drives={upcomingDrives}
          hasDrives={drives.length > 0}
          onNavigate={onNavigate}
          onAddDrive={onAddDrive}
        />
      </div>

      <section className="dashboard-quick-actions" aria-label="Quick actions">
        <button
          className="quick-action"
          type="button"
          onClick={() => onNavigate("drives")}
        >
          <span className="quick-action__icon">
            <Icon name="drives" />
          </span>
          <span className="quick-action__copy">
            <strong>Explore placement drives</strong>
            <span>Review opportunities and application details</span>
          </span>
          <span className="quick-action__arrow" aria-hidden="true">
            →
          </span>
        </button>
        <button
          className="quick-action"
          type="button"
          onClick={() => onNavigate("profile")}
        >
          <span className="quick-action__icon quick-action__icon--amber">
            <Icon name="profile" />
          </span>
          <span className="quick-action__copy">
            <strong>Review your profile</strong>
            <span>Keep your eligibility information up to date</span>
          </span>
          <span className="quick-action__arrow" aria-hidden="true">
            →
          </span>
        </button>
        <button
          className="quick-action"
          type="button"
          onClick={onAddDrive}
        >
          <span className="quick-action__icon">
            <Icon name="plus" />
          </span>
          <span className="quick-action__copy">
            <strong>Add a placement drive</strong>
            <span>Create an opportunity and set its requirements</span>
          </span>
          <span className="quick-action__arrow" aria-hidden="true">
            →
          </span>
        </button>
      </section>
    </div>
  );
}

function AttentionSection({ attention, count, onNavigate }) {
  const groups = [
    {
      label: "Deadlines in the next 3 days",
      items: attention.deadlines,
      empty: "No unregistered deadlines are close.",
    },
    {
      label: "Rounds today or tomorrow",
      items: attention.rounds,
      empty: "No rounds are scheduled for these days.",
    },
    {
      label: "Eligible, not registered",
      items: attention.eligible,
      empty: "No eligible drives are waiting for registration.",
    },
  ];

  return (
    <section
      className="dashboard-panel dashboard-attention"
      aria-labelledby="attention-title"
    >
      <div className="dashboard-attention__heading">
        <div>
          <p className="dashboard-panel__eyebrow">Next steps</p>
          <h2 id="attention-title">What needs attention</h2>
        </div>
        <span className="dashboard-attention__count" aria-label={`${count} items`}>
          {formatCount(count)}
        </span>
      </div>
      {count > 0 ? (
        <div className="dashboard-attention__grid">
          {groups.map((group) => (
            <section
              className="dashboard-attention__card"
              key={group.label}
              aria-label={group.label}
            >
              <div className="dashboard-attention__card-heading">
                <h3>{group.label}</h3>
                <span>{formatCount(group.items.length)}</span>
              </div>
              {group.items.length > 0 ? (
                <>
                  <ul>
                    {group.items.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <strong>{item.title}</strong>
                        <span>{item.detail}</span>
                      </li>
                    ))}
                  </ul>
                  {group.items.length > 3 ? (
                    <p className="dashboard-attention__more">
                      {formatCount(group.items.length - 3)} more
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="dashboard-attention__empty">{group.empty}</p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <p className="dashboard-attention__empty dashboard-attention__empty--all">
          You’re all caught up. New deadlines and recruitment rounds will appear
          here.
        </p>
      )}
      {count > 0 ? (
        <button
          className="dashboard-attention__action"
          type="button"
          onClick={() => onNavigate("drives")}
        >
          Review placement drives <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </section>
  );
}

function DeadlineRadar({ deadlines, count, onNavigate }) {
  return (
    <section className="dashboard-panel deadline-radar">
      <div className="dashboard-panel__heading">
        <div>
          <p className="dashboard-panel__eyebrow">Stay ahead</p>
          <h2>Deadline radar</h2>
        </div>
        <span className="deadline-radar__count">
          {formatCount(count)}
        </span>
      </div>
      {deadlines.length > 0 ? (
        <ul className="deadline-list">
          {deadlines.map((drive) => (
            <li className="deadline-item" key={drive._id}>
              <span className="deadline-item__date">
                <span>{formatIstDate(drive.registrationDeadline)}</span>
                <span
                  className={`deadline-item__status deadline-item__status--${drive.deadlineStatus === "Closing Soon" ? "soon" : "open"}`}
                >
                  {drive.deadlineStatus}
                </span>
              </span>
              <span className="deadline-item__company">{drive.companyName}</span>
              <span className="deadline-item__role">{drive.jobRole}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dashboard-panel__empty">
          <p>No open registration deadlines right now.</p>
          <button type="button" onClick={() => onNavigate("drives")}>
            View placement drives
          </button>
        </div>
      )}
      {deadlines.length > 0 ? (
        <button
          className="text-action"
          type="button"
          onClick={() => onNavigate("drives")}
        >
          View all drives <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </section>
  );
}

function ApplicationProgress({ stats }) {
  const trackedCount = stats.registeredDrives;
  const registeredOnly = Math.max(
    0,
    trackedCount -
      stats.applicationsInProgress -
      stats.selectedApplications -
      stats.rejectedApplications
  );
  const segments = [
    { label: "Registered", value: registeredOnly, color: "registered" },
    {
      label: "In progress",
      value: stats.applicationsInProgress,
      color: "progress",
    },
    { label: "Selected", value: stats.selectedApplications, color: "selected" },
    { label: "Rejected", value: stats.rejectedApplications, color: "rejected" },
  ];

  return (
    <section className="dashboard-panel application-progress">
      <div className="dashboard-panel__heading">
        <div>
          <p className="dashboard-panel__eyebrow">Your applications</p>
          <h2>Application progress</h2>
        </div>
        <p className="application-progress__total">
          <strong>{formatCount(trackedCount)}</strong>
          <span>
            {trackedCount === 1 ? "application tracked" : "applications tracked"}
          </span>
        </p>
      </div>
      {trackedCount > 0 ? (
        <>
          <div
            className="progress-bar"
            role="img"
            aria-label={segments
              .map((segment) => `${segment.label}: ${segment.value}`)
              .join(", ")}
          >
            {segments.map((segment) =>
              segment.value > 0 ? (
                <span
                  className={`progress-bar__segment progress-bar__segment--${segment.color}`}
                  key={segment.color}
                  style={{ flexGrow: segment.value }}
                />
              ) : null
            )}
          </div>
          <ul className="progress-legend">
            {segments.map((segment) => (
              <li key={segment.color}>
                <span
                  className={`progress-legend__mark progress-legend__mark--${segment.color}`}
                  aria-hidden="true"
                />
                <span>{segment.label}</span>
                <strong>{formatCount(segment.value)}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="progress-empty">
          <p>No applications are being tracked yet.</p>
          <span>
            Once you register for a drive, your progress will appear here.
          </span>
        </div>
      )}
    </section>
  );
}

function UpcomingOpportunities({
  drives,
  hasDrives,
  onNavigate,
  onAddDrive,
}) {
  return (
    <section className="dashboard-panel upcoming-opportunities">
      <div className="dashboard-panel__heading">
        <div>
          <p className="dashboard-panel__eyebrow">Coming up</p>
          <h2>Placement opportunities</h2>
        </div>
      </div>
      {drives.length > 0 ? (
        <ul className="opportunity-list">
          {drives.map((drive) => (
            <li className="opportunity-item" key={drive._id}>
              <span className="opportunity-item__mark" aria-hidden="true">
                <Icon name="drives" />
              </span>
              <span className="opportunity-item__copy">
                <strong>{drive.companyName}</strong>
                <span>{drive.jobRole}</span>
                <span>
                  {drive.jobLocation} · {formatIstDate(drive.driveDate)}
                </span>
              </span>
              {drive.applicationStatus !== "Not Registered" ? (
                <span className="opportunity-item__status">
                  {drive.applicationStatus}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="opportunity-empty">
          <div className="opportunity-empty__copy">
            <h3>{hasDrives ? "No upcoming drives" : "Your next opportunity starts here"}</h3>
            <p>
              {hasDrives
                ? "There are no future placement dates in your drive list right now."
                : "When placement drives are added, their dates and details will appear here."}
            </p>
            <div className="opportunity-empty__actions">
              <Button
                variant="quiet"
                type="button"
                onClick={() => onNavigate("drives")}
              >
                <Icon name="drives" />
                Explore drives
              </Button>
              <Button
                variant="primary"
                type="button"
                onClick={onAddDrive}
              >
                <Icon name="plus" />
                Add drive
              </Button>
            </div>
          </div>
          <PathIllustration />
        </div>
      )}
      {drives.length > 0 ? (
        <button
          className="text-action"
          type="button"
          onClick={() => onNavigate("drives")}
        >
          View all placement drives <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </section>
  );
}

function DashboardLoading() {
  return (
    <div className="dashboard dashboard--loading" aria-busy="true">
      <span className="visually-hidden">Loading your dashboard</span>
      <div className="dashboard-loading__intro skeleton" />
      <div className="dashboard-loading__overview">
        <div className="dashboard-stat-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="dashboard-loading__stat skeleton" key={index} />
          ))}
        </div>
        <div className="dashboard-loading__panel skeleton" />
      </div>
      <div className="dashboard-loading__details">
        <div className="dashboard-loading__panel skeleton" />
        <div className="dashboard-loading__panel skeleton" />
      </div>
    </div>
  );
}

export default Dashboard;
