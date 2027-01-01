import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CATEGORIES as DEFAULT_CATS, CATEGORY_ICONS as DEFAULT_ICONS, NEED_CATEGORY_NAMES as NEEDS } from './constants/budget';
import { COLORS, THEMES } from './theme/theme';
import { formatMoney, parseAmount, sumAmounts as sum } from './utils/financial';
import { getDuplicateTransactions, getLastSevenDays, getMonthSummary } from './utils/calculations';
import { cancelAllNotifications, cancelBillReminder, scheduleBillReminder } from './services/notifications';
import { useBudgetData } from './hooks/useBudgetData';
import { Grow, MotionPressable, Slide, Tap } from './components/AnimatedUI';
import { MotionProvider } from './components/MotionPreferences';
import { Profile } from './components/Profile';
import { ProgressBar, SelectionChip, SummaryRow } from './components/FinancialCards';
import { TransactionDetails } from './components/TransactionDetails';
import { CategoryManager } from './components/CategoryManager';
import { applyTransactionEdit, duplicateTransaction, filterAndSortTransactions, getDefaultExpenseCategory, resolveTransactionCategory } from './utils/transactions';

const GREEN = COLORS.green;
const RED = COLORS.red;
const BLUE = COLORS.blue;

export default function Budget({ tab }) {
  const { data, save, persist, setTheme } = useBudgetData();
  const [form, setForm] = useState(null); // { kind, goal }
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Food');
  const [note, setNote] = useState('');
  const [splitCat, setSplitCat] = useState(null);
  const [splitAmount, setSplitAmount] = useState('');
  const [fav, setFav] = useState(false);
  const [due, setDue] = useState(new Date());
  const [repeat, setRepeat] = useState('monthly');
  const [view, setView] = useState('Goals');
  const [page, setPage] = useState('Limits');
  const [cut, setCut] = useState('');
  const [extra, setExtra] = useState('');
  const [entryDate, setEntryDate] = useState(new Date());
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [deletedTransaction, setDeletedTransaction] = useState(null);
  const [historyFilters, setHistoryFilters] = useState({
    search: '', category: 'All', type: 'All', startDate: '', endDate: '',
    minAmount: '', maxAmount: '', sort: 'newest',
  });
  const [categoryManagerVisible, setCategoryManagerVisible] = useState(false);
  const [subcategory, setSubcategory] = useState('');
  const [manualCategory, setManualCategory] = useState(false);

  useEffect(() => {
    if (data) setTheme(data.dark);
  }, [data, setTheme]);

  if (!data) return null;

  const CATS = data.categories || DEFAULT_CATS;
  const ICONS = Object.fromEntries(Object.entries(CATS).map(([name, value]) =>
    [name, value.icon || DEFAULT_ICONS[name] || '🏷️']
  ));
  ICONS.Income = DEFAULT_ICONS.Income;
  const c = data.dark ? THEMES.dark : THEMES.light;
  const money = n => formatMoney(n);
  const profileName = data.profile?.name?.trim() || data.profile?.username?.trim();
  const hour = new Date().getHours();
  const greeting = (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + (profileName ? `, ${profileName.split(/\s+/)[0]}` : '');
  const text = { color: c.text, fontSize: 16 };
  const card = [s.card, { backgroundColor: c.card }];
  const open = (kind, goal) => {
    setAmount('');
    setName('');
    setNote('');
    setSplitCat(null);
    setSplitAmount('');
    setFav(false);
    // eslint-disable-next-line react-hooks/purity
    setDue(new Date(Date.now() + 3600000));
    setEntryDate(new Date());
    setRepeat('monthly');
    setSubcategory('');
    setManualCategory(false);
    if (!CATS[cat]) setCat(getDefaultExpenseCategory(CATS));
    setForm({ kind, goal });
  };
  const openTransaction = transaction => setSelectedTransaction(transaction);
  const editTransaction = transaction => {
    setSelectedTransaction(null);
    setAmount(String(transaction.amount));
    setCat(
      transaction.type === 'income' || !CATS[transaction.category]
        ? getDefaultExpenseCategory(CATS)
        : transaction.category
    );
    setNote(transaction.note || '');
    setEntryDate(new Date(transaction.date));
    setFav(false);
    setSplitCat(null);
    setSplitAmount('');
    setSubcategory(transaction.subcategory || '');
    setManualCategory(true);
    setForm({ kind: transaction.type, item: transaction });
  };
  const deleteTransaction = transaction => {
    confirmDelete(() => {
      const index = data.items.findIndex(item => item.id === transaction.id);
      setDeletedTransaction({ item: transaction, index });
      save({ items: data.items.filter(item => item.id !== transaction.id) });
      setSelectedTransaction(null);
    });
  };
  const undoDelete = () => {
    if (!deletedTransaction) return;
    const items = [...data.items];
    items.splice(Math.max(0, deletedTransaction.index), 0, deletedTransaction.item);
    save({ items });
    setDeletedTransaction(null);
  };
  const duplicateSelectedTransaction = transaction => {
    save({ items: [duplicateTransaction(transaction), ...data.items] });
    setSelectedTransaction(null);
  };
  const saveCategories = change => {
    let items = data.items;
    if (change.renamedCategory) {
      items = items.map(item => item.category === change.renamedCategory.from
        ? { ...item, category: change.renamedCategory.to }
        : item);
    }
    if (change.deletedCategory) {
      items = items.map(item => item.category === change.deletedCategory.from
        ? { ...item, category: change.deletedCategory.to }
        : item);
    }
    save({ categories: change.categories, items });
  };
  const confirmDelete = action =>
    Alert.alert('Delete this?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: action }]);

  const submit = async () => {
    const value = parseAmount(amount);
    if (form.kind !== 'rule' && !(value > 0)) return Alert.alert('Enter an amount above 0');
    // eslint-disable-next-line react-hooks/purity
    const id = Date.now().toString();
    const { kind, goal } = form;
    if (kind === 'budget') save({ budget: value });
    else if (kind === 'limit') save({ limits: { ...data.limits, [goal]: value } });
    else if (kind === 'goal') save({ goals: [...data.goals, { id, name: name.trim() || 'My goal', target: value, saved: 0 }] });
    else if (kind === 'deposit') save({ goals: data.goals.map(g => (g.id === goal ? { ...g, saved: g.saved + value } : g)) });
    else if (kind === 'payday') {
      if (!(Number.isInteger(value) && value <= 31)) return Alert.alert('Enter a day from 1 to 31');
      save({ payday: value });
    } else if (kind === 'debt') save({ debts: [...(data.debts || []), { id, name: name.trim() || 'Debt', total: value, paid: 0 }] });
    else if (kind === 'pay') save({ debts: data.debts.map(d => (d.id === goal ? { ...d, paid: Math.min(d.total, d.paid + value) } : d)) });
    else if (kind === 'bill') {
      const date = new Date(due);
      date.setSeconds(0, 0);
      if (repeat === 'once' && date <= new Date()) return Alert.alert('Pick a time in the future');
      if (repeat === 'monthly' && date.getDate() > 28) return Alert.alert('For monthly bills, pick a day from 1 to 28');
      const title = name.trim() || 'Bill';
      let notice = null;
      try {
        notice = await scheduleBillReminder(title, date, repeat);
      } catch {}
      if (!notice) Alert.alert('Saved without a reminder', 'Notifications are not available or not allowed.');
      save({ bills: [...(data.bills || []), { id, name: title, amount: value, repeat, date: date.toISOString(), day: date.getDate(), month: repeat === 'yearly' ? date.getMonth() + 1 : null, notice }] });
    } else if (kind === 'rule') {
      if (!name.trim()) return Alert.alert('Enter a word to match');
      save({ rules: [...(data.rules || []), { id, word: name.trim().toLowerCase(), category: cat }] });
    } else if (form.item) {
      const category = resolveTransactionCategory({
        type: kind,
        selectedCategory: cat,
        note,
        rules: data.rules || [],
        categories: CATS,
        manualOverride: manualCategory,
      });
      save({
        items: applyTransactionEdit(data.items, form.item.id, {
          type: kind,
          category,
          subcategory,
          amount: value,
          note,
          date: entryDate.toISOString(),
        }),
      });
    } else {
      const category = resolveTransactionCategory({
        type: kind,
        selectedCategory: cat,
        note,
        rules: data.rules || [],
        categories: CATS,
        manualOverride: manualCategory,
      });
      const base = { type: kind, note: note.trim(), subcategory: subcategory || null, date: entryDate.toISOString() };
      const part = kind === 'expense' && splitCat ? Number(splitAmount.replace(/,/g, '')) : 0;
      if (splitCat && kind === 'expense' && !(part > 0 && part < value)) return Alert.alert('The split amount must be above 0 and less than the total');
      const added = [{ ...base, id, category, amount: value - part }];
      if (part) added.push({ ...base, id: id + 's', category: splitCat, amount: part });
      const favorites = data.favorites || [];
      save({
        items: [...added, ...data.items],
        favorites: fav ? [...favorites, { id, type: kind, category, amount: value, note: note.trim() }] : favorites,
      });
    }
    setForm(null);
  };

  const today = new Date();
  const { expenses, spent, income } = getMonthSummary(data.items, today);

  // Last 7 days, for the chart
  const days = getLastSevenDays(data.items, today);
  const top = Math.max(1, ...days.map(d => Math.max(d.in, d.out)));

  const needs = sum(expenses.filter(i => NEEDS.includes(i.category)));
  const rule = [['Needs (50%)', needs, 0.5], ['Wants (30%)', spent - needs, 0.3], ['Savings (20%)', Math.max(0, income - spent), 0.2]];

  const entry = i => (
    <Tap
      key={i.id}
      style={[card, s.between]}
      onPress={() => openTransaction(i)}
      onLongPress={() => deleteTransaction(i)}>
      <Text style={text}>{ICONS[i.category]}  {i.category}{'\n'}{new Date(i.date).toLocaleDateString()}</Text>
      <Text style={[text, { color: i.type === 'income' ? GREEN : RED }]}>{i.type === 'income' ? '+' : '-'} {money(i.amount)}</Text>
    </Tap>
  );

  const logFavorite = f => {
    // eslint-disable-next-line react-hooks/purity
    const item = { ...f, id: Date.now().toString(), date: new Date().toISOString() };
    save({ items: [item, ...data.items] });
  };

  // Same type, category, amount and day, unless you already kept it
  const duplicates = getDuplicateTransactions(data.items);

  // Payday countdown (short months use their last day)
  const payDate = m => new Date(today.getFullYear(), m, Math.min(data.payday, new Date(today.getFullYear(), m + 1, 0).getDate()));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const next = data.payday && (payDate(today.getMonth()) > start ? payDate(today.getMonth()) : payDate(today.getMonth() + 1));
  const wait = data.payday ? Math.round((next - start) / 86400000) : 0;

  // Money in and out since the last payday, even if that was last month
  const last = data.payday && (payDate(today.getMonth()) <= start ? payDate(today.getMonth()) : payDate(today.getMonth() - 1));
  const cycle = data.items.filter(i => new Date(i.date) >= last);
  const remaining = sum(cycle.filter(i => i.type === 'income')) - sum(cycle.filter(i => i.type === 'expense'));

  const bills = data.bills || [];
  // Bills saved earlier have no repeat or time, so work them out
  const repeatOf = b => b.repeat || (b.month ? 'yearly' : 'monthly');
  const monthly = sum(bills.filter(b => repeatOf(b) === 'monthly'));
  const yearly = sum(bills.filter(b => repeatOf(b) === 'yearly'));
  const when = b => {
    const time = b.date ? new Date(b.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:00';
    if (repeatOf(b) === 'once') return `Once on ${new Date(b.date).toLocaleDateString()} at ${time}`;
    return repeatOf(b) === 'yearly' ? `Yearly on ${b.day}/${b.month} at ${time}` : `Monthly on day ${b.day} at ${time}`;
  };
  const removeBill = b =>
    confirmDelete(() => {
      cancelBillReminder(b.notice);
      save({ bills: bills.filter(x => x.id !== b.id) });
    });

  // Analysis: compare months and average them
  const num = t => parseAmount(t) || 0;
  const lastDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastSpent = sum(data.items.filter(i => i.type === 'expense' && new Date(i.date).getMonth() === lastDate.getMonth() && new Date(i.date).getFullYear() === lastDate.getFullYear()));
  const months = Math.max(1, new Set(data.items.map(i => new Date(i.date).toISOString().slice(0, 7))).size);
  const avgIn = sum(data.items.filter(i => i.type === 'income')) / months;
  const avgOut = sum(data.items.filter(i => i.type === 'expense')) / months;
  const net = avgIn - avgOut;
  const balance = net * months;
  const biggest = Object.keys(CATS)
    .map(k => [k, sum(expenses.filter(i => i.category === k))])
    .sort((a, b) => b[1] - a[1])[0];
  const over = Object.keys(CATS).filter(k => {
    const limit = CATS[k]?.budget || data.limits?.[k] || 0;
    return limit && sum(expenses.filter(i => i.category === k)) > limit;
  });
  const debtLeft = (data.debts || []).reduce((t, d) => t + d.total - d.paid, 0);

  // Score out of 100: saving (40), staying inside limits (30), debt (30)
  const rate = income ? Math.max(0, (income - spent) / income) : 0;
  const score = Math.round(
    Math.min(rate / 0.2, 1) * 40 + Math.max(0, 30 - over.length * 10) + (debtLeft ? Math.max(0, 30 - (debtLeft / Math.max(avgIn, 1)) * 5) : 30)
  );

  const tips = [
    biggest[1] > 0 && `${biggest[0]} is your biggest cost this month (${money(biggest[1])}).`,
    income > 0 && `You are keeping ${Math.round(rate * 100)}% of this month's income. A common target is 20%.`,
    over.length > 0 && `Over limit: ${over.join(', ')}.`,
    lastSpent > 0 && `Spending so far is ${Math.round((spent / lastSpent) * 100)}% of last month's total.`,
    debtLeft > 0 && `You still owe ${money(debtLeft)}.`,
  ].filter(Boolean);

  // What-if: spend less and/or earn more each month
  const whatIf = net + (avgOut * Math.min(num(cut), 100)) / 100 + num(extra);

  const bar = (part, color) => (
    <ProgressBar progress={part} color={color} backgroundColor={c.soft} />
  );
  const row = (left, right, color) => (
    <SummaryRow left={left} right={right} color={color} textStyle={text} />
  );
  const chip = (label, on, press) => (
    <SelectionChip
      key={label}
      label={label}
      selected={on}
      onPress={press}
      selectedColor={BLUE}
      inactiveColor={c.soft}
      textStyle={text}
    />
  );
  const updateHistoryFilter = (key, value) =>
    setHistoryFilters(current => ({ ...current, [key]: value }));
  const filteredTransactions = filterAndSortTransactions(data.items, historyFilters);

  return (
    <MotionProvider>
    <SafeAreaView edges={['top']} style={[s.screen, { backgroundColor: c.bg }]}>
      <View style={[s.between, s.pad]}>
        <Text style={[s.title, { color: c.text }]}>{tab}</Text>
        {tab === 'Home' && (
          <Profile data={data} c={c} onSave={persist} />
        )}
      </View>

      <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 120 }]}>
        <Slide key={tab}>
          {tab === 'Home' && (
            <>
              <Text style={[text, { fontSize: 19, fontWeight: '700', marginBottom: 4 }]}>{greeting}</Text>
              <Tap style={card} onPress={() => open('budget')}>
                <Text style={text}>{data.budget ? 'Left this month' : 'Tap to set a monthly budget'}</Text>
                <Text style={[s.title, { color: spent > data.budget && data.budget ? RED : GREEN }]}>{money(data.budget ? data.budget - spent : 0)}</Text>
                {bar(data.budget ? spent / data.budget : 0, spent > data.budget ? RED : GREEN)}
                {row('Income', money(income), GREEN)}
                {row('Spent', money(spent), RED)}
              </Tap>
              <Tap style={card} onPress={() => open('payday')}>
                {data.payday ? (
                  <>
                    {row('Next payday', `${wait} day${wait === 1 ? '' : 's'}`)}
                    {row('Left until then', money(remaining), remaining < 0 ? RED : GREEN)}
                    {row('Per day', money(Math.max(0, remaining) / wait))}
                  </>
                ) : (
                  <Text style={text}>Tap to set your payday</Text>
                )}
              </Tap>
              <View style={s.wrap}>
                {chip('+ Expense', true, () => open('expense'))}
                {chip('+ Income', false, () => open('income'))}
              </View>
              {(data.favorites || []).length > 0 && (
                <>
                  <Text style={text}>Favorites (tap to log, hold to remove)</Text>
                  <View style={s.wrap}>
                    {data.favorites.map(f => (
                      <Tap key={f.id} style={[s.chip, { backgroundColor: c.card }]} onPress={() => logFavorite(f)} onLongPress={() => confirmDelete(() => save({ favorites: data.favorites.filter(x => x.id !== f.id) }))}>
                        <Text style={text}>{ICONS[f.category]} {f.note || f.category} {money(f.amount)}</Text>
                      </Tap>
                    ))}
                  </View>
                </>
              )}
              <Text style={text}>Recent</Text>
              {data.items.slice(0, 3).map(entry)}
              <View style={card}>
                <Text style={text}>Last 7 days</Text>
                <View style={s.chart}>
                  {days.map(d => (
                    <View key={d.label} style={s.day}>
                      <View style={s.pair}>
                        <Grow side="height" to={(d.in / top) * 100} style={[s.column, { backgroundColor: GREEN }]} />
                        <Grow side="height" to={(d.out / top) * 100} style={[s.column, { backgroundColor: RED }]} />
                      </View>
                      <Text style={{ color: c.text }}>{d.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}

          {tab === 'History' && (
            <>
              <TextInput
                style={[s.input, { backgroundColor: c.card, color: c.text }]}
                value={historyFilters.search}
                onChangeText={value => updateHistoryFilter('search', value)}
                placeholder="Search category or note"
                placeholderTextColor="#888"
              />
              <View style={s.wrap}>
                {['All', 'expense', 'income'].map(type =>
                  chip(type === 'All' ? 'All types' : type === 'expense' ? 'Expenses' : 'Income', historyFilters.type === type, () => updateHistoryFilter('type', type))
                )}
              </View>
              <View style={s.wrap}>
                {['All', ...Object.keys(CATS)].map(category =>
                  chip(category, historyFilters.category === category, () => updateHistoryFilter('category', category))
                )}
              </View>
              <View style={card}>
                <Text style={text}>Date range</Text>
                <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={historyFilters.startDate} onChangeText={value => updateHistoryFilter('startDate', value)} placeholder="Start YYYY-MM-DD" placeholderTextColor="#888" />
                <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={historyFilters.endDate} onChangeText={value => updateHistoryFilter('endDate', value)} placeholder="End YYYY-MM-DD" placeholderTextColor="#888" />
                <Text style={text}>Amount range</Text>
                <View style={s.wrap}>
                  <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text, flex: 1 }]} value={historyFilters.minAmount} onChangeText={value => updateHistoryFilter('minAmount', value)} keyboardType="decimal-pad" placeholder="Minimum" placeholderTextColor="#888" />
                  <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text, flex: 1 }]} value={historyFilters.maxAmount} onChangeText={value => updateHistoryFilter('maxAmount', value)} keyboardType="decimal-pad" placeholder="Maximum" placeholderTextColor="#888" />
                </View>
              </View>
              <View style={s.wrap}>
                {[
                  ['newest', 'Newest'],
                  ['oldest', 'Oldest'],
                  ['highest', 'Highest amount'],
                  ['lowest', 'Lowest amount'],
                ].map(([sort, label]) => chip(label, historyFilters.sort === sort, () => updateHistoryFilter('sort', sort)))}
              </View>
              {duplicates.map(i => (
                <View key={'d' + i.id} style={card}>
                  {row(`Possible duplicate: ${i.category}`, money(i.amount), RED)}
                  <View style={s.wrap}>
                    {chip('Keep both', false, () => save({ items: data.items.map(x => (x.id === i.id ? { ...x, checked: true } : x)) }))}
                    {chip('Delete copy', true, () => save({ items: data.items.filter(x => x.id !== i.id) }))}
                  </View>
                </View>
              ))}
              {filteredTransactions.length === 0 && (
                <View style={card}><Text style={text}>No transactions match these filters.</Text></View>
              )}
              {filteredTransactions.map(entry)}
            </>
          )}

          {tab === 'Budgets' && (
            <>
              <View style={s.wrap}>
                {['Limits', 'Insights', 'Forecast'].map(p => chip(p, page === p, () => setPage(p)))}
                {chip('Categories', false, () => setCategoryManagerVisible(true))}
              </View>
              {page === 'Insights' && (
                income + spent === 0 ? (
                  <Text style={text}>Add some income and expenses this month to see your score.</Text>
                ) : (
                  <>
                    <View style={card}>
                      {row('Financial score', `${score} / 100`)}
                      {bar(score / 100, score < 50 ? RED : GREEN)}
                    </View>
                    <View style={card}>
                      {row('This month', money(spent))}
                      {row('Last month', money(lastSpent))}
                      {row('Average per day', money(spent / today.getDate()))}
                    </View>
                    {tips.map(t => (
                      <View key={t} style={card}>
                        <Text style={text}>💡 {t}</Text>
                      </View>
                    ))}
                  </>
                )
              )}
              {page === 'Forecast' && (
                <>
                  <View style={card}>
                    {row('Balance now', money(balance))}
                    {[3, 6, 12].map(m => <View key={m}>{row(`In ${m} months`, money(balance + net * m), balance + net * m < 0 ? RED : GREEN)}</View>)}
                    <Text style={text}>Estimate based on your monthly average. It gets better with more history.</Text>
                  </View>
                  <View style={card}>
                    <Text style={text}>What if I…</Text>
                    <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={cut} onChangeText={setCut} keyboardType="number-pad" placeholder="Spend less by (%)" placeholderTextColor="#888" />
                    <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={extra} onChangeText={setExtra} keyboardType="number-pad" placeholder="Earn extra per month" placeholderTextColor="#888" />
                    {row('Saved per month', money(whatIf), whatIf < 0 ? RED : GREEN)}
                    {row('In 12 months', money(balance + whatIf * 12))}
                    {data.goals.map(g => (
                      <View key={g.id}>
                        {row(g.name, g.saved >= g.target ? 'Reached' : whatIf > 0 ? `${Math.ceil((g.target - g.saved) / whatIf)} months` : 'Not on track')}
                      </View>
                    ))}
                  </View>
                </>
              )}
              {page === 'Limits' && (
                <>
              {Object.entries(CATS).map(([k, category]) => {
                const total = sum(expenses.filter(i => i.category === k));
                const limit = category.budget || data.limits?.[k] || 0;
                const color = category.color || '#94A3B8';
                return (
                  <Tap key={k} style={card} onPress={() => open('limit', k)}>
                    {row(`${ICONS[k]}  ${k}`, limit ? `${money(total)} / ${money(limit)}` : 'Set limit')}
                    {bar(limit ? total / limit : 0, limit && total > limit ? RED : color)}
                  </Tap>
                );
              })}
              <View style={card}>
                <Text style={text}>50/30/20 plan</Text>
                {rule.map(([label, value, share]) => (
                  <View key={label} style={s.group}>
                    {row(label, `${money(value)} / ${money(income * share)}`)}
                    {bar(income ? value / (income * share) : 0, BLUE)}
                  </View>
                ))}
              </View>
                </>
              )}
            </>
          )}

          {tab === 'Goals' && (
            <>
              <View style={s.wrap}>{['Goals', 'Bills', 'Debts'].map(v => chip(v, view === v, () => setView(v)))}</View>
              {view === 'Goals' && (
                <>
              {chip('+ New goal', true, () => open('goal'))}
              {data.goals.map(g => (
                <Tap key={g.id} style={card} onPress={() => open('deposit', g.id)} onLongPress={() => confirmDelete(() => save({ goals: data.goals.filter(x => x.id !== g.id) }))}>
                  {row(g.name, `${money(g.saved)} / ${money(g.target)}`)}
                  {bar(g.saved / g.target, GREEN)}
                </Tap>
              ))}
              <Text style={text}>Tap a goal to add money. Press and hold to delete.</Text>
                </>
              )}
              {view === 'Bills' && (
                <>
                  <View style={card}>
                    {row('Monthly bills', money(monthly))}
                    {row('Yearly costs', money(yearly))}
                    {row('True cost per month', money(monthly + yearly / 12))}
                    {row('Set aside for yearly', money(yearly / 12))}
                  </View>
                  {chip('+ New bill', true, () => open('bill'))}
                  {bills.map(b => (
                    <Tap key={b.id} style={card} onLongPress={() => removeBill(b)}>
                      {row(b.name, money(b.amount))}
                      <Text style={text}>{when(b)}{b.notice ? '  🔔' : ''}</Text>
                    </Tap>
                  ))}
                </>
              )}
              {view === 'Debts' && (
                <>
                  {chip('+ New debt', true, () => open('debt'))}
                  {(data.debts || []).map(d => (
                    <Tap key={d.id} style={card} onPress={() => open('pay', d.id)} onLongPress={() => confirmDelete(() => save({ debts: data.debts.filter(x => x.id !== d.id) }))}>
                      {row(d.name, `${money(d.total - d.paid)} left`)}
                      {bar(d.paid / d.total, GREEN)}
                    </Tap>
                  ))}
                  <Text style={text}>Tap a debt to record a payment.</Text>
                </>
              )}
            </>
          )}

          {tab === 'Settings' && (
            <>
              {chip(data.dark ? '☀️ Switch to light mode' : '🌙 Switch to dark mode', false, () => save({ dark: !data.dark }))}
              <Text style={text}>Category rules (hold to delete)</Text>
              {(data.rules || []).map(r => (
                <Tap key={r.id} style={card} onLongPress={() => confirmDelete(() => save({ rules: data.rules.filter(x => x.id !== r.id) }))}>
                  {row(`Note has "${r.word}"`, r.category)}
                </Tap>
              ))}
              {chip('+ New rule', true, () => open('rule'))}
              {chip('Reset all data', false, () => confirmDelete(() => {
                cancelAllNotifications();
                save({ profile: null, budget: 0, items: [], goals: [], limits: {}, favorites: [], rules: [], bills: [], debts: [], payday: 0 });
              }))}
            </>
          )}
        </Slide>
      </ScrollView>

      {deletedTransaction && (
        <View style={[s.undo, { backgroundColor: c.card }]}>
          <Text style={text}>Transaction deleted</Text>
          <SelectionChip
            label="Undo"
            selected
            onPress={undoDelete}
            selectedColor={BLUE}
            inactiveColor={c.soft}
            textStyle={text}
          />
        </View>
      )}

      <CategoryManager
        visible={categoryManagerVisible}
        data={{ ...data, categories: CATS }}
        c={c}
        money={money}
        onClose={() => setCategoryManagerVisible(false)}
        onSave={change => {
          saveCategories(change);
          setCategoryManagerVisible(false);
        }}
      />

      <TransactionDetails
        transaction={selectedTransaction}
        c={c}
        money={money}
        onClose={() => setSelectedTransaction(null)}
        onEdit={() => editTransaction(selectedTransaction)}
        onDuplicate={() => duplicateSelectedTransaction(selectedTransaction)}
        onDelete={() => deleteTransaction(selectedTransaction)}
      />

      {(tab === 'Home' || tab === 'History') && (
        <View style={s.fab}>{chip('+ Add', true, () => open('expense'))}</View>
      )}

      <Modal visible={!!form} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior="padding" style={s.shade}>
          <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.sheet, { backgroundColor: c.card }]}>
            <Text style={[text, s.center]}>{{ payday: 'Your payday', bill: 'New bill', debt: 'New debt', pay: 'Record payment', rule: 'New rule', limit: 'Category limit', budget: 'Monthly budget', goal: 'New goal', deposit: 'Add to goal', expense: 'New expense', income: 'New income' }[form?.kind]}</Text>
            {(form?.kind === 'expense' || form?.kind === 'income') && (
              <View style={s.wrap}>
                {['expense', 'income'].map(k => chip(k === 'expense' ? 'Expense' : 'Income', form.kind === k, () => {
                  setForm(current => ({ ...current, kind: k }));
                  if (k === 'income') {
                    setSubcategory('');
                    setSplitCat(null);
                    setSplitAmount('');
                  } else if (!CATS[cat]) {
                    setCat(getDefaultExpenseCategory(CATS));
                  }
                }))}
              </View>
            )}
            {(form?.kind === 'expense' || form?.kind === 'rule') && <View style={s.wrap}>{Object.keys(CATS).map(k => chip(k, cat === k, () => { setCat(k); setManualCategory(true); setSubcategory(''); }))}</View>}
            {form?.kind === 'expense' && (CATS[cat]?.subcategories || []).length > 0 && (
              <>
                <Text style={text}>Subcategory</Text>
                <View style={s.wrap}>
                  {CATS[cat].subcategories.map(value => chip(value, subcategory === value, () => setSubcategory(subcategory === value ? '' : value)))}
                </View>
              </>
            )}
            {['goal', 'bill', 'debt'].includes(form?.kind) && <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={name} onChangeText={setName} placeholder="Name" placeholderTextColor="#888" />}
            {form?.kind === 'rule' ? (
              <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={name} onChangeText={setName} placeholder="Word, e.g. uber" placeholderTextColor="#888" />
            ) : (
            <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={form?.kind === 'payday' ? 'Day of month (1-31)' : 'Amount'} placeholderTextColor="#888" />
            )}
            {(form?.kind === 'expense' || form?.kind === 'income') && (
              <>
                <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={note} onChangeText={setNote} placeholder="Note (optional)" placeholderTextColor="#888" />
                <Text style={text}>Date and time</Text>
                <DateTimePicker
                  value={entryDate}
                  mode="datetime"
                  display="spinner"
                  themeVariant={data.dark ? 'dark' : 'light'}
                  onChange={(event, date) => date && setEntryDate(date)}
                />
                {chip(fav ? '★ Will save as favorite' : '☆ Save as favorite', fav, () => setFav(!fav))}
              </>
            )}
            {form?.kind === 'expense' && (
              <>
                <Text style={text}>Split part into (optional)</Text>
                <View style={s.wrap}>{Object.keys(CATS).map(k => chip(k, splitCat === k, () => setSplitCat(splitCat === k ? null : k)))}</View>
                {splitCat && <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={splitAmount} onChangeText={setSplitAmount} keyboardType="decimal-pad" placeholder={`Amount for ${splitCat}`} placeholderTextColor="#888" />}
              </>
            )}
            {form?.kind === 'bill' && (
              <>
                <View style={s.wrap}>{['once', 'monthly', 'yearly'].map(r => chip(r[0].toUpperCase() + r.slice(1), repeat === r, () => setRepeat(r)))}</View>
                <Text style={text}>Remind me on</Text>
                <DateTimePicker value={due} mode="datetime" display="spinner" themeVariant={data.dark ? 'dark' : 'light'} onChange={(e, d) => d && setDue(d)} />
              </>
            )}
            {chip('Save', true, submit)}
            {chip('Cancel', false, () => setForm(null))}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
    </MotionProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  pad: { paddingHorizontal: 20, paddingVertical: 8 },
  title: { fontSize: 30, fontWeight: '800' },
  card: { borderRadius: 20, padding: 18, gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18 },
  center: { textAlign: 'center' },
  white: { color: '#fff' },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  group: { gap: 6 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  day: { alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 100 },
  column: { width: 10, borderRadius: 4 },
  fab: { position: 'absolute', right: 20, bottom: 100 },
  undo: { position: 'absolute', left: 20, right: 20, bottom: 100, borderRadius: 18, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' },
  scroll: { flexGrow: 0, maxHeight: '85%' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, gap: 12 },
  input: { borderRadius: 14, padding: 16, fontSize: 20 },
});
