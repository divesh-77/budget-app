import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function buildNotificationTrigger(date, repeat, types = Notifications.SchedulableTriggerInputTypes) {
  const target = date instanceof Date ? date : new Date(date);
  const time = { hour: target.getHours(), minute: target.getMinutes() };
  if (repeat === 'once') {
    return { type: types.DATE, date: target };
  }
  if (repeat === 'monthly') {
    return { type: types.MONTHLY, day: Math.min(target.getDate(), 28), ...time };
  }
  // YearlyTriggerInput expects 0-indexed month (0 = January, 11 = December) in Expo Notifications
  return { type: types.YEARLY, month: target.getMonth(), day: target.getDate(), ...time };
}

export async function scheduleBillReminder(name, date, repeat) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return null;
  const trigger = buildNotificationTrigger(date, repeat);
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Payment due', body: name },
    trigger,
  });
}

export function cancelBillReminder(notificationId) {
  if (notificationId) Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
}

export function cancelAllNotifications() {
  Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
