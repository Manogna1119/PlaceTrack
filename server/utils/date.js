const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const IST_END_OF_DAY_HOURS_UTC = 18;
const IST_END_OF_DAY_MINUTES_UTC = 29;

function normalizeRegistrationDeadline(value) {
  if (typeof value !== "string") {
    return value;
  }

  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return value;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const normalizedDate = new Date(0);
  normalizedDate.setUTCHours(0, 0, 0, 0);
  normalizedDate.setUTCFullYear(year, month - 1, day);

  if (
    normalizedDate.getUTCFullYear() !== year ||
    normalizedDate.getUTCMonth() !== month - 1 ||
    normalizedDate.getUTCDate() !== day
  ) {
    return value;
  }

  normalizedDate.setUTCHours(
    IST_END_OF_DAY_HOURS_UTC,
    IST_END_OF_DAY_MINUTES_UTC,
    59,
    999
  );
  return normalizedDate;
}

module.exports = {
  normalizeRegistrationDeadline,
};
