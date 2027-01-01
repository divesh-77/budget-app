import { useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import { MotionPressable } from './AnimatedUI';
import { useReduceMotion } from './MotionPreferences';
import { useBudgetData } from '../hooks/useBudgetData';
import { accountOptions, balances } from '../utils/accounts';
import { formatMoney } from '../utils/financial';

export function AccountPicker({
  accounts,
  value,
  onChange,
  c,
  label = 'Account',
  all = false,
}) {
  const { data } = useBudgetData();
  const reduced = useReduceMotion();
  const [open, toggle] = useState(false);
  const [search, query] = useState('');
  const options = accountOptions(accounts, value, search, all);
  const selected = accountOptions(accounts, value, '', all).find(
    (a) => a.id === value,
  );
  const { byId } = balances(data);
  const p = data.preferences;
  function content(a) {
    return (
      <>
        {!!a?.icon && <Text style={{ fontSize: 20 }}>{a.icon}</Text>}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>
            {a?.name || 'Choose account'}
          </Text>
          {!all && a && (
            <Text style={{ fontSize: 13, color: c.muted }}>
              {p.amountsVisible === false
                ? '••••'
                : formatMoney(byId[a.id], {
                    ...p,
                    defaultCurrency: a.currency,
                    secondaryCurrencies: [],
                  })}
            </Text>
          )}
        </View>
      </>
    );
  }
  function close() {
    Keyboard.dismiss();
    toggle(false);
    query('');
  }
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 15,
  };
  return (
    <Animated.View
      layout={reduced ? undefined : LinearTransition.duration(170)}
      style={{ gap: 6 }}
    >
      <MotionPressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={label + ', ' + (selected?.name || 'Choose account')}
        onPress={() => (open ? close() : toggle(true))}
        style={{
          ...row,
          backgroundColor: all ? 'transparent' : c.soft,
          paddingHorizontal: all ? 0 : 12,
          paddingVertical: all ? 5 : 12,
        }}
      >
        {all ? (
          <Text style={{ color: c.muted, fontSize: 14 }}>Account</Text>
        ) : null}
        {all ? (
          content(selected)
        ) : (
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={{ fontSize: 12, color: c.muted }}>{label}</Text>
            <View
              style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}
            >
              {content(selected)}
            </View>
          </View>
        )}
        <Text style={{ color: c.accent, fontSize: 16 }}>
          {open ? '▴' : '▾'}
        </Text>
      </MotionPressable>
      {open && (
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(160)}
          exiting={reduced ? undefined : FadeOut.duration(110)}
          style={{ gap: 6 }}
        >
          <TextInput
            accessibilityLabel="Search accounts"
            placeholder="Search accounts"
            placeholderTextColor={c.muted}
            value={search}
            onChangeText={query}
            style={{
              backgroundColor: c.soft,
              borderRadius: 14,
              padding: 12,
              color: c.text,
            }}
          />
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 244 }}
          >
            {options.map((a) => (
              <MotionPressable
                key={a.id}
                accessibilityRole="button"
                accessibilityState={{ selected: a.id === value }}
                accessibilityLabel={a.name}
                style={{
                  ...row,
                  backgroundColor: a.id === value ? c.soft : 'transparent',
                }}
                onPress={() => {
                  if (value !== a.id) onChange(a.id);
                  close();
                }}
              >
                {content(a)}
                {value === a.id && <Text style={{ color: c.accent }}>✓</Text>}
              </MotionPressable>
            ))}
            {!options.length && (
              <Text style={{ color: c.muted, padding: 12 }}>
                No matching accounts
              </Text>
            )}
          </ScrollView>
        </Animated.View>
      )}
    </Animated.View>
  );
}
