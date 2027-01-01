import { PressButton as Pressable, LedgerMotion } from './AnimatedUI';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { groupCategories } from '../utils/categories';

export function CategoryPicker({ visible, categories, selected, c, accent, title, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const groups = groupCategories(categories)
    .map(group => ({
      ...group,
      categories: group.categories.filter(([name, value]) =>
        !search
        || group.title.toLowerCase().includes(search)
        || name.toLowerCase().includes(search)
        || (value.subcategories || []).some(subcategory => subcategory.toLowerCase().includes(search))
      ),
    }))
    .filter(group => group.categories.length > 0);
  const close = () => {
    setQuery('');
    onClose();
  };

  if (!visible) return null;

  return (
    <LedgerMotion style={styles.overlay} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close category picker"
        onPress={close}
        style={styles.backdrop}
      />
      <View style={[styles.screen, { backgroundColor: c.bg }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={close} hitSlop={10}>
            <Text style={{ color: accent, fontSize: 17 }}>Cancel</Text>
          </Pressable>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
          <View style={{ width: 44 }} />
        </View>
        <TextInput
          accessibilityLabel="Search categories"
          value={query}
          onChangeText={setQuery}
          placeholder="Search categories"
          placeholderTextColor={c.muted}
          style={[styles.search, { backgroundColor: c.card, color: c.text }]}
        />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
          {groups.length === 0 ? (
            <View style={[styles.empty, { backgroundColor: c.card }]}>
              <Text style={{ color: c.text, opacity: 0.68 }}>No categories match your search.</Text>
            </View>
          ) : groups.map(group => (
            <View key={group.title} style={styles.group}>
              <Text style={[styles.groupTitle, { color: c.text }]}>{group.title}</Text>
              <View style={[styles.groupBody, { backgroundColor: c.card }]}>
                {group.categories.map(([name, category], index) => (
                  <Pressable
                    key={name}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selected === name }}
                    onPress={() => {
                      onSelect(name);
                      close();
                    }}
                    style={[
                      styles.row,
                      index < group.categories.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: c.dark ? '#303442' : '#ECEEF2',
                      },
                    ]}>
                    <Text style={styles.icon}>{category.icon || '🏷️'}</Text>
                    <Text style={{ color: c.text, flex: 1 }}>{name}</Text>
                    {selected === name && <Text style={{ color: accent, fontSize: 18, fontWeight: '700' }}>✓</Text>}
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </LedgerMotion>
  );
}

const styles = {
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 2 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.36)' },
  screen: { flex: 1, zIndex: 1 },
  header: { minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  search: { marginHorizontal: 20, marginVertical: 10, borderRadius: 13, padding: 13, fontSize: 16 },
  list: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 44, gap: 16 },
  group: { gap: 7 },
  groupTitle: { paddingHorizontal: 6, fontSize: 12, fontWeight: '700', letterSpacing: 0.7, opacity: 0.68 },
  groupBody: { borderRadius: 16, overflow: 'hidden', paddingHorizontal: 14 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 26, fontSize: 19, textAlign: 'center' },
  empty: { minHeight: 72, justifyContent: 'center', padding: 16, borderRadius: 16 },
};
