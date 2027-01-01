import { useEffect, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useBudgetData } from '../hooks/useBudgetData';
import { dayKey } from '../utils/planDates';
import { due, postAutomatic } from '../utils/recurring';
import { planReminders } from '../utils/planReminders';
let queue = Promise.resolve();
async function sync(entries) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ids = scheduled
    .map((n) => n.identifier)
    .filter((id) => id.startsWith('student-plan-'));
  for (const id of ids)
    if (!entries.some((e) => e.id === id))
      await Notifications.cancelScheduledNotificationAsync(id);
  if (!entries.length || !(await Notifications.getPermissionsAsync()).granted)
    return;
  for (const e of entries)
    if (!ids.includes(e.id) && e.time > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        identifier: e.id,
        content: {
          title: 'Budget',
          body: e.recap
            ? 'Review your monthly recap.'
            : 'Review your upcoming plans.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(e.time),
          channelId: 'plan',
        },
      });
    }
}
export function ScheduleRunner() {
  const { data, persist } = useBudgetData();
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    const update = () => setToday(dayKey());
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') update();
    });
    const timer = setInterval(update, 60000);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, []);
  const templates = data?.templates;
  useEffect(() => {
    if (templates?.some((t) => t.auto === true && due(t, today)))
      persist((d) => postAutomatic(d, today)).catch(() =>
        Alert.alert(
          'Could not save automatic entries',
          'Reopen Plan and check History.',
        ),
      );
  }, [templates, today, persist]);
  const reminders = data ? JSON.stringify(planReminders(data)) : null;
  useEffect(() => {
    if (Platform.OS === 'web' || !reminders) return;
    queue = queue
      .then(() => sync(JSON.parse(reminders)))
      .catch(() => console.warn('Plan reminder scheduling unavailable.'));
  }, [reminders]);
  return null;
}
