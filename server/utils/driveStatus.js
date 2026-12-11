const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

function getDeadlineStatus(deadline, now = new Date()) {
  const deadlineTime = new Date(deadline).getTime();
  const currentTime = new Date(now).getTime();

  if (!Number.isFinite(deadlineTime)) {
    return "Closed";
  }

  if (deadlineTime <= currentTime) {
    return "Closed";
  }

  if (deadlineTime - currentTime <= THREE_DAYS_MS) {
    return "Closing Soon";
  }

  return "Open";
}

function getDeadlineFilter(status, now = new Date()) {
  const currentTime = new Date(now).getTime();
  const closingSoonBoundary = new Date(currentTime + THREE_DAYS_MS);

  if (status === "Closed") {
    return { $lte: new Date(currentTime) };
  }
  if (status === "Closing Soon") {
    return {
      $gt: new Date(currentTime),
      $lte: closingSoonBoundary,
    };
  }
  if (status === "Open") {
    return { $gt: closingSoonBoundary };
  }

  return null;
}

module.exports = {
  getDeadlineStatus,
  getDeadlineFilter,
};
