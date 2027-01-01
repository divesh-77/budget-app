import Animated from 'react-native-reanimated';
import {useColomboClock} from './hooks/useColomboClock';
import {original} from './utils/rates';
import {RateSource} from './components/RateSource';
import { notice, restore } from './utils/feedback';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, useColorScheme, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES as DEFAULT_CATS, CATEGORY_ICONS as DEFAULT_ICONS } from './constants/budget';
import { resolveTheme } from './utils/theme';
import { formatMoney, fromBaseCurrency, parseAmount, sumAmounts as sum, toBaseCurrency } from './utils/financial';
import { getDuplicateTransactions, getMonthSummary } from './utils/calculations';
import { cancelBillReminder, scheduleBillReminder } from './services/notifications';
import {postPayment, replaceLedgerItems, subscriptionDue} from './utils/payments';
import { useBudgetData } from './hooks/useBudgetData';
import { LedgerMotion, useColorTransition, Tap } from './components/AnimatedUI';
import { Profile } from './components/Profile';
import { MerchantDirectory } from './components/MerchantDirectory';
import { ProgressBar, SelectionChip, SummaryRow } from './components/FinancialCards';
import { FloatingActionMenu } from './components/FloatingActionMenu';
import { TransactionDetails } from './components/TransactionDetails';
import { CategoryManager } from './components/CategoryManager';
import { EntryModal } from './components/EntryModal';
import { applyTransactionEdit, duplicateTransaction, filterAndSortTransactions, getDefaultExpenseCategory, resolveTransactionCategory } from './utils/transactions';
import { applyCategoryChange, categoryFor, validSubcategory } from './utils/categories';
import { budgetStyles as s } from './styles/budgetStyles';
import { DashboardTab } from './screens/DashboardTab';
import { TransactionsTab } from './screens/TransactionsTab';
import { BudgetsTab } from './screens/BudgetsTab';
import { GoalsTab } from './screens/GoalsTab';
import { SettingsTab } from './screens/SettingsTab';

const Screen = Animated.createAnimatedComponent(SafeAreaView);

export default function Budget({ preview, tab, page: routePage, view: routeView }) {
  const transition = useColorTransition();
  const { data, save, persist, setTheme } = useBudgetData();
  const systemColorScheme = useColorScheme();
  const landingPageApplied = useRef(false);
  const [form, setForm] = useState(null);
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Food');
  const [note, setNote] = useState('');
  const [splitCat, setSplitCat] = useState(null);
  const [splitAmount, setSplitAmount] = useState('');
  const [fav, setFav] = useState(false);
  const [accountId,setAccountId]=useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [manualCategorySelected, setManualCategorySelected] = useState(false);
  const [due, setDue] = useState(new Date());
  const [repeat, setRepeat] = useState('monthly');
  const [cut, setCut] = useState('');
  const [extra, setExtra] = useState('');
  const [entryDate, setEntryDate] = useState(new Date());
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [merchant, setMerchant] = useState('');
  const [merchantDirectoryVisible, setMerchantDirectoryVisible] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [historyFilters, setHistoryFilters] = useState({
    search: '', category: 'All', type: 'All', startDate: '', endDate: '',
    minAmount: '', maxAmount: '', sort: 'newest',
  });
  const [categoryManagerVisible, setCategoryManagerVisible] = useState(false);
  const [subcategory, setSubcategory] = useState('');

  const preferences = data?.preferences || {};
  const appearance = preferences.appearance || (data ? (data.dark ? 'dark' : 'light') : 'system');
  const c = resolveTheme({ ...preferences, appearance }, systemColorScheme);
  const dark = c.dark;

  useEffect(() => {
    setTheme(appearance);
  }, [appearance, setTheme]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timeout = setTimeout(() => setFeedback(null), Math.max(0, feedback.expires - Date.now()));
    return () => clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    if (preview || !data || tab !== 'Home' || landingPageApplied.current) return;
    landingPageApplied.current = true;
    const routes = { History: '/history', Budgets: '/budgets', Plan: '/goals' };
    if (routes[data.preferences?.landingPage]) router.replace(routes[data.preferences.landingPage]);
  }, [data, tab, preview]);

  const {hour,quote}=useColomboClock(tab==='Home');
  if (!data) return null;
  if(tab==='Preview')return <Profile data={data} c={c} preview/>;

  if(tab==='Settings' && routePage==='profile')return <Profile data={{ ...data, dark }} c={c} onSave={persist} editing/>;
  const page = routePage || 'Limits';
  const view = routeView || 'Overview';
  const BLUE = c.accent;
  const CATS = data.categories || DEFAULT_CATS;
  const ICONS = Object.fromEntries(Object.entries(CATS).map(([k, value]) =>
    [k, value.icon || DEFAULT_ICONS[k] || '🏷️']
  ));
  ICONS.Income = DEFAULT_ICONS.Income;
  const GREEN = c.positive;
  const RED = c.negative;
  const money = n => preferences.amountsVisible === false ? '••••' : formatMoney(n, preferences);
  const profileName = data.profile?.name?.trim() || data.profile?.username?.trim();

  const greeting = (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + (profileName ? `, ${profileName.split(/\s+/)[0]}` : '');
  const text = { color: c.text, fontSize: 16 };
  const card = [s.card, { backgroundColor: c.card }];

  const open = (kind, goal) => {
    setAccountId(data.defaultAccount);
    setAmount('');
    setName('');
    setCat(getDefaultExpenseCategory(CATS));
    setSubcategory('');
    setNote('');
    setSplitCat(null);
    setSplitAmount('');
    setFav(false);
    setPaymentMethod('Cash');
    setManualCategorySelected(false);
    setMerchant('');
    setEntryDate(new Date());
    setDue(new Date());
    setRepeat('monthly');
    setForm({ kind, goal, sessionId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` });
  };

  const confirmDelete = action =>
    Alert.alert('Delete this?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: action }]);

  const openTransaction = transaction => setSelectedTransaction(transaction);
  const editTransaction = transaction => {
    setSelectedTransaction(null);
    setAccountId(transaction.accountId);
    setMerchant(transaction.merchant || '');
    setAmount(String(Math.round(fromBaseCurrency(
      transaction.amount,
      data.preferences?.defaultCurrency,
      data.preferences?.exchangeRates
    ) * 100) / 100));
    setCat(
      transaction.type === 'income' || !CATS[transaction.category]
        ? getDefaultExpenseCategory(CATS)
        : transaction.category
    );
    setManualCategorySelected(true);
    setNote(transaction.note || '');
    setPaymentMethod(transaction.paymentMethod || 'Cash');
    setEntryDate(new Date(transaction.date));
    setFav(false);
    setSplitCat(null);
    setSplitAmount('');
    setSubcategory(transaction.subcategory || '');
    setForm({
      kind: transaction.type,
      item: transaction,
      initialAmount:String(Math.round(fromBaseCurrency(transaction.amount,preferences.defaultCurrency,preferences.exchangeRates)*100)/100),
      sessionId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    });
  };
  const deleteTransaction = transaction => {
    confirmDelete(() => {
      const index = data.items.findIndex(item => item.id === transaction.id);
      setFeedback(notice('Transaction deleted', { item: transaction, index }));
      save(current => replaceLedgerItems(current, current.items.filter(item => item.id !== transaction.id), transaction));
      setSelectedTransaction(null);
    });
  };
  const undoDelete = () => {
    save(current => restore(current, feedback));
    setFeedback(null);
  };
  const duplicateSelectedTransaction = transaction => {
    save(current => ({...current, items: [duplicateTransaction(transaction), ...current.items]}));
    setFeedback(notice('Transaction duplicated'));
    setSelectedTransaction(null);
  };
  const saveCategories = change => persist(current=>applyCategoryChange(current, change));
  const selectCategory = category => {
    if (category !== cat) setSubcategory('');
    setCat(category);
    setManualCategorySelected(true);
  };
  const selectMerchant = selected => {
    const value = typeof selected === 'string' ? { name: selected } : selected;
    setMerchant(value.name);
    if (value.category && CATS[value.category]) {
      setCat(value.category);
      setManualCategorySelected(true);
    }
    if (value.subcategory) setSubcategory(value.subcategory);
  };

  const submit = async () => {
    const enteredAmount = parseAmount(amount);
    if (form.kind === 'limit' && enteredAmount === 0 && amount.trim()) {
      await persist(current => {
        const limits = {...current.limits};
        delete limits[form.goal];
        return {...current,limits};
      });
      setForm(null);
      return;
    }
    if (form.kind !== 'rule' && !(enteredAmount > 0)) return Alert.alert('Enter an amount above 0');
    let value = enteredAmount;
    if (form.kind !== 'rule' && form.kind !== 'payday') {
      try {
        value = toBaseCurrency(enteredAmount, preferences);
      } catch (error) {
        return Alert.alert('Currency rate required', error.message);
      }
    }
    if(form.kind!=='rule'&&(!Number.isSafeInteger(Math.round(value*100))||Math.round(value*100)<=0))return Alert.alert('Enter a valid amount');
    const id = Date.now().toString();
    const { kind, goal } = form;
    if (kind === 'budget') save({ budget: value });
    else if (kind === 'limit') await persist(current=>({...current, limits: { ...current.limits, [goal]: value } }));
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
        manualOverride: manualCategorySelected,
      });
      const editedMerchant = kind === 'expense' ? merchant.trim() : (form.item.merchant || '');
      await persist(current => ({
        ...replaceLedgerItems(current, applyTransactionEdit(current.items, form.item.id, {
          type: kind,
          category,
          subcategory,
          amount: Number(amount)===Number(form.initialAmount)?form.item.amount:value,
          ...(Number(amount)!==Number(form.initialAmount)&&{conversion:original(enteredAmount,preferences)}),
          note,
          date: entryDate.toISOString(),
          merchant: editedMerchant || null,
          paymentMethod, accountId,
        }), form.item),
        ...(editedMerchant && { recentMerchants: [editedMerchant, ...(current.recentMerchants || []).filter(name => name.toLowerCase() !== editedMerchant.toLowerCase())].slice(0, 6) }),
      }));
    } else {
      const category = resolveTransactionCategory({
        type: kind,
        selectedCategory: cat,
        note,
        rules: data.rules || [],
        categories: CATS,
        manualOverride: manualCategorySelected,
      });
      const transactionMerchant = kind === 'expense' ? merchant.trim() : '';
      const base = { accountId,type: kind, note: note.trim(), subcategory: subcategory || null, date: entryDate.toISOString(), merchant: transactionMerchant || null, paymentMethod };
      const enteredPart = kind === 'expense' && splitCat ? Number(splitAmount.replace(/,/g, '')) : 0;
      if (splitCat && kind === 'expense' && !(enteredPart > 0 && enteredPart < enteredAmount)) return Alert.alert('The split amount must be above 0 and less than the total');
      const part = enteredPart ? toBaseCurrency(enteredPart, preferences) : 0;
      if(enteredPart && (!part||part>=value))return Alert.alert('Each split must be at least one cent.');
      const added = [{ ...base, id, category, conversion:original(enteredAmount-enteredPart,preferences), amount: Math.round((value-part)*100)/100 }];
      if (part) added.push({ ...base, id: id + 's', category: splitCat, conversion:original(enteredPart,preferences),amount: part });
      const favorites = data.favorites || [];
      save({
        items: [...added, ...data.items],
        favorites: fav ? [...favorites, { accountId,id,conversion:original(enteredAmount,preferences), type: kind, category, amount: value, note: note.trim(), merchant: transactionMerchant || null, paymentMethod }] : favorites,
        ...(transactionMerchant && { recentMerchants: [transactionMerchant, ...(data.recentMerchants || []).filter(name => name.toLowerCase() !== transactionMerchant.toLowerCase())].slice(0, 6) }),
      });
    }
    setForm(null);
  };

  const today = new Date();
  const { expenses, spent, income } = getMonthSummary(data.items, today);
  const entry = i => (
    <LedgerMotion key={i.id}><Tap style={[transactionCard, s.between]} onPress={() => openTransaction(i)} onLongPress={() => deleteTransaction(i)}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={[text, { fontWeight: '600' }]}>{ICONS[i.category]}  {i.merchant || i.category}</Text>
        <Text numberOfLines={1} style={[text, { opacity: 0.65, fontSize: 12 }]}>
          {[data.accounts.find(a=>a.id===i.accountId)?.name, i.merchant ? i.category : i.note, new Date(i.date).toLocaleDateString()].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Text style={[text, { color: i.type === 'income' ? GREEN : RED }]}>{i.type === 'income' ? '+' : '-'} {money(i.amount)}</Text>
    </Tap></LedgerMotion>
  );

  const logFavorite = f => {
    if(f.accountId&&!data.accounts.some(a=>a.id===f.accountId&&!a.archived)){
      setFeedback(notice('Restore the archived account before using this favorite.',{error:true}));
      return;
    }
    const item = { ...f, accountId:data.accounts.some(a=>a.id===f.accountId&&!a.archived)?f.accountId:data.defaultAccount, id: Date.now().toString(), date: new Date().toISOString() };
    save({
      items: [item, ...data.items],
      ...(item.merchant && { recentMerchants: [item.merchant, ...(data.recentMerchants || []).filter(name => name.toLowerCase() !== item.merchant.toLowerCase())].slice(0, 6) }),
    });
  };

  const addCustomMerchant = name => {
    const exists = (data.customMerchants || []).some(item => item.name.toLowerCase() === name.toLowerCase());
    if (exists) return;
    const custom = {
      id: `custom-${Date.now()}`,
      name,
      group: 'Custom',
      category: cat,
      subcategory: subcategory || null,
      icon: '🏪',
      aliases: [],
    };
    save({ customMerchants: [...(data.customMerchants || []), custom] });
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

  const logBnplPayment = (planId, amountLkr, accountId, conversion) => {
    const plan = (data.bnplPlans || []).find(item => item.id === planId);
    if (!plan) throw RangeError('Plan not found.');
    const outstanding = (plan.schedule || []).reduce(
      (total, installment) => total + Math.max(0, installment.amount - installment.paidAmount),
      0
    );
    if (!(amountLkr > 0) || Math.round(amountLkr*100) > Math.round(outstanding*100)) {
      throw RangeError('The payment must be positive and no more than the outstanding balance.');
    }
    const transaction = {
      id: `bnpl-payment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: 'expense',
      category: categoryFor(data,'Buy Now, Pay Later'),
      conversion,
      subcategory: validSubcategory(CATS,categoryFor(data,'Buy Now, Pay Later'),plan.provider),
      merchant: plan.merchant || plan.provider,
      amount: amountLkr,
      note: `${plan.provider} installment payment`,
      date: new Date().toISOString(),
      accountId, paymentMethod: 'Cash',
    };
    return persist(current => {
      const result = postPayment(current,transaction,{planId});
      if (result === current) throw RangeError('Check the plan balance and payment account.');
      return result;
    });
  };

  const logSubscriptionPayment = (subscriptionId,accountId) => {
    const subscription = (data.subscriptions || []).find(item => item.id === subscriptionId);
    if (!subscription || subscription.status !== 'active') return;
    const billingDate = new Date(subscription.nextBillingDate || Date.now());
    if (!Number.isFinite(billingDate.getTime())) {
      return Alert.alert('Invalid billing date', 'Edit this subscription and choose a valid next billing date.');
    }
    const billingDateIso = billingDate.toISOString();
    const billingKey = `${subscription.id}|${billingDateIso}`;
    let amountLkr;
    try {
      amountLkr = toBaseCurrency(subscription.amount, {
        ...preferences,
        defaultCurrency: subscription.currency,
      });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return Alert.alert('Exchange rate required', error.message);
    }
    const remaining = subscriptionDue(subscription, billingKey, data.items, amountLkr);
    if (!(remaining > 0)) return Alert.alert('Payment already logged');
    const transaction = {
      id: `subscription-payment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: 'expense',
      category: categoryFor(data,'Subscriptions'),
      subcategory: validSubcategory(CATS,categoryFor(data,'Subscriptions'),subscription.group),
      merchant: subscription.name,
      amount: remaining,
      note: `${subscription.name} subscription payment`,
      date: new Date().toISOString(),
      accountId, paymentMethod: 'Cash',
      conversion:remaining!==amountLkr?original(remaining,{}):original(subscription.amount,{...preferences,defaultCurrency:subscription.currency}),
      subscriptionPaymentKey: billingKey,
    };
    return persist(current => {
      const result = postPayment(current,transaction,{subscriptionId,billingDateIso});
      if (result === current) throw RangeError('This period was already paid or the account is unavailable.');
      return result;
    });
  };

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
    const limit = data.limits?.[k] || 0;
    return limit && sum(expenses.filter(i => i.category === k)) > limit;
  });
  const debtLeft = (data.debts || []).reduce((t, d) => t + d.total - d.paid, 0);
  const rate = income ? Math.max(0, (income - spent) / income) : 0;
  const tips = [
    biggest[1] > 0 && `${biggest[0]} is your biggest cost this month (${money(biggest[1])}).`,
    income > 0 && `You are keeping ${Math.round(rate * 100)}% of this month's income.`,
    over.length > 0 && `Over limit: ${over.join(', ')}.`,
    lastSpent > 0 && `Spending so far is ${Math.round((spent / lastSpent) * 100)}% of last month's total.`,
    debtLeft > 0 && `You still owe ${money(debtLeft)}.`,
  ].filter(Boolean);
  const whatIf = net + (avgOut * Math.min(num(cut), 100)) / 100 + toBaseCurrency(num(extra), preferences);

  const bar = (part, color) => <ProgressBar progress={part} color={color} backgroundColor={c.soft} />;
  const row = (left, right, color) => <SummaryRow left={left} right={right} color={color} textStyle={text} />;
  const chip = (label, on, press) => <SelectionChip key={label} label={label} selected={on} onPress={press} selectedColor={BLUE} selectedTextColor={c.accentText} inactiveColor={c.soft} textStyle={text} />;
  const updateHistoryFilter = (key, value) => setHistoryFilters(current => ({ ...current, [key]: value }));
  const baseHistoryFilters = {
    ...historyFilters,
    minAmount: historyFilters.minAmount === '' ? '' : String(toBaseCurrency(Number(historyFilters.minAmount), preferences)),
    maxAmount: historyFilters.maxAmount === '' ? '' : String(toBaseCurrency(Number(historyFilters.maxAmount), preferences)),
  };
  const filteredTransactions = filterAndSortTransactions(data.items, baseHistoryFilters);
  const transactionCard = [
    s.card,
    { backgroundColor: c.card },
    preferences.transactionLayout === 'compact' && { padding: 12, borderRadius: 16, gap: 6 },
  ];

  return (
    <Screen edges={['top']} style={[s.screen, transition, { backgroundColor: c.bg }]}>
        <View style={[s.between, s.pad]}>
          <Text style={[s.title, { color: c.text }]}>{preview?'Preview':tab}</Text>
          {preview?<Tap onPress={()=>router.back()}><Text style={{color:c.accent,padding:10}}>Done</Text></Tap>:tab==='Home'&&<Profile data={data} c={c} home/>}

        </View>
        {tab === 'History' ? (
          <TransactionsTab deleteTransaction={deleteTransaction} data={data} c={c} text={text} card={card} cats={CATS} historyFilters={historyFilters} updateHistoryFilter={updateHistoryFilter} duplicates={duplicates} filteredTransactions={filteredTransactions} money={money} red={RED} chip={chip} row={row} entry={entry} save={save} onBrowseMerchants={() => setMerchantDirectoryVisible(true)} currencyCode={preferences.defaultCurrency || 'LKR'} />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pad, { paddingBottom: 120 }]}>
            <View pointerEvents={preview?"none":"auto"} accessibilityElementsHidden={!!preview}><View style={{ gap: 12 }}>
              {tab === 'Home' && <DashboardTab layout={preview||preferences.homeLayout} data={data} c={c} text={text} card={card} greeting={greeting} quote={quote} spent={spent} income={income} wait={wait} remaining={remaining} icons={ICONS} money={money} green={GREEN} red={RED} open={open} row={row} entry={entry} logFavorite={logFavorite} confirmDelete={confirmDelete} save={save} onViewHistory={() => router.replace('/history')} />}
              {tab === 'Budgets' && <BudgetsTab data={data} c={c} text={text} card={card} cats={CATS} icons={ICONS} page={page} setCategoryManagerVisible={setCategoryManagerVisible} income={income} spent={spent} lastSpent={lastSpent} tips={tips} balance={balance} net={net} cut={cut} setCut={setCut} extra={extra} setExtra={setExtra} whatIf={whatIf} expenses={expenses} today={today} money={money} green={GREEN} red={RED} chip={chip} row={row} bar={bar} open={open} />}
              {tab === 'Plan' && <GoalsTab data={data} c={c} text={text} card={card} view={view} bills={bills} monthly={monthly} yearly={yearly} when={when} removeBill={removeBill} money={money} green={GREEN} accent={BLUE} chip={chip} row={row} bar={bar} open={open} confirmDelete={confirmDelete} save={save} preferences={preferences} logSubscriptionPayment={logSubscriptionPayment} logBnplPayment={logBnplPayment} />}
              {tab === 'Settings' && <SettingsTab key={routePage || 'settings'} page={routePage} data={{ ...data, dark }} c={c} text={text} open={open} confirmDelete={confirmDelete} save={save} accent={BLUE} />}
            </View></View>
            {preferences.automatic && <RateSource c={c}/>}
          </ScrollView>
        )}
        <CategoryManager visible={categoryManagerVisible} data={{ ...data, categories: CATS }} c={c} money={money} onClose={() => setCategoryManagerVisible(false)} onSave={saveCategories} />
        <TransactionDetails accountName={data.accounts.find(a=>a.id===selectedTransaction?.accountId)?.name} hidden={preferences.amountsVisible===false} transaction={selectedTransaction} c={c} money={money} onClose={() => setSelectedTransaction(null)} onEdit={() => editTransaction(selectedTransaction)} onDuplicate={() => duplicateSelectedTransaction(selectedTransaction)} onDelete={() => deleteTransaction(selectedTransaction)} />
        <MerchantDirectory
          visible={merchantDirectoryVisible}
          data={data}
          c={c}
          money={money}
          accent={BLUE}
          onClose={() => setMerchantDirectoryVisible(false)}
          onSelectMerchant={form?.kind === 'expense' ? selectMerchant : undefined}
          onOpenTransaction={openTransaction}
          save={save}
        />
        {!preview&&(tab === 'Home' || tab === 'History') && (
          <FloatingActionMenu c={c} feedback={feedback} undo={undoDelete} onAction={kind => open(kind)} />
        )}
        <EntryModal accounts={data.accounts} accountId={accountId} setAccountId={setAccountId} key={form?.sessionId || 'entry-modal'} form={form} setForm={setForm} c={c} text={text} dark={dark} currencyCode={preferences.defaultCurrency || 'LKR'} cats={CATS} cat={cat} setCat={selectCategory} subcategory={subcategory} setSubcategory={setSubcategory} name={name} setName={setName} amount={amount} setAmount={setAmount} note={note} setNote={setNote} entryDate={entryDate} setEntryDate={setEntryDate} fav={fav} setFav={setFav} splitCat={splitCat} setSplitCat={setSplitCat} splitAmount={splitAmount} setSplitAmount={setSplitAmount} paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} repeat={repeat} setRepeat={setRepeat} due={due} setDue={setDue} chip={chip} submit={submit} merchant={merchant} onSelectMerchant={selectMerchant} customMerchants={data.customMerchants} recentMerchants={data.recentMerchants} favoriteMerchants={data.favoriteMerchants} onAddCustomMerchant={addCustomMerchant} onBrowseMerchants={() => setMerchantDirectoryVisible(true)} />
      </Screen>
  );
}
