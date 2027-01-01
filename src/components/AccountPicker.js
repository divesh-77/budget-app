import { ScrollView, Text, View } from 'react-native';
import { Tap } from './AnimatedUI';

export function AccountPicker({
  accounts,
  value,
  onChange,
  c,
  label = 'Account',
  all = false,
}) {
  const choices = accounts.filter((a) => !a.archived || a.id === value);
  if (all) choices.unshift({ id: 'all', name: 'All accounts' });
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.muted, fontWeight: '600' }}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {choices.map((a) => (
          <Tap
            key={a.id}
            onPress={() => onChange(a.id)}
            style={{
              padding: 12,
              borderRadius: 16,
              backgroundColor: a.id === value ? c.accent : c.soft,
            }}
          >
            <Text style={{ color: a.id === value ? c.accentText : c.text }}>
              {a.icon} {a.name}
            </Text>
          </Tap>
        ))}
      </ScrollView>
    </View>
  );
}
