import { PressButton as Pressable, LedgerMotion } from './AnimatedUI';
import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { PAYMENT_METHODS } from '../constants/budget';

export function PaymentMethodPicker({ value, onChange, c }) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const methods = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PAYMENT_METHODS.filter(method => method.toLowerCase().includes(query));
  }, [search]);

  const close = () => {
    setVisible(false);
    setSearch('');
  };

  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: c.text }}>Payment method</Text>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: visible }}
          accessibilityLabel={`Choose payment method, current ${value}`}
          onPress={() => visible ? close() : setVisible(true)}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: c.soft, borderRadius: 13, padding: 13 }}>
          <Text style={{ color: c.text, fontWeight: '600' }}>{value}</Text>
          <Text style={{ color: c.muted, fontSize: 20 }}>{visible ? '⌃' : '›'}</Text>
        </Pressable>
        {visible && (
          <LedgerMotion style={{ backgroundColor: c.card, borderRadius: 14, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}>
              <TextInput
                accessibilityLabel="Search payment methods"
                autoCorrect={false}
                value={search}
                onChangeText={setSearch}
                placeholder="Search methods"
                placeholderTextColor={c.muted}
                style={{ flex: 1, backgroundColor: c.soft, color: c.text, borderRadius: 10, padding: 10, fontSize: 15 }}
              />
              <Pressable accessibilityRole="button" onPress={close} hitSlop={10}>
                <Text style={{ color: c.accent, fontWeight: '600' }}>Done</Text>
              </Pressable>
            </View>
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 220 }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              {methods.map(method => (
                <Pressable
                  key={method}
                  accessibilityRole="button"
                  accessibilityState={{ selected: value === method }}
                  onPress={() => {
                    onChange(method);
                    close();
                  }}
                  style={{ minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: c.border }}>
                  <Text style={{ color: c.text, fontSize: 15 }}>{method}</Text>
                  {value === method && <Text style={{ color: c.accent, fontWeight: '700' }}>✓</Text>}
                </Pressable>
              ))}
              {methods.length === 0 && (
                <View style={{ paddingVertical: 20 }}>
                  <Text style={{ color: c.muted, textAlign: 'center' }}>No payment methods match.</Text>
                </View>
              )}
            </ScrollView>
          </LedgerMotion>
        )}
      </View>
    </View>
  );
}
