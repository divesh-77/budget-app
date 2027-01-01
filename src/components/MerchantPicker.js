import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { PressButton as Pressable, MotionPressable } from './AnimatedUI';
import { searchMerchants } from '../data/merchants';

export function MerchantPicker({
  c,
  text,
  selectedMerchant,
  onSelect,
  customMerchants = [],
  recentMerchants = [],
  favoriteMerchants = [],
  onAddCustomMerchant,
  onBrowse,
}) {
  const [query, setQuery] = useState('');
  const accent = c.accent;
  const results = searchMerchants(query, customMerchants).slice(0, 12);

  return (
    <View style={{ gap: 8 }}>
      <TextInput
        style={{ backgroundColor: c.soft, color: c.text, borderRadius: 12, padding: 12, fontSize: 16 }}
        value={query}
        onChangeText={setQuery}
        placeholder="Search merchant (e.g. Keells, PickMe, CEB)"
        placeholderTextColor={c.muted}
      />
      {recentMerchants.length > 0 && !query && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {recentMerchants.slice(0, 6).map(name => (
            <MotionPressable
              key={'rec-' + name}
              onPress={() => onSelect({ name })}
              style={{
                backgroundColor: selectedMerchant === name ? accent : c.soft,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}>
              <Text style={{ color: selectedMerchant === name ? c.accentText : c.text, fontSize: 14 }}>
                🕒 {name}
              </Text>
            </MotionPressable>
          ))}
        </ScrollView>
      )}
      {favoriteMerchants.length > 0 && !query && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {favoriteMerchants.map(name => (
            <MotionPressable
              key={'fav-' + name}
              onPress={() => onSelect({ name })}
              style={{
                backgroundColor: selectedMerchant === name ? accent : c.soft,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}>
              <Text style={{ color: selectedMerchant === name ? c.accentText : c.text, fontSize: 14 }}>
                ★ {name}
              </Text>
            </MotionPressable>
          ))}
        </ScrollView>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {results.map(m => {
          const active = selectedMerchant === m.name;
          return (
            <MotionPressable
              key={m.id || m.name}
              onPress={() => onSelect(m)}
              style={{
                backgroundColor: active ? accent : c.soft,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}>
              <Text style={{ color: active ? c.accentText : c.text, fontSize: 14 }}>
                {m.icon || '🏪'} {m.name}
              </Text>
            </MotionPressable>
          );
        })}
        {query.trim().length > 1 && results.length === 0 && onAddCustomMerchant && (
          <MotionPressable
            onPress={() => {
              onAddCustomMerchant(query.trim());
              onSelect({ name: query.trim() });
              setQuery('');
            }}
            style={{ backgroundColor: accent, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ color: c.accentText, fontWeight: '600' }}>{`+ Add "${query.trim()}"`}</Text>
          </MotionPressable>
        )}
      </ScrollView>
      {onBrowse && (
        <Pressable accessibilityRole="button" onPress={onBrowse} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
          <Text style={{ color: accent, fontWeight: '600' }}>Browse all merchants  ›</Text>
        </Pressable>
      )}
    </View>
  );
}
