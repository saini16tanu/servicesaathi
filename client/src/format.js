// Small helpers to show dates, times and durations nicely.

// "14:00" -> "2:00 PM"
export function formatTime(time) {
  const hour = Number(time.slice(0, 2));
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:00 ${suffix}`;
}

// "2026-12-14" -> "Mon, 14 Dec 2026"
export function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

// "2026-12-13T17:36:26.361Z" -> "13 Dec, 11:06 pm" (India time)
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
  });
}

// 74 -> "1m 14s"
export function formatDuration(seconds = 0) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m}m ${s}s` : `${s}s`;
}
