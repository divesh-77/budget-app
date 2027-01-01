import { useRef, useState } from 'react';
import { Alert, Platform, Switch, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { useBudgetData } from '../hooks/useBudgetData';
import { PressButton } from './AnimatedUI';
import { AccountPicker } from './AccountPicker';
import { frequencies, validDay, dayKey } from '../utils/planDates';
export const line = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
};
export const panel = (c) => ({
  padding: 16,
  borderRadius: 20,
  gap: 12,
  backgroundColor: c.card,
});
export function Label({ c, children, strong = false }) {
  return (
    <Text
      style={{
        fontWeight: strong ? '700' : '400',
        fontSize: strong ? 17 : 14,
        color: strong ? c.text : c.muted,
      }}
    >
      {children}
    </Text>
  );
}
export function Action({
  accessibilityLabel,
  c,
  children,
  onPress,
  primary = false,
  disabled = false,
  danger = false,
}) {
  return (
    <PressButton
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 14,
        justifyContent: 'center',
        backgroundColor: primary ? c.accent : c.soft,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text
        style={{
          color: primary ? c.accentText : danger ? c.negative : c.text,
          fontWeight: '600',
          textAlign: 'center',
        }}
      >
        {children}
      </Text>
    </PressButton>
  );
}
export function Field({ c, label, value, change, numeric, hidden }) {
  return (
    <View style={{ gap: 5 }}>
      <Label c={c}>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        secureTextEntry={!!hidden}
        value={String(value ?? '')}
        onChangeText={change}
        style={{
          padding: 12,
          minHeight: 46,
          color: c.text,
          backgroundColor: c.soft,
          fontSize: 16,
          borderRadius: 12,
        }}
      />
    </View>
  );
}
export function DateField({ c, label, value, change, optional }) {
  const [show, setShow] = useState(false);
  if (Platform.OS === 'web')
    return <Field {...{ c, label: label + ' (YYYY-MM-DD)', value, change }} />;
  return (
    <View style={line}>
      <Action c={c} onPress={() => setShow(!show)}>
        {label} · {value || 'Choose'}
      </Action>
      {optional && !!value && (
        <Action c={c} onPress={() => change('')}>
          Clear
        </Action>
      )}
      {show && (
        <DateTimePicker
          mode="date"
          timeZoneName="Asia/Colombo"
          value={
            new Date((validDay(value) ? value : dayKey()) + 'T12:00:00+05:30')
          }
          onChange={(_, d) => {
            setShow(false);
            if (d) change(dayKey(d));
          }}
        />
      )}
    </View>
  );
}
export function Choices({ c, values, current, change }) {
  return (
    <View style={line}>
      {values.map((v) => (
        <Action c={c} key={v} onPress={() => change(v)} primary={v === current}>
          {v}
        </Action>
      ))}
    </View>
  );
}
export function Toggle({ c, label, value, change, notification }) {
  async function toggle(next) {
    if (notification && next) {
      try {
        if (Platform.OS === 'web')
          throw Error('Use the iOS or Android app to set reminders.');
        if (Platform.OS === 'android')
          await Notifications.setNotificationChannelAsync('plan', {
            name: 'Plan',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        if (!(await Notifications.requestPermissionsAsync()).granted)
          throw Error('Enable notifications in device settings.');
      } catch (e) {
        Alert.alert('Reminders unavailable', e.message);
        return;
      }
    }
    change(next);
  }
  return (
    <View style={{ ...line, justifyContent: 'space-between' }}>
      <Label c={c}>{label}</Label>
      <Switch
        accessibilityLabel={label}
        value={!!value}
        trackColor={{ true: c.accent }}
        onValueChange={toggle}
      />
    </View>
  );
}
export function ScheduleFields({ data, c, draft, set, nameLabel }) {
  const change = (key) => (value) => set((old) => ({ ...old, [key]: value }));
  return (
    <>
      <Field
        c={c}
        label={nameLabel}
        value={draft.name}
        change={change('name')}
      />
      <Field
        c={c}
        numeric
        hidden={data.preferences.amountsVisible === false}
        label="Amount · LKR"
        value={draft.amount}
        change={change('amount')}
      />
      <AccountPicker
        accounts={data.accounts}
        value={draft.accountId}
        onChange={change('accountId')}
        c={c}
      />
      <Label c={c}>Frequency</Label>
      <Choices
        c={c}
        values={frequencies}
        current={draft.frequency}
        change={change('frequency')}
      />
      {draft.frequency === 'Custom' && (
        <Field
          c={c}
          numeric
          label="Every how many days?"
          value={draft.interval}
          change={change('interval')}
        />
      )}
      <DateField
        c={c}
        label="Next date"
        value={draft.next}
        change={change('next')}
      />
      <Toggle
        c={c}
        label="Local reminder"
        notification
        value={draft.reminder}
        change={change('reminder')}
      />
    </>
  );
}
export function usePlanSave() {
  const { persist } = useBudgetData();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(fn, done) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await persist(fn);
      done?.();
    } catch (e) {
      setError(e.message);
      Alert.alert('Could not save', e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
