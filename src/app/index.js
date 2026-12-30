import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CUR = 'Rs';
const KEY = 'budget-data';
const CATS = { Food: '🍔', Transport: '🚌', Bills: '💡', Shopping: '🛍️', Fun: '🎮', Other: '📦' };
const money = n => `${CUR} ${Math.round(n).toLocaleString()}`;
const sum = list => list.reduce((t, i) => t + i.amount, 0);

// Button that shrinks when pressed
function Tap({ onPress, onLongPress, style, children }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = v => Animated.spring(scale, { toValue: v, useNativeDriver: true }).start();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} onPressIn={() => to(0.93)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

// Fades and slides its content into view
function Enter({ delay = 0, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 350, delay, useNativeDriver: true }).start();
  }, []);
  const y = v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return <Animated.View style={{ opacity: v, transform: [{ translateY: y }] }}>{children}</Animated.View>;
}

// Number that counts up or down
function Count({ value, style }) {
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = v.addListener(e => setShown(e.value));
    Animated.timing(v, { toValue: value, duration: 700, useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [value]);
  return <Text style={style}>{money(shown)}</Text>;
}

// Progress bar that grows
function Bar({ part, color }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: Math.min(part, 1), useNativeDriver: false, bounciness: 8 }).start();
  }, [part]);
  const width = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={s.track}>
      <Animated.View style={{ height: 10, width, backgroundColor: color }} />
    </View>
  );
}

export default function App() {
  const [data, setData] = useState({ budget: 0, items: [] });
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('Home');
  const [sheet, setSheet] = useState(null); // 'expense', 'income' or 'budget'
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('Food');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(v => {
        if (v) setData(JSON.parse(v));
        setReady(true);
      })
      .catch(() => Alert.alert('Could not load your data', 'Close the app and open it again.'));
  }, []);

  const save = next => {
    setData(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => Alert.alert('Could not save'));
  };

  const open = kind => {
    setAmount('');
    setSheet(kind);
  };

  const submit = () => {
    const value = Number(amount.replace(/,/g, ''));
    if (!(value > 0)) return Alert.alert('Enter an amount above 0');
    if (sheet === 'budget') save({ ...data, budget: value });
    else {
      const category = sheet === 'income' ? 'Income' : cat;
      const item = { id: Date.now().toString(), amount: value, type: sheet, category, date: new Date().toISOString() };
      save({ ...data, items: [item, ...data.items] });
    }
    setSheet(null);
  };

  const remove = id =>
    Alert.alert('Delete this entry?', '', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => save({ ...data, items: data.items.filter(i => i.id !== id) }) },
    ]);

  const now = new Date().toISOString();
  const thisMonth = d => new Date(d).getMonth() === new Date(now).getMonth() && new Date(d).getFullYear() === new Date(now).getFullYear();
  const month = data.items.filter(i => thisMonth(i.date));
  const expenses = month.filter(i => i.type === 'expense');
  const spent = sum(expenses);
  const income = sum(month.filter(i => i.type === 'income'));
  const left = data.budget - spent;

  if (!ready) return null;

  return (
    <SafeAreaView style={s.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={s.body}>
        <Enter key={tab}>
          <Text style={s.title}>{tab === 'Home' ? 'My Budget' : 'Where it went'}</Text>
        </Enter>

        {tab === 'Home' ? (
          <>
            <Enter delay={80}>
              <Tap style={s.hero} onPress={() => open('budget')}>
                <Text style={s.white}>{data.budget ? 'Left this month' : 'Tap to set a monthly budget'}</Text>
                <Count value={data.budget ? left : 0} style={s.big} />
                <Bar part={data.budget ? spent / data.budget : 0} color={left < 0 ? '#FF9B8A' : '#B7F5D8'} />
                <View style={s.between}>
                  <Text style={s.white}>Spent {money(spent)}</Text>
                  <Text style={s.white}>Income {money(income)}</Text>
                </View>
              </Tap>
            </Enter>

            {month.length === 0 && <Text style={s.text}>No entries yet. Tap + to add one.</Text>}
            {month.map((i, n) => (
              <Enter key={i.id} delay={Math.min(n, 8) * 60}>
                <Tap style={s.card} onLongPress={() => remove(i.id)}>
                  <View style={s.between}>
                    <Text style={s.text}>{CATS[i.category] || '💰'}  {i.category}</Text>
                    <Text style={[s.text, i.type === 'income' && s.plus]}>
                      {i.type === 'income' ? '+' : '-'} {money(i.amount)}
                    </Text>
                  </View>
                </Tap>
              </Enter>
            ))}
            {month.length > 0 && <Text style={s.hint}>Press and hold an entry to delete it.</Text>}
          </>
        ) : (
          Object.keys(CATS).map((c, n) => {
            const total = sum(expenses.filter(i => i.category === c));
            return (
              <Enter key={c} delay={n * 70}>
                <View style={s.card}>
                  <View style={s.between}>
                    <Text style={s.text}>{CATS[c]}  {c}</Text>
                    <Count value={total} style={s.text} />
                  </View>
                  <Bar part={spent ? total / spent : 0} color="#5B4BDB" />
                </View>
              </Enter>
            );
          })
        )}
      </ScrollView>

      <View style={s.nav}>
        <Tap style={s.pill} onPress={() => setTab('Home')}>
          <Text style={[s.text, tab === 'Home' && s.on]}>Home</Text>
        </Tap>
        <Tap style={s.add} onPress={() => open('expense')}>
          <Text style={s.big}>+</Text>
        </Tap>
        <Tap style={s.pill} onPress={() => setTab('Stats')}>
          <Text style={[s.text, tab === 'Stats' && s.on]}>Stats</Text>
        </Tap>
      </View>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <KeyboardAvoidingView behavior="padding" style={s.shade}>
          <View style={s.sheet}>
            <Text style={s.heading}>{sheet === 'budget' ? 'Monthly budget' : 'New entry'}</Text>
            {sheet !== 'budget' && (
              <View style={s.wrap}>
                {['expense', 'income'].map(t => (
                  <Tap key={t} style={[s.pill, sheet === t && s.picked]} onPress={() => setSheet(t)}>
                    <Text style={s.text}>{t === 'expense' ? 'Expense' : 'Income'}</Text>
                  </Tap>
                ))}
              </View>
            )}
            {sheet === 'expense' && (
              <View style={s.wrap}>
                {Object.keys(CATS).map(c => (
                  <Tap key={c} style={[s.pill, cat === c && s.picked]} onPress={() => setCat(c)}>
                    <Text style={s.text}>{CATS[c]} {c}</Text>
                  </Tap>
                ))}
              </View>
            )}
            <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="Amount" placeholderTextColor="#777" autoFocus />
            <Tap style={s.button} onPress={submit}>
              <Text style={s.white}>Save</Text>
            </Tap>
            <Tap style={s.pill} onPress={() => setSheet(null)}>
              <Text style={s.text}>Cancel</Text>
            </Tap>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F3FC' },
  body: { padding: 20, gap: 12 },
  title: { fontSize: 32, fontWeight: '800', color: '#1D1940' },
  heading: { fontSize: 22, fontWeight: '700', color: '#1D1940' },
  hero: { backgroundColor: '#5B4BDB', borderRadius: 24, padding: 22, gap: 12 },
  big: { color: '#fff', fontSize: 36, fontWeight: '800' },
  white: { color: '#fff', fontSize: 15, textAlign: 'center' },
  text: { color: '#1D1940', fontSize: 16, textAlign: 'center' },
  on: { color: '#5B4BDB', fontWeight: '800' },
  plus: { color: '#137A4B' },
  hint: { color: '#6B6890', textAlign: 'center' },
  track: { height: 10, borderRadius: 5, backgroundColor: '#00000022', overflow: 'hidden' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  nav: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: 8 },
  add: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#5B4BDB', alignItems: 'center', justifyContent: 'center' },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0006' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { backgroundColor: '#ECEAF8', borderRadius: 14, paddingVertical: 11, paddingHorizontal: 16 },
  picked: { backgroundColor: '#C9C2FF' },
  input: { backgroundColor: '#F4F3FC', color: '#1D1940', borderRadius: 14, padding: 16, fontSize: 24 },
  button: { backgroundColor: '#5B4BDB', borderRadius: 14, padding: 16 },
});
