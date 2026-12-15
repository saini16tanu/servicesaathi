// Small date helpers. Everything uses India time (Asia/Kolkata),
// so it works the same even if the server runs in another country.

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Today's date in India, like "2026-12-14".
export function todayInIndia() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

// Current hour in India (0-23).
export function hourNowInIndia() {
  return Number(
    new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false })
  );
}

// Is the text a real date in "YYYY-MM-DD" format?
export function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().startsWith(date); // rejects "2026-02-30"
}

// "2026-12-15" -> "Tuesday"
export function dayName(date) {
  return DAYS[new Date(date + 'T00:00:00Z').getUTCDay()];
}

// Add days to a date: addDays("2026-12-14", 1) -> "2026-12-15"
export function addDays(date, days) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// This week, Monday to Sunday (India time): { from: "2026-12-14", to: "2026-12-20" }
export function thisWeekInIndia() {
  const today = todayInIndia();
  const daysSinceMonday = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const from = addDays(today, -daysSinceMonday);
  return { from, to: addDays(from, 6) };
}

// This month, 1st to last day (India time): { from: "2026-12-01", to: "2026-12-31" }
export function thisMonthInIndia() {
  const today = todayInIndia();
  const from = today.slice(0, 8) + '01';
  const nextMonth = new Date(from + 'T00:00:00Z');
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  return { from, to: addDays(nextMonth.toISOString().slice(0, 10), -1) };
}

// Start of a day in India as a real time, e.g. "2026-12-14" -> 2026-12-13T18:30:00Z
// Used to find calls (saved with createdAt) that happened on Indian dates.
export function startOfDayInIndia(date) {
  return new Date(date + 'T00:00:00+05:30');
}
