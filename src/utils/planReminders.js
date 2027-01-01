import { outstanding } from './loans.js';
export function planReminders(data, now = Date.now()) {
  const days = new Set();
  for (const a of data.allowances || []) if (a.reminder) days.add(a.next);
  for (const t of data.templates || [])
    if (t.reminder && !t.paused && (!t.end || t.next <= t.end))
      days.add(t.next);
  for (const l of data.loans || [])
    if (l.due && l.reminder && outstanding(l) > 0) days.add(l.due);
  return [...days]
    .sort()
    .map((day) => Date.parse(day + 'T09:00:00+05:30'))
    .filter((time) => time > now)
    .slice(0, 32)
    .map((time) => ({ id: 'student-plan-' + time, time }));
}
