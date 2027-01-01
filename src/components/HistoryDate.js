import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { PressButton } from './AnimatedUI';

export function HistoryDate({ label, value, change, c }) {
  const [visible, toggle] = useState(false);
  const date = value ? new Date(value + 'T12:00:00') : new Date();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ color: c.muted, width: 52 }}>{label}</Text>
        {Platform.OS === 'web' ? (
          <input
            aria-label={label + ' date'}
            type="date"
            value={value}
            onChange={(e) => change(e.target.value)}
            style={{
              padding: 12,
              color: c.text,
              backgroundColor: c.card,
              border: 'none',
              borderRadius: 12,
              colorScheme: c.dark ? 'dark' : 'light',
            }}
          />
        ) : (
          <PressButton
            accessibilityRole="button"
            accessibilityLabel={label + ' date'}
            onPress={() => toggle(!visible)}
            style={{
              backgroundColor: c.card,
              padding: 12,
              borderRadius: 12,
              flex: 1,
            }}
          >
            <Text style={{ color: c.text }}>{value || 'Any date'}</Text>
          </PressButton>
        )}
        {!!value && (
          <PressButton
            accessibilityRole="button"
            accessibilityLabel={'Clear ' + label + ' date'}
            onPress={() => {
              toggle(false);
              change('');
            }}
            style={{ padding: 10 }}
          >
            <Text style={{ color: c.accent }}>Clear</Text>
          </PressButton>
        )}
      </View>
      {visible && (
        <DateTimePicker
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={c.dark ? 'dark' : 'light'}
          value={date}
          onChange={(event, d) => {
            toggle(false);
            if (d && event.type !== 'dismissed')
              change(
                [
                  d.getFullYear(),
                  String(d.getMonth() + 1).padStart(2, '0'),
                  String(d.getDate()).padStart(2, '0'),
                ].join('-'),
              );
          }}
        />
      )}
    </View>
  );
}
