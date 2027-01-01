import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES as DEFAULT_CATS, CATEGORY_ICONS as DEFAULT_ICONS, NEED_CATEGORY_NAMES as NEEDS } from './constants/budget';
import { COLORS, THEMES } from './theme/theme';
import { formatMoney, parseAmount, sumAmounts as sum } from './utils/financial';
import { getDuplicateTransactions, getLastSevenDays, getMonthSummary } from './utils/calculations';
import { cancelBillReminder, scheduleBillReminder } from './services/notifications';
import { useBudgetData } from './hooks/useBudgetData';
import { Slide, Tap } from './components/AnimatedUI';
import { MotionProvider } from './components/MotionPreferences';
import { Profile } from './components/Profile';
import { ProgressBar, SelectionChip, SummaryRow } from './components/FinancialCards';
import { TransactionDetails } from './components/TransactionDetails';
import { CategoryManager } from './components/CategoryManager';
import { EntryModal } from './components/EntryModal';
import { duplicateTransaction, filterAndSortTransactions } from './utils/transactions';
import { applyCategoryChange } from './utils/categories';
import { budgetStyles as s } from './styles/budgetStyles';
import { DashboardTab } from './screens/DashboardTab';
import { TransactionsTab } from './screens/TransactionsTab';
import { BudgetsTab } from './screens/BudgetsTab';
import { GoalsTab } from './screens/GoalsTab';
import { SettingsTab } from './screens/SettingsTab';

const GREEN = COLORS.green;
const RED = COLORS.red;
const BLUE = COLORS.blue;

export default function Budget({ tab }) {
  const { data, save, persist, setTheme } = useBudgetData();
  const [form, setForm] = useState(null);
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

  useEffect(() => {
    if (data) setTheme(data.dark);
  }, [data, setTheme]);

  if (!data) return null;

  const CATS = data.categories || DEFAULT_CATS;
  const ICONS = Object.fromEntries(Object.entries(CATS).map(([k, value]) =>
    [k, value.icon || DEFAULT_ICONS[k] || '🏷️']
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
    setForm({ kind, goal });
  };

  const confirmDelete = action =>
    Alert.alert('Delete this?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: action }]);

  const openTransaction = transaction => setSelectedTransaction(transaction);
  const editTransaction = transaction => {
    setSelectedTransaction(null);
    setAmount(String(transaction.amount));
    setCat(transaction.category);
    setNote(transaction.note || '');
    setEntryDate(new Date(transaction.date));
    setFav(false);
    setSplitCat(null);
    setSplitAmount('');
    setSubcategory(transaction.subcategory || '');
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
  const saveCategories = change => save(applyCategoryChange(data, change));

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
      const category = kind === 'income' ? 'Income' : cat;
      save({
        items: data.items.map(item => item.id === form.item.id
          ? { ...item, type: kind, category, subcategory: subcategory || null, amount: value, note: note.trim(), date: entryDate.toISOString() }
          : item),
      });
    } else {
      const match = (data.rules || []).find(r => note.toLowerCase().includes(r.word));
      const category = kind === 'income' ? 'Income' : match ? match.category : cat;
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
  const days = getLastSevenDays(data.items, today);
  const top = Math.max(1, ...days.map(d => Math.max(d.in, d.out)));
  const needs = sum(expenses.filter(i => NEEDS.includes(i.category)));
  const rule = [['Needs (50%)', needs, 0.5], ['Wants (30%)', spent - needs, 0.3], ['Savings (20%)', Math.max(0, income - spent), 0.2]];

  const entry = i => (
    <Tap key={i.id} style={[card, s.between]} onPress={() => openTransaction(i)} onLongPress={() => deleteTransaction(i)}>
      <Text style={text}>{ICONS[i.category]}  {i.category}{'\n'}{new Date(i.date).toLocaleDateString()}</Text>
      <Text style={[text, { color: i.type === 'income' ? GREEN : RED }]}>{i.type === 'income' ? '+' : '-'} {money(i.amount)}</Text>
    </Tap>
  );

  const logFavorite = f => {
    // eslint-disable-next-line react-hooks/purity
    const item = { ...f, id: Date.now().toString(), date: new Date().toISOString() };
    save({ items: [item, ...data.items] });
  };

  const duplicates = getDuplicateTransactions(data.items);
  const payDate = m => new Date(today.getFullYear(), m, Math.min(data.payday, new Date(today.getFullYear(), m + 1, 0).getDate()));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const next = data.payday && (payDate(today.getMonth()) > start ? payDate(today.getMonth()) : payDate(today.getMonth() + 1));
  const wait = data.payday ? Math.round((next - start) / 86400000) : 0;
  const last = data.payday && (payDate(today.getMonth()) <= start ? payDate(today.getMonth()) : payDate(today.getMonth() - 1));
  const cycle = data.items.filter(i => new Date(i.date) >= last);
  const remaining = sum(cycle.filter(i => i.type === 'income')) - sum(cycle.filter(i => i.type === 'expense'));

  const bills = data.bills || [];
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

  const num = t => parseAmount(t) || 0;
  const lastDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastSpent = sum(data.items.filter(i => i.type === 'expense' && new Date(i.date).getMonth() === lastDate.getMonth() && new Date(i.date).getFullYear() === lastDate.getFullYear()));
  const months = Math.max(1, new Set(data.items.map(i => new Date(i.date).toISOString().slice(0, 7))).size);
  const avgIn = sum(data.items.filter(i => i.type === 'income')) / months;
  const avgOut = sum(data.items.filter(i => i.type === 'expense')) / months;
  const net = avgIn - avgOut;
  const balance = net * months;
  const biggest = Object.keys(CATS).map(k => [k, sum(expenses.filter(i => i.category === k))]).sort((a, b) => b[1] - a[1])[0] || ['None', 0];
  const over = Object.keys(CATS).filter(k => {
    const limit = CATS[k]?.budget || data.limits?.[k] || 0;
    return limit && sum(expenses.filter(i => i.category === k)) > limit;
  });
  const debtLeft = (data.debts || []).reduce((t, d) => t + d.total - d.paid, 0);
  const rate = income ? Math.max(0, (income - spent) / income) : 0;
  const score = Math.round(Math.min(rate / 0.2, 1) * 40 + Math.max(0, 30 - over.length * 10) + (debtLeft ? Math.max(0, 30 - (debtLeft / Math.max(avgIn, 1)) * 5) : 30));
  const tips = [
    biggest[1] > 0 && `${biggest[0]} is your biggest cost this month (${money(biggest[1])}).`,
    income > 0 && `You are keeping ${Math.round(rate * 100)}% of this month's income. A common target is 20%.`,
    over.length > 0 && `Over limit: ${over.join(', ')}.`,
    lastSpent > 0 && `Spending so far is ${Math.round((spent / lastSpent) * 100)}% of last month's total.`,
    debtLeft > 0 && `You still owe ${money(debtLeft)}.`,
  ].filter(Boolean);
  const whatIf = net + (avgOut * Math.min(num(cut), 100)) / 100 + num(extra);

  const bar = (part, color) => <ProgressBar progress={part} color={color} backgroundColor={c.soft} />;
  const row = (left, right, color) => <SummaryRow left={left} right={right} color={color} textStyle={text} />;
  const chip = (label, on, press) => <SelectionChip key={label} label={label} selected={on} onPress={press} selectedColor={BLUE} inactiveColor={c.soft} textStyle={text} />;
  const updateHistoryFilter = (key, value) => setHistoryFilters(current => ({ ...current, [key]: value }));
  const filteredTransactions = filterAndSortTransactions(data.items, historyFilters);

  return (
    <MotionProvider>
      <SafeAreaView edges={['top']} style={[s.screen, { backgroundColor: c.bg }]}>
        <View style={[s.between, s.pad]}>
          <Text style={[s.title, { color: c.text }]}>{tab}</Text>
          {tab === 'Home' && <Profile data={data} c={c} onSave={persist} />}
        </View>
        <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 120 }]}>
          <Slide key={tab}>
            {tab === 'Home' && <DashboardTab data={data} c={c} text={text} card={card} greeting={greeting} spent={spent} income={income} wait={wait} remaining={remaining} days={days} top={top} icons={ICONS} money={money} green={GREEN} red={RED} open={open} bar={bar} row={row} chip={chip} entry={entry} logFavorite={logFavorite} confirmDelete={confirmDelete} save={save} />}
            {tab === 'History' && <TransactionsTab data={data} c={c} text={text} card={card} cats={CATS} historyFilters={historyFilters} updateHistoryFilter={updateHistoryFilter} duplicates={duplicates} filteredTransactions={filteredTransactions} money={money} red={RED} chip={chip} row={row} entry={entry} save={save} />}
            {tab === 'Budgets' && <BudgetsTab data={data} c={c} text={text} card={card} cats={CATS} icons={ICONS} page={page} setPage={setPage} setCategoryManagerVisible={setCategoryManagerVisible} income={income} spent={spent} lastSpent={lastSpent} score={score} tips={tips} balance={balance} net={net} cut={cut} setCut={setCut} extra={extra} setExtra={setExtra} whatIf={whatIf} expenses={expenses} rule={rule} today={today} money={money} green={GREEN} red={RED} blue={BLUE} chip={chip} row={row} bar={bar} open={open} />}
            {tab === 'Goals' && <GoalsTab data={data} text={text} card={card} view={view} setView={setView} bills={bills} monthly={monthly} yearly={yearly} when={when} removeBill={removeBill} money={money} green={GREEN} chip={chip} row={row} bar={bar} open={open} confirmDelete={confirmDelete} save={save} />}
            {tab === 'Settings' && <SettingsTab data={data} text={text} card={card} chip={chip} row={row} open={open} confirmDelete={confirmDelete} save={save} />}
          </Slide>
        </ScrollView>
        {deletedTransaction && (
          <View style={[s.undo, { backgroundColor: c.card }]}>
            <Text style={text}>Transaction deleted</Text>
            <SelectionChip label="Undo" selected onPress={undoDelete} selectedColor={BLUE} inactiveColor={c.soft} textStyle={text} />
          </View>
        )}
        <CategoryManager visible={categoryManagerVisible} data={{ ...data, categories: CATS }} c={c} money={money} onClose={() => setCategoryManagerVisible(false)} onSave={change => { saveCategories(change); setCategoryManagerVisible(false); }} />
        <TransactionDetails transaction={selectedTransaction} c={c} money={money} onClose={() => setSelectedTransaction(null)} onEdit={() => editTransaction(selectedTransaction)} onDuplicate={() => duplicateSelectedTransaction(selectedTransaction)} onDelete={() => deleteTransaction(selectedTransaction)} />
        {(tab === 'Home' || tab === 'History') && <View style={s.fab}>{chip('+ Add', true, () => open('expense'))}</View>}
        <EntryModal form={form} setForm={setForm} c={c} text={text} dark={data.dark} cats={CATS} cat={cat} setCat={setCat} subcategory={subcategory} setSubcategory={setSubcategory} name={name} setName={setName} amount={amount} setAmount={setAmount} note={note} setNote={setNote} entryDate={entryDate} setEntryDate={setEntryDate} fav={fav} setFav={setFav} splitCat={splitCat} setSplitCat={setSplitCat} splitAmount={splitAmount} setSplitAmount={setSplitAmount} repeat={repeat} setRepeat={setRepeat} due={due} setDue={setDue} chip={chip} submit={submit} />
      </SafeAreaView>
    </MotionProvider>
  );
}
