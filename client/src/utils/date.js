const IST_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const IST_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function parseDateTime(value) {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function formatIstDate(value) {
  const timestamp = parseDateTime(value);
  return timestamp === null
    ? "Date to be confirmed"
    : IST_DATE_FORMATTER.format(timestamp);
}

export function formatIstDateTime(value) {
  const timestamp = parseDateTime(value);
  return timestamp === null
    ? "Date to be confirmed"
    : IST_DATE_TIME_FORMATTER.format(timestamp);
}
