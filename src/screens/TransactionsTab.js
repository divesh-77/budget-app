import { Text, TextInput, View } from 'react-native';
import { budgetStyles as s } from '../styles/budgetStyles';

export function TransactionsTab({
  data,
  c,
  text,
  card,
  cats,
  historyFilters,
  updateHistoryFilter,
  duplicates,
  filteredTransactions,
  money,
  red,
  chip,
  row,
  entry,
  save,
  onBrowseMerchants,
}) {
  return (
    <>
      <View style={s.between}>
        <Text style={[text, { fontWeight: '700' }]}>Transactions</Text>
        {chip('Merchants', false, onBrowseMerchants)}
      </View>
      <TextInput
        style={[s.input, { backgroundColor: c.card, color: c.text }]}
        value={historyFilters.search}
        onChangeText={value => updateHistoryFilter('search', value)}
        placeholder="Search merchant, category or note"
        placeholderTextColor="#888"
      />
      <View style={s.wrap}>
        {['All', 'expense', 'income'].map(type =>
          chip(
            type === 'All' ? 'All types' : type === 'expense' ? 'Expenses' : 'Income',
            historyFilters.type === type,
            () => updateHistoryFilter('type', type)
          )
        )}
      </View>
      <View style={s.wrap}>
        {['All', ...Object.keys(cats)].map(category =>
          chip(category, historyFilters.category === category, () => updateHistoryFilter('category', category))
        )}
      </View>
      <View style={card}>
        <Text style={text}>Date range</Text>
        <TextInput
          style={[s.input, { backgroundColor: c.soft, color: c.text }]}
          value={historyFilters.startDate}
          onChangeText={value => updateHistoryFilter('startDate', value)}
          placeholder="Start YYYY-MM-DD"
          placeholderTextColor="#888"
        />
        <TextInput
          style={[s.input, { backgroundColor: c.soft, color: c.text }]}
          value={historyFilters.endDate}
          onChangeText={value => updateHistoryFilter('endDate', value)}
          placeholder="End YYYY-MM-DD"
          placeholderTextColor="#888"
        />
        <Text style={text}>Amount range</Text>
        <View style={s.wrap}>
          <TextInput
            style={[s.input, { backgroundColor: c.soft, color: c.text, flex: 1 }]}
            value={historyFilters.minAmount}
            onChangeText={value => updateHistoryFilter('minAmount', value)}
            keyboardType="decimal-pad"
            placeholder="Minimum"
            placeholderTextColor="#888"
          />
          <TextInput
            style={[s.input, { backgroundColor: c.soft, color: c.text, flex: 1 }]}
            value={historyFilters.maxAmount}
            onChangeText={value => updateHistoryFilter('maxAmount', value)}
            keyboardType="decimal-pad"
            placeholder="Maximum"
            placeholderTextColor="#888"
          />
        </View>
      </View>
      <View style={s.wrap}>
        {[
          ['newest', 'Newest'],
          ['oldest', 'Oldest'],
          ['highest', 'Highest amount'],
          ['lowest', 'Lowest amount'],
        ].map(([sort, label]) =>
          chip(label, historyFilters.sort === sort, () => updateHistoryFilter('sort', sort))
        )}
      </View>
      {duplicates.map(i => (
        <View key={'d' + i.id} style={card}>
          {row(`Possible duplicate: ${i.category}`, money(i.amount), red)}
          <View style={s.wrap}>
            {chip('Keep both', false, () =>
              save({ items: data.items.map(x => (x.id === i.id ? { ...x, checked: true } : x)) })
            )}
            {chip('Delete copy', true, () =>
              save({ items: data.items.filter(x => x.id !== i.id) })
            )}
          </View>
        </View>
      ))}
      {filteredTransactions.length === 0 && (
        <View style={card}>
          <Text style={text}>No transactions match these filters.</Text>
        </View>
      )}
      {filteredTransactions.map(entry)}
    </>
  );
}
