import {buildNotificationTrigger} from '../utils/triggers';
import * as Notifications from 'expo-notifications';
export {buildNotificationTrigger};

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
  const trigger = buildNotificationTrigger(date, repeat, Notifications.SchedulableTriggerInputTypes);
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Payment due', body: 'Open Budget to review your reminders.' },
    trigger,
  });
}

export function cancelBillReminder(notificationId) {
  if (notificationId) Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
}

export function cancelAllNotifications() {
  Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
