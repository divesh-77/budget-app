import { useState } from 'react';
import {  ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { getMerchantSpending, searchMerchants } from '../data/merchants';
import { PressButton as Pressable, MotionModal as Modal, MotionPressable } from './AnimatedUI';

const FILTERS = ['All', 'Recent', 'Favorites', 'Top'];

export function MerchantDirectory({
  visible,
  data,
  c,
  money,
  accent,
  onClose,
  onSelectMerchant,
  onOpenTransaction,
  save,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selectedName, setSelectedName] = useState(null);
  const spend = getMerchantSpending(data.items || []);
  const totals = new Map();
  spend.forEach(item => {
    const key = item.name.toLowerCase();
    totals.set(key, (totals.get(key) || 0) + item.total);
  });
  const counts = new Map();
  (data.items || []).forEach(item => {
    if (item.merchant) {
      const key = item.merchant.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  });
  const savedNames = [
    ...(data.customMerchants || []).map(item => item.name),
    ...(data.favoriteMerchants || []),
    ...(data.recentMerchants || []),
    ...(data.items || []).map(item => item.merchant),
  ].filter(Boolean);
  const knownNames = new Set(searchMerchants('', data.customMerchants).map(item => item.name.toLowerCase()));
  const recordedMerchants = [...new Set(savedNames.map(name => name.toLowerCase()))]
    .filter(name => !knownNames.has(name))
    .map(name => {
      const original = savedNames.find(item => item.toLowerCase() === name);
      return {
        id: `record-${name}`,
        name: original,
        group: 'Other',
        category: 'Other',
        icon: '🏪',
        aliases: [],
      };
    });
  const seenMerchants = new Set();
  const merchants = searchMerchants(query, [...(data.customMerchants || []), ...recordedMerchants]).filter(merchant => {
    const key = merchant.name.toLowerCase();
    if (seenMerchants.has(key)) return false;
    seenMerchants.add(key);
    return true;
  });
  const recent = new Map((data.recentMerchants || []).map((name, index) => [name.toLowerCase(), index]));
  const favorites = new Set((data.favoriteMerchants || []).map(name => name.toLowerCase()));
  const listedMerchants = merchants.filter(merchant => {
    if (filter === 'Recent') return recent.has(merchant.name.toLowerCase());
    if (filter === 'Favorites') return favorites.has(merchant.name.toLowerCase());
    if (filter === 'Top') return (totals.get(merchant.name.toLowerCase()) || 0) > 0;
    return true;
  });
  if (filter === 'Recent') {
    listedMerchants.sort((left, right) => recent.get(left.name.toLowerCase()) - recent.get(right.name.toLowerCase()));
  } else if (filter === 'Top') {
    listedMerchants.sort((left, right) =>
      (totals.get(right.name.toLowerCase()) || 0) - (totals.get(left.name.toLowerCase()) || 0)
    );
  }

  const selectedMerchant = selectedName
    ? merchants.find(merchant => merchant.name === selectedName)
    : null;
  const selectedTransactions = (data.items || [])
    .filter(item => item.merchant?.toLowerCase() === selectedName?.toLowerCase())
    .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime());
  const selectedIsFavorite = selectedName && favorites.has(selectedName.toLowerCase());
  const closeDirectory = () => {
    setSelectedName(null);
    onClose();
  };

  const toggleFavorite = () => {
    const next = selectedIsFavorite
      ? data.favoriteMerchants.filter(name => name.toLowerCase() !== selectedName.toLowerCase())
      : [...data.favoriteMerchants, selectedName];
    save({ favoriteMerchants: next });
  };

  return (
    <Modal visible={visible} presentationStyle="fullScreen" onRequestClose={closeDirectory}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={c.dark ? 'light' : 'dark'} />
        <View style={styles.header}>
          {selectedMerchant ? (
            <MotionPressable accessibilityRole="button" onPress={() => setSelectedName(null)} hitSlop={10}>
              <Text style={{ color: accent, fontSize: 17 }}>‹  Merchants</Text>
            </MotionPressable>
          ) : (
            <MotionPressable accessibilityRole="button" onPress={closeDirectory} hitSlop={10}>
              <Text style={{ color: accent, fontSize: 17 }}>Close</Text>
            </MotionPressable>
          )}
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>
            {selectedMerchant?.name || 'Merchants'}
          </Text>
          <View style={{ width: 44 }} />
        </View>

        {selectedMerchant ? (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={[styles.summary, { backgroundColor: c.card }]}>
              <Text style={styles.merchantIcon}>{selectedMerchant.icon || '🏪'}</Text>
              <Text style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>{selectedMerchant.name}</Text>
              <Text style={{ color: c.text, opacity: 0.68 }}>{selectedMerchant.group}  ·  {selectedMerchant.category}</Text>
              <Text style={{ color: accent, fontSize: 25, fontWeight: '700', marginTop: 8 }}>
                {money(totals.get(selectedMerchant.name.toLowerCase()) || 0)}
              </Text>
              <Text style={{ color: c.text, opacity: 0.68 }}>
                {counts.get(selectedMerchant.name.toLowerCase()) || 0} recorded transactions
              </Text>
              <View style={styles.actions}>
                <DirectoryButton
                  label={selectedIsFavorite ? 'Remove favorite' : 'Add to favorites'}
                  c={c}
                  accent={accent}
                  onPress={toggleFavorite}
                />
                {onSelectMerchant && (
                  <DirectoryButton label="Use for transaction" c={c} accent={accent} onPress={() => {
                    onSelectMerchant(selectedMerchant);
                    closeDirectory();
                  }} />
                )}
              </View>
            </View>
            <Text style={{ color: c.text, fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>
              RECENT TRANSACTIONS
            </Text>
            {selectedTransactions.length === 0 ? (
              <View style={[styles.empty, { backgroundColor: c.card }]}>
                <Text style={{ color: c.text, opacity: 0.7 }}>No transactions recorded for this merchant yet.</Text>
              </View>
            ) : selectedTransactions.map(item => (
              <MotionPressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => {
                  closeDirectory();
                  onOpenTransaction(item);
                }}
                style={[styles.transaction, { backgroundColor: c.card }]}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ color: c.text, fontWeight: '600' }}>{item.category}</Text>
                  <Text style={{ color: c.text, opacity: 0.65 }}>{new Date(item.date).toLocaleDateString()}</Text>
                </View>
                <Text style={{                color: item.type === 'income' ? c.positive : c.negative, fontWeight: '700' }}>
                  {item.type === 'income' ? '+' : '−'} {money(item.amount)}
                </Text>
              </MotionPressable>
            ))}
          </ScrollView>
        ) : (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}>
            <Text style={{ color: c.text, opacity: 0.7, lineHeight: 20 }}>
              Find a merchant, review your spending, and keep frequent places close at hand.
            </Text>
            <TextInput
              accessibilityLabel="Search merchants"
              value={query}
              onChangeText={setQuery}
              placeholder="Search merchants"
              placeholderTextColor={c.muted}
              style={[styles.search, { backgroundColor: c.card, color: c.text }]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {FILTERS.map(value => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === value }}
                  onPress={() => setFilter(value)}
                  style={[styles.filter, { backgroundColor: filter === value ? accent : c.card }]}>
                  <Text style={{ color: filter === value ? c.accentText : c.text, fontWeight: '600' }}>{value}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.listHeader}>
              <Text style={{ color: c.text, fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>
                {filter === 'Top' ? 'TOP SPENDING' : filter.toUpperCase()}
              </Text>
              <Text style={{ color: c.text, opacity: 0.6 }}>{listedMerchants.length} merchants</Text>
            </View>
            {listedMerchants.length === 0 ? (
              <View style={[styles.empty, { backgroundColor: c.card }]}>
                <Text style={{ color: c.text, opacity: 0.7 }}>
                  {filter === 'Favorites' ? 'Favorite a merchant to find it here.' : 'No merchants match your search.'}
                </Text>
              </View>
            ) : listedMerchants.map(merchant => (
              <MotionPressable
                key={merchant.id || merchant.name}
                accessibilityRole="button"
                accessibilityLabel={`View ${merchant.name}`}
                onPress={() => setSelectedName(merchant.name)}
                style={[styles.merchantRow, { backgroundColor: c.card }]}>
                <View style={[styles.merchantBadge, { backgroundColor: c.soft }]}>
                  <Text style={{ fontSize: 20 }}>{merchant.icon || '🏪'}</Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ color: c.text, fontWeight: '600' }}>{merchant.name}</Text>
                  <Text style={{ color: c.text, opacity: 0.65, fontSize: 12 }}>{merchant.group} · {merchant.category}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 3 }}>
                  <Text style={{ color: c.text, fontWeight: '600' }}>
                    {totals.has(merchant.name.toLowerCase()) ? money(totals.get(merchant.name.toLowerCase())) : '—'}
                  </Text>
                  <Text style={{ color: c.text, opacity: 0.6, fontSize: 11 }}>›</Text>
                </View>
              </MotionPressable>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function DirectoryButton({ label, c, accent, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.actionButton, { backgroundColor: c.soft }]}>
      <Text style={{ color: accent, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = {
  header: { minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  content: { padding: 20, gap: 12, paddingBottom: 48 },
  summary: { borderRadius: 20, padding: 20, alignItems: 'center', gap: 5 },
  merchantIcon: { fontSize: 38, marginBottom: 4 },
  actions: { width: '100%', gap: 8, marginTop: 10 },
  actionButton: { borderRadius: 13, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  transaction: { minHeight: 66, borderRadius: 15, paddingHorizontal: 15, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12 },
  search: { borderRadius: 14, padding: 14, fontSize: 16 },
  filters: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  filter: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  merchantRow: { minHeight: 68, borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  merchantBadge: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  empty: { minHeight: 72, borderRadius: 15, padding: 16, justifyContent: 'center' },
};
