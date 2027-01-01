export function buildNotificationTrigger(
  date,
  repeat,
  types = { DATE: 'date', MONTHLY: 'monthly', YEARLY: 'yearly' },
) {
  const target = date instanceof Date ? date : new Date(date);
  const time = { hour: target.getHours(), minute: target.getMinutes() };
  if (repeat === 'once') {
    return { type: types.DATE, date: target };
  }
  if (repeat === 'monthly') {
    return {
      type: types.MONTHLY,
      day: Math.min(target.getDate(), 28),
      ...time,
    };
  }
  // YearlyTriggerInput expects 0-indexed month (0 = January, 11 = December) in Expo Notifications
  return {
    type: types.YEARLY,
    month: target.getMonth(),
    day: target.getDate(),
    ...time,
  };
}
