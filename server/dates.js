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
