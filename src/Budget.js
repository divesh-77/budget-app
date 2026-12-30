import { useCallback, useEffect, useState } from 'react';
import { Alert, Animated, Appearance, Image, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as Notifications from 'expo-notifications';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';

const CURRENCIES = {
  INR: { symbol: '₹', label: 'Indian Rupee' },
  USD: { symbol: '$', label: 'US Dollar' },
  EUR: { symbol: '€', label: 'Euro' },
  GBP: { symbol: '£', label: 'British Pound' },
};
const KEY = 'budget-data';
const CATS = { Food: '#F59E0B', Transport: '#3B82F6', Bills: '#8B5CF6', Shopping: '#EC4899', Fun: '#14B8A6', Other: '#94A3B8' };
const ICONS = { Food: '🍲', Transport: '🛺', Bills: '🧾', Shopping: '🛒', Fun: '🎲', Other: '🗂️', Income: '💵' };
const NEEDS = ['Food', 'Transport', 'Bills'];
const GREEN = '#2E92E4', RED = '#E5484D', BLUE = '#2E92E4';
const THEMES = {
  light: { bg: '#F1F3F6', card: '#FFFFFE', text: '#171A2B', soft: '#E3E7ED' },
  dark: { bg: '#0F111A', card: '#1B1E2B', text: '#F1F2F8', soft: '#2B2F40' },
};
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// repeat is 'once', 'monthly' or 'yearly'
async function remind(name, date, repeat) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return null;
  const types = Notifications.SchedulableTriggerInputTypes;
  const time = { hour: date.getHours(), minute: date.getMinutes() };
  const trigger =
    repeat === 'once'
      ? { type: types.DATE, date }
      : repeat === 'monthly'
        ? { type: types.MONTHLY, day: date.getDate(), ...time }
        : { type: types.YEARLY, month: date.getMonth(), day: date.getDate(), ...time };
  return Notifications.scheduleNotificationAsync({ content: { title: 'Payment due', body: name }, trigger });
}

const moneyFor = (n, currency = 'INR') => {
  const preference = CURRENCIES[currency] ? currency : 'INR';
  const value = Math.round(n).toLocaleString(preference === 'INR' ? 'en-IN' : 'en-US');
  return `${CURRENCIES[preference].symbol} ${value}`;
};
const sum = list => list.reduce((t, i) => t + i.amount, 0);

function Tap({ onPress, onLongPress, style, children }) {
  const [v] = useState(() => new Animated.Value(1));
  const to = x => Animated.spring(v, { toValue: x, useNativeDriver: true }).start();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} onPressIn={() => to(0.95)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

// Grows a bar to a new size. side = 'width' (percent) or 'height' (points)
function Grow({ to, side, style }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: to, duration: 500, useNativeDriver: false }).start();
  }, [to, v]);
  const size = side === 'width' ? v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : v;
  return <Animated.View style={[style, { [side]: size }]} />;
}

function Slide({ children }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [v]);
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  return <Animated.View style={{ gap: 12, opacity: v, transform: [{ translateX: x }] }}>{children}</Animated.View>;
}

const avatarColors = { Indigo: '#5856D6', Ocean: '#0067BB', Teal: '#00796B', Rose: '#B53160', Slate: '#526178' };

function profileChange(draft, data) {
  const age = draft.age.trim();
  const payday = draft.payday.trim();
  const budget = draft.budget.trim();
  const income = draft.income.trim();
  const savings = draft.savings.trim();
  const salaryDate = draft.salaryDate.trim();
  if (age && (!/^\d+$/.test(age) || +age < 1 || +age > 120))
    throw new Error('Enter an age from 1 to 120 or leave it blank.');
  if (payday && (!/^\d+$/.test(payday) || +payday < 1 || +payday > 31))
    throw new Error('Payday must be a day from 1 to 31.');
  if (budget && (!/^\d+(\.\d{1,2})?$/.test(budget) || +budget > Number.MAX_SAFE_INTEGER / 100))
    throw new Error('Enter a positive budget or zero, with up to two decimal places.');
  for (const [label, value] of [['Monthly income', income], ['Savings target', savings]]) {
    if (value && (!/^\d+(\.\d{1,2})?$/.test(value) || +value > Number.MAX_SAFE_INTEGER / 100))
      throw new Error(`Enter a positive ${label.toLowerCase()} or leave it blank, with up to two decimal places.`);
  }
  if (salaryDate && (!/^\d+$/.test(salaryDate) || +salaryDate < 1 || +salaryDate > 31))
    throw new Error('Salary date must be a day from 1 to 31.');
  const change = {
    profile: {
      name: draft.name.trim(), username: draft.username.trim().replace(/^@+/, '').trim(),
      age, color: draft.color, pictureUri: draft.pictureUri || null,
      occupation: draft.occupation.trim(), income: income ? Number(income) : null,
      savings: savings ? Number(savings) : null, salaryDate: salaryDate ? Number(salaryDate) : null,
      currency: CURRENCIES[draft.currency] ? draft.currency : 'INR',
    },
  };
  if (budget !== String(data.budget || '')) change.budget = Number(budget);
  if (payday !== String(data.payday || '')) change.payday = Number(payday);
  return change;
}

function Profile({ data, c, onSave }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = {
    name: '', username: '', age: '', occupation: '', income: null, savings: null,
    salaryDate: null, currency: 'INR', color: 'Indigo', pictureUri: null, ...data.profile,
  };
  const accent = data.dark ? '#72B9FF' : '#0066C9';
  const close = () => { if (!busy) setDraft(null); };
  const update = (key, value) => setDraft(old => ({ ...old, [key]: value }));
  async function submit() {
    if (busy) return;
    try {
      const change = profileChange(draft, data);
      setBusy(true);
      await onSave(change);
      setDraft(null);
    } catch (error) {
      Alert.alert('Could not save profile', error.message);
    } finally {
      setBusy(false);
    }
  }
  function avatar(person, size) {
    const initials = (person.name.trim() || person.username.replace(/^@+/, '').trim())
      .split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
        alignItems: 'center', justifyContent: 'center', backgroundColor: avatarColors[person.color] || avatarColors.Indigo }}>
        {person.pictureUri ? (
          <Image source={{ uri: person.pictureUri }} style={{ width: size, height: size }} resizeMode="cover" />
        ) : initials ? (
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: 'white', fontWeight: '600', fontSize: size * 0.39 }}>{initials}</Text>
        ) : (
          <View style={{ alignItems: 'center', gap: size * 0.04 }}>
            <View style={{ width: size * 0.29, height: size * 0.29, borderRadius: size, backgroundColor: 'white' }} />
            <View style={{ width: size * 0.56, height: size * 0.25, borderTopLeftRadius: size, borderTopRightRadius: size, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: 'white' }} />
          </View>
        )}
      </View>
    );
  }
  async function choosePicture(camera) {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', camera ? 'Allow camera access to take a photo.' : 'Allow photo library access to choose a picture.');
      return;
    }
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.82 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.82 });
    if (result.canceled) return;
    try {
      const destination = new File(Paths.document, 'profile-avatar.jpg');
      if (destination.exists) destination.delete();
      await new File(result.assets[0].uri).copy(destination);
      update('pictureUri', destination.uri);
    } catch {
      Alert.alert('Could not save picture', 'Choose the photo again or try a different image.');
    }
  }
  function removePicture() {
    if (draft.pictureUri) {
      try {
        const file = new File(draft.pictureUri);
        if (file.exists) file.delete();
      } catch {}
    }
    update('pictureUri', null);
  }
  function field(key, label, placeholder, keyboardType = 'default', maxLength = 40) {
    return (
      <View style={{ paddingVertical: 9 }}>
        <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
        <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={c.text + '99'}
          value={draft[key]} onChangeText={value => update(key, value)} editable={!busy}
          autoCorrect={false} autoCapitalize={key === 'name' ? 'words' : 'none'}
          keyboardType={keyboardType} maxLength={maxLength}
          style={{ color: c.text, fontSize: 17, minHeight: 44, borderBottomWidth: 1, borderColor: c.soft }} />
      </View>
    );
  }
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit profile"
        onPress={() => setDraft({
          ...current,
          budget: String(data.budget || ''),
          payday: String(data.payday || ''),
          income: current.income == null ? '' : String(current.income),
          savings: current.savings == null ? '' : String(current.savings),
          salaryDate: current.salaryDate == null ? '' : String(current.salaryDate),
        })}>
        {avatar(current, 44)}
      </Pressable>
      {draft && (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <View style={[s.between, s.pad]}>
              <Pressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={close}>
                <Text style={{ color: accent, fontSize: 17 }}>Cancel</Text>
              </Pressable>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>My profile</Text>
              <Pressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={submit}>
                <Text style={{ color: accent, fontSize: 17, fontWeight: '700' }}>{busy ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>
            <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 64 }}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                {avatar(draft, 88)}
                <View style={[s.wrap, { justifyContent: 'center' }]}>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(false)} style={[s.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Photo library</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(true)} style={[s.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Camera</Text>
                  </Pressable>
                  {draft.pictureUri && (
                    <Pressable accessibilityRole="button" disabled={busy} onPress={removePicture} style={[s.chip, { backgroundColor: c.soft }]}>
                      <Text style={{ color: RED, fontWeight: '600' }}>Remove</Text>
                    </Pressable>
                  )}
                </View>
                <View style={[s.wrap, { justifyContent: 'center' }]}>
                  {Object.entries(avatarColors).map(([name, color]) => (
                    <Pressable key={name} accessibilityRole="button" accessibilityLabel={name + ' avatar'}
                      accessibilityState={{ selected: draft.color === name }} disabled={busy}
                      onPress={() => update('color', name)} style={{ padding: 6 }}>
                      <View style={{ backgroundColor: color, width: 32, height: 32, borderRadius: 16, justifyContent: 'center' }}>
                        <Text style={{ color: 'white', textAlign: 'center', fontSize: 18 }}>{draft.color === name ? '✓' : ''}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={[s.card, { backgroundColor: c.card }]}>
                {field('name', 'Display name', 'Your name')}
                {field('username', 'Username', 'Your username', 'default', 24)}
                {field('age', 'Age', 'Optional', 'number-pad', 3)}
                {field('occupation', 'Occupation', 'Optional')}
              </View>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Monthly plan</Text>
              <View style={[s.card, { backgroundColor: c.card }]}>
                {field('budget', 'Monthly budget', 'No budget', 'decimal-pad', 16)}
                {field('income', 'Monthly income estimate', 'Optional', 'decimal-pad', 16)}
                {field('savings', 'Monthly savings target', 'Optional', 'decimal-pad', 16)}
                {field('payday', 'Payday', 'Day of month (1–31)', 'number-pad', 2)}
                {field('salaryDate', 'Salary date', 'Optional (1–31)', 'number-pad', 2)}
              </View>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Currency</Text>
              <View style={[s.card, { backgroundColor: c.card }]}>
                <View style={s.wrap}>
                  {Object.entries(CURRENCIES).map(([code, item]) => (
                    <Pressable key={code} accessibilityRole="button" accessibilityLabel={item.label}
                      accessibilityState={{ selected: draft.currency === code }} disabled={busy}
                      onPress={() => update('currency', code)}
                      style={[s.chip, { backgroundColor: draft.currency === code ? BLUE : c.soft }]}>
                      <Text style={{ color: draft.currency === code ? '#fff' : c.text, fontWeight: '700' }}>{code} · {item.symbol}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Text style={{ color: c.text, opacity: 0.75, lineHeight: 20 }}>
                Budget and payday update Home. Income estimates do not create transactions. Changing currency only changes display; existing amounts are not converted. Clear a field to remove it.
              </Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

export default function Budget({ tab }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null); // { kind, goal }
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Food');
  const [search, setSearch] = useState('');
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

  // Reload each time this tab is opened, so all tabs show the same data
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(KEY)
        .then(v => setData({ budget: 0, items: [], goals: [], dark: false, ...(v ? JSON.parse(v) : {}) }))
        .catch(() => Alert.alert('Could not load your data', 'Close the app and open it again.'));
    }, [])
  );

  // Makes the glass tab bar follow the app's light or dark mode
  const darkMode = data?.dark;
  useEffect(() => {
    if (data) Appearance.setColorScheme(darkMode ? 'dark' : 'light');
  }, [darkMode, data]);

  if (!data) return null;

  const c = data.dark ? THEMES.dark : THEMES.light;
  const money = n => moneyFor(n, data.profile?.currency);
  const profileName = data.profile?.name?.trim() || data.profile?.username?.trim();
  const hour = new Date().getHours();
  const greeting = (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + (profileName ? `, ${profileName.split(/\s+/)[0]}` : '');
  const text = { color: c.text, fontSize: 16 };
  const card = [s.card, { backgroundColor: c.card }];
  const save = change => {
    const next = { ...data, ...change };
    setData(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => Alert.alert('Could not save'));
  };
  const open = (kind, goal) => {
    setAmount('');
    setName('');
    setNote('');
    setSplitCat(null);
    setSplitAmount('');
    setFav(false);
    setDue(new Date(Date.now() + 3600000));
    setRepeat('monthly');
    setForm({ kind, goal });
  };
  const confirmDelete = action =>
    Alert.alert('Delete this?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: action }]);

  const submit = async () => {
    const value = Number(amount.replace(/,/g, ''));
    if (form.kind !== 'rule' && !(value > 0)) return Alert.alert('Enter an amount above 0');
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
        notice = await remind(title, date, repeat);
      } catch {}
      if (!notice) Alert.alert('Saved without a reminder', 'Notifications are not available or not allowed.');
      save({ bills: [...(data.bills || []), { id, name: title, amount: value, repeat, date: date.toISOString(), day: date.getDate(), month: repeat === 'yearly' ? date.getMonth() + 1 : null, notice }] });
    } else if (kind === 'rule') {
      if (!name.trim()) return Alert.alert('Enter a word to match');
      save({ rules: [...(data.rules || []), { id, word: name.trim().toLowerCase(), category: cat }] });
    } else {
      // A matching rule wins over the picked category
      const match = (data.rules || []).find(r => note.toLowerCase().includes(r.word));
      const category = kind === 'income' ? 'Income' : match ? match.category : cat;
      const base = { type: kind, note: note.trim(), date: new Date().toISOString() };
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
  const month = data.items.filter(i => {
    const d = new Date(i.date);
    return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  });
  const expenses = month.filter(i => i.type === 'expense');
  const spent = sum(expenses);
  const income = sum(month.filter(i => i.type === 'income'));

  // Last 7 days, for the chart
  const days = [6, 5, 4, 3, 2, 1, 0].map(n => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
    const list = data.items.filter(i => new Date(i.date).toDateString() === d.toDateString());
    return { label: d.getDate(), in: sum(list.filter(i => i.type === 'income')), out: sum(list.filter(i => i.type === 'expense')) };
  });
  const top = Math.max(1, ...days.map(d => Math.max(d.in, d.out)));

  const needs = sum(expenses.filter(i => NEEDS.includes(i.category)));
  const rule = [['Needs (50%)', needs, 0.5], ['Wants (30%)', spent - needs, 0.3], ['Savings (20%)', Math.max(0, income - spent), 0.2]];

  const entry = i => (
    <Tap key={i.id} style={[card, s.between]} onLongPress={() => confirmDelete(() => save({ items: data.items.filter(x => x.id !== i.id) }))}>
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
  const key = i => [i.type, i.category, i.amount, new Date(i.date).toDateString()].join('|');
  const duplicates = data.items.filter((i, n) => !i.checked && data.items.findIndex(x => key(x) === key(i)) < n);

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
      if (b.notice) Notifications.cancelScheduledNotificationAsync(b.notice).catch(() => {});
      save({ bills: bills.filter(x => x.id !== b.id) });
    });

  // Analysis: compare months and average them
  const num = t => Number(t.replace(/,/g, '')) || 0;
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
  const over = Object.keys(CATS).filter(k => data.limits?.[k] && sum(expenses.filter(i => i.category === k)) > data.limits[k]);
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
    <View style={[s.track, { backgroundColor: c.soft }]}>
      <Grow side="width" to={Math.max(0, Math.min(part, 1))} style={{ height: 10, backgroundColor: color }} />
    </View>
  );
  const row = (left, right, color) => (
    <View style={s.between}>
      <Text style={text}>{left}</Text>
      <Text style={[text, color && { color }]}>{right}</Text>
    </View>
  );
  const chip = (label, on, press) => (
    <Tap key={label} onPress={press} style={[s.chip, { backgroundColor: on ? BLUE : c.soft }]}>
      <Text style={[text, s.center, on && s.white]}>{label}</Text>
    </Tap>
  );

  return (
    <SafeAreaView edges={['top']} style={[s.screen, { backgroundColor: c.bg }]}>
      <View style={[s.between, s.pad]}>
        <Text style={[s.title, { color: c.text }]}>{tab}</Text>
        {tab === 'Home' && (
          <Profile data={data} c={c} onSave={async change => {
            const updated = { ...data, ...change };
            await AsyncStorage.setItem(KEY, JSON.stringify(updated));
            setData(updated);
          }} />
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
              <TextInput style={[s.input, { backgroundColor: c.card, color: c.text }]} value={search} onChangeText={setSearch} placeholder="Search category" placeholderTextColor="#888" />
              {duplicates.map(i => (
                <View key={'d' + i.id} style={card}>
                  {row(`Possible duplicate: ${i.category}`, money(i.amount), RED)}
                  <View style={s.wrap}>
                    {chip('Keep both', false, () => save({ items: data.items.map(x => (x.id === i.id ? { ...x, checked: true } : x)) }))}
                    {chip('Delete copy', true, () => save({ items: data.items.filter(x => x.id !== i.id) }))}
                  </View>
                </View>
              ))}
              {data.items.filter(i => i.category.toLowerCase().includes(search.toLowerCase())).map(entry)}
            </>
          )}

          {tab === 'Budgets' && (
            <>
              <View style={s.wrap}>{['Limits', 'Insights', 'Forecast'].map(p => chip(p, page === p, () => setPage(p)))}</View>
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
              {Object.entries(CATS).map(([k, color]) => {
                const total = sum(expenses.filter(i => i.category === k));
                const limit = data.limits?.[k] || 0;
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
                Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
                save({ profile: null, budget: 0, items: [], goals: [], limits: {}, favorites: [], rules: [], bills: [], debts: [], payday: 0 });
              }))}
            </>
          )}
        </Slide>
      </ScrollView>

      {(tab === 'Home' || tab === 'History') && (
        <View style={s.fab}>{chip('+ Add', true, () => open('expense'))}</View>
      )}

      <Modal visible={!!form} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior="padding" style={s.shade}>
          <ScrollView style={s.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.sheet, { backgroundColor: c.card }]}>
            <Text style={[text, s.center]}>{{ payday: 'Your payday', bill: 'New bill', debt: 'New debt', pay: 'Record payment', rule: 'New rule', limit: 'Category limit', budget: 'Monthly budget', goal: 'New goal', deposit: 'Add to goal', expense: 'New expense', income: 'New income' }[form?.kind]}</Text>
            {(form?.kind === 'expense' || form?.kind === 'income') && (
              <View style={s.wrap}>
                {['expense', 'income'].map(k => chip(k === 'expense' ? 'Expense' : 'Income', form.kind === k, () => setForm({ kind: k })))}
              </View>
            )}
            {(form?.kind === 'expense' || form?.kind === 'rule') && <View style={s.wrap}>{Object.keys(CATS).map(k => chip(k, cat === k, () => setCat(k)))}</View>}
            {['goal', 'bill', 'debt'].includes(form?.kind) && <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={name} onChangeText={setName} placeholder="Name" placeholderTextColor="#888" />}
            {form?.kind === 'rule' ? (
              <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={name} onChangeText={setName} placeholder="Word, e.g. uber" placeholderTextColor="#888" />
            ) : (
            <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={form?.kind === 'payday' ? 'Day of month (1-31)' : 'Amount'} placeholderTextColor="#888" />
            )}
            {(form?.kind === 'expense' || form?.kind === 'income') && (
              <>
                <TextInput style={[s.input, { backgroundColor: c.soft, color: c.text }]} value={note} onChangeText={setNote} placeholder="Note (optional)" placeholderTextColor="#888" />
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
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' },
  scroll: { flexGrow: 0, maxHeight: '85%' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, gap: 12 },
  input: { borderRadius: 14, padding: 16, fontSize: 20 },
});
