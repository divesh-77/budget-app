import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function scheduleBillReminder(name, date, repeat) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return null;
  const types = Notifications.SchedulableTriggerInputTypes;
  const time = { hour: date.getHours(), minute: date.getMinutes() };
  const trigger =
    repeat === 'once'
      ? { type: types.DATE, date }
      : repeat === 'monthly'
        ? { type: types.MONTHLY, day: date.getDate(), ...time }
        : { type: types.YEARLY, month: date.getMonth(), day: date.getDate(), ...time };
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
