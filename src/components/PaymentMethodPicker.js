import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
    <>
      <View style={{ gap: 7 }}>
        <Text style={{ color: c.text }}>Payment method</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose payment method, current ${value}`}
          onPress={() => setVisible(true)}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: c.soft, borderRadius: 13, padding: 13 }}>
          <Text style={{ color: c.text, fontWeight: '600' }}>{value}</Text>
          <Text style={{ color: c.muted, fontSize: 20 }}>›</Text>
        </Pressable>
      </View>
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={10}>
              <Text style={{ color: c.accent, fontSize: 17 }}>Close</Text>
            </Pressable>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Payment method</Text>
            <View style={{ width: 44 }} />
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
            <TextInput
              accessibilityLabel="Search payment methods"
              autoCorrect={false}
              value={search}
              onChangeText={setSearch}
              placeholder="Search methods"
              placeholderTextColor={c.muted}
              style={{ backgroundColor: c.card, color: c.text, borderRadius: 13, padding: 13, fontSize: 16 }}
            />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
            {methods.map(method => (
              <Pressable
                key={method}
                accessibilityRole="button"
                accessibilityState={{ selected: value === method }}
                onPress={() => {
                  onChange(method);
                  close();
                }}
                style={{ minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: c.border }}>
                <Text style={{ color: c.text, fontSize: 16 }}>{method}</Text>
                {value === method && <Text style={{ color: c.accent, fontWeight: '700' }}>✓</Text>}
              </Pressable>
            ))}
            {methods.length === 0 && (
              <View style={{ paddingVertical: 24 }}>
                <Text style={{ color: c.muted, textAlign: 'center' }}>No payment methods match.</Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
