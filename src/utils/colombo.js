// All supported modern Sri Lankan dates use UTC+05:30. Do arithmetic on
// UTC components of the shifted clock, independent of the phone's timezone.
export const offset = 330 * 60000;
export function localClock(instant = Date.now()) {
  return new Date(new Date(instant).getTime() + offset);
}
export function dateKey(instant) {
  const clock = localClock(instant);
  return Number.isFinite(clock.getTime())
    ? clock.toISOString().slice(0, 10)
    : '';
}
export function monthKey(instant) {
  return dateKey(instant).slice(0, 7);
}
export function monthAfter(instant, months, day) {
  const d = localClock(instant);
  const anchor = day ?? d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  d.setUTCDate(Math.min(anchor, last.getUTCDate()));
  return new Date(d.getTime() - offset).toISOString();
}
