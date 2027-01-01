import { Text } from 'react-native';
import { Tap } from '../components/AnimatedUI';
import { cancelAllNotifications } from '../services/notifications';

export function SettingsTab({ data, text, card, chip, row, open, confirmDelete, save }) {
  return (
    <>
      {chip(data.dark ? '☀️ Switch to light mode' : '🌙 Switch to dark mode', false, () =>
        save({ dark: !data.dark })
      )}
      <Text style={text}>Category rules (hold to delete)</Text>
      {(data.rules || []).map(r => (
        <Tap
          key={r.id}
          style={card}
          onLongPress={() => confirmDelete(() => save({ rules: data.rules.filter(x => x.id !== r.id) }))}>
          {row(`Note has "${r.word}"`, r.category)}
        </Tap>
      ))}
      {chip('+ New rule', true, () => open('rule'))}
      {chip('Reset all data', false, () =>
        confirmDelete(() => {
          cancelAllNotifications();
          save({
            profile: null,
            budget: 0,
            items: [],
            goals: [],
            limits: {},
            favorites: [],
            rules: [],
            bills: [],
            debts: [],
            payday: 0,
          });
        })
      )}
    </>
  );
}
