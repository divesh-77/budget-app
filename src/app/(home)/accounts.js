import {RateSource} from '../../components/RateSource';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useBudgetData } from '../../hooks/useBudgetData';
import { resolveTheme } from '../../utils/theme';
import {
  balances,
  colors,
  providers,
  reconcile,
  transfer,
} from '../../utils/accounts';
import { formatMoney, sumAmounts, toBaseCurrency } from '../../utils/financial';
import { activity } from '../../utils/activity';
import { CURRENCIES } from '../../constants/preferences';
import { Tap } from '../../components/AnimatedUI';
import { AccountPicker } from '../../components/AccountPicker';
import { Activity } from '../../components/Activity';

function go(mode, id = '') {
  router.push({ pathname: '/accounts', params: { mode, id } });
}
export default function Accounts() {
  const { data } = useBudgetData();
  const { mode, id } = useLocalSearchParams();
  if (!data) return null;
  return <AccountPage data={data} mode={mode} id={id} key={mode + id} />;
}
function AccountPage({ data, mode, id }) {
  const { save } = useBudgetData();
  const { accounts, preferences: p } = data;
  const c = resolveTheme(p, useColorScheme());
  const { combined, byId } = balances(data);
  const current = accounts.find((a) => a.id === id);
  const [draft, set] = useState(
    current || {
      name: '',
      provider: '',
      currency: 'LKR',
      color: colors[0],
      icon: '🏦',
      type: 'Bank',
      include: true,
    },
  );
  const [search, query] = useState('');
  const [primary, prefer] = useState(id === data.defaultAccount);
  const [amount, enter] = useState(
    current && mode === 'edit'
      ? String(current.openingOriginal ?? current.opening)
      : '',
  );
  const [fee, charge] = useState('');
  const [to, choose] = useState('');
  const [period, filter] = useState('30D');
  const [all, showAll] = useState(false);
  const hidden = p.amountsVisible === false;
  const money = (n, currency = 'LKR') =>
    hidden
      ? '••••'
      : formatMoney(n, {
          ...p,
          defaultCurrency: currency,
          secondaryCurrencies: [],
          currencyFormat: 'code',
        });
  const card = {
    backgroundColor: c.card,
    padding: 18,
    borderRadius: 20,
    gap: 12,
  };
  const label = (s, size = 15) => (
    <Text
      style={{
        color: c.text,
        fontSize: size,
        fontWeight: size > 16 ? '700' : '500',
      }}
    >
      {s}
    </Text>
  );
  const button = (s, fn, on = false) => (
    <Tap
      key={s}
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: on ? c.accent : c.soft,
      }}
      onPress={fn}
    >
      <Text style={{ color: on ? c.accentText : c.text, fontWeight: '600' }}>
        {s}
      </Text>
    </Tap>
  );
  const field = (title, value, onChangeText, numeric = false) => (
    <View style={{ gap: 6 }}>
      {label(title)}
      <TextInput
        accessibilityLabel={title}
        value={value}
        onChangeText={onChangeText}
        keyboardType={numeric ? 'numbers-and-punctuation' : 'default'}
        style={{
          backgroundColor: c.soft,
          color: c.text,
          padding: 14,
          borderRadius: 14,
        }}
      />
    </View>
  );
  const wrap = { flexDirection: 'row', gap: 6, flexWrap: 'wrap' };
  const options = (key, list) => (
    <View style={wrap}>
      {list.map((v) =>
        button(v, () => set({ ...draft, [key]: v }), v === draft[key]),
      )}
    </View>
  );
  const page = (title, body) => (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <ScrollView
        contentContainerStyle={{ gap: 16, padding: 18, paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={wrap}>{button('‹ Back', () => router.back())}</View>
        {label(title, 28)}
        {body}
        {p.automatic && <RateSource c={c}/>}
      </ScrollView>
    </SafeAreaView>
  );
  function commit() {
    try {
      const date = new Date().toISOString(),
        key = String(Date.parse(date));
      if (
        !/^-?\d+(\.\d{1,2})?$/.test(amount || '0') ||
        !Number.isSafeInteger(Math.round(Number(amount) * 100))
      )
        throw Error('Enter a valid amount with up to two decimals.');
      if (mode === 'transfer') {
        if (!/^\d+(\.\d{1,2})?$/.test(fee || '0'))
          throw Error('Check the fee.');
        const move = {
          id: key,
          from: id,
          to,
          amount: Number(amount),
          fee: Number(fee),
          date,
        };
        transfer(data, move);
        save((d) => transfer(d, move));
      } else if (mode === 'reconcile') {
        if (!amount) throw Error('Enter the recorded balance.');
        save((d) => reconcile(d, id, Number(amount), key, date));
      } else {
        if (!draft.name.trim()) throw Error('Enter an account name.');
        const opening =
          current &&
          draft.currency === current.currency &&
          Number(amount) === (current.openingOriginal ?? current.opening)
            ? current.opening
            : toBaseCurrency(Number(amount), {
                ...p,
                defaultCurrency: draft.currency,
              });
        const account = {
          ...draft,
          id: id || key,
          name: draft.name.trim(),
          opening,
          openingOriginal: Number(amount),
        };
        save({
          accounts: current
            ? accounts.map((a) => (a.id === id ? account : a))
            : [...accounts, account],
          defaultAccount: primary ? account.id : data.defaultAccount,
        });
      }
      router.back();
    } catch (e) {
      Alert.alert('Check details', e.message);
    }
  }
  if (mode === 'edit')
    return page(
      current ? 'Edit account' : 'New account',
      <View style={card}>
        {!current && (
          <>
            {field('Find a bank or wallet', search, query)}
            <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
              {providers
                .filter((s) => s.toLowerCase().includes(search.toLowerCase()))
                .map((name) =>
                  button(name, () =>
                    set({
                      ...draft,
                      name,
                      provider: name,
                      type:
                        name === 'FriMi'
                          ? 'Digital wallet'
                          : name === 'My Purse'
                            ? 'Cash'
                            : 'Bank',
                    }),
                  ),
                )}
            </ScrollView>
          </>
        )}
        {['name', 'provider'].map((k) => (
          <View key={k}>
            {field(k === 'name' ? 'Account name' : 'Provider', draft[k], (v) =>
              set({ ...draft, [k]: v }),
            )}
          </View>
        ))}
        {options('type', [
          'Cash',
          'Wallet',
          'Bank',
          'Savings',
          'Current',
          'Digital wallet',
          'Credit card',
        ])}
        {options(
          'currency',
          CURRENCIES.map((v) => v.code),
        )}
        {field('Opening balance · ' + draft.currency, amount, enter, true)}
        {options('icon', ['🏦', '👛', '📱', '💳', '💰', '📁'])}
        <View style={wrap}>
          {colors.map((color) => (
            <Tap
              key={color}
              style={{
                borderRadius: 20,
                width: 44,
                height: 44,
                backgroundColor: color,
                borderColor: c.text,
                borderWidth: color === draft.color ? 3 : 0,
              }}
              onPress={() => set({ ...draft, color })}
            />
          ))}
        </View>
        {button(
          'Include in total',
          () => set({ ...draft, include: !draft.include }),
          draft.include,
        )}
        {!draft.archived &&
          button(
            'Default account',
            () => prefer(!primary || id === data.defaultAccount),
            primary,
          )}
        {button('Save account', commit, true)}
      </View>,
    );
  if (!current)
    return page(
      'Accounts',
      <>
        <View style={card}>
          {label('Combined recorded balance')}
          {label(money(combined), 26)}
          {button('Add account', () => go('edit'), true)}
        </View>
        {accounts.map((a) => {
          const last = history(a.id)[0];
          return (
            <Tap
              key={a.id}
              style={{ ...card, paddingVertical: 14, gap: 6 }}
              onPress={() => go('detail', a.id)}
            >
              <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
                <View style={{backgroundColor:a.color+'20',borderRadius:22,width:44,height:44,alignItems:'center',justifyContent:'center'}}>{label(a.icon,21)}</View>
                <View style={{flex:1,gap:4}}>
                  {label(a.name,17)}
                  <Text style={{color:c.muted,fontSize:13}}>{a.type}{a.archived?' · Archived':a.id===data.defaultAccount?' · Default':''}</Text>
                </View>
                <Text style={{color:c.muted,fontSize:22}}>›</Text>
              </View>
              {label(money(byId[a.id], a.currency),20)}
              {last&&<Text numberOfLines={1} style={{color:c.muted,fontSize:13}}>{last.category} · {money(last.amount)} · {new Date(last.date).toLocaleDateString()}</Text>}
            </Tap>
          );
        })}
      </>,
    );
  if (mode === 'transfer' || mode === 'reconcile')
    return page(
      mode === 'transfer' ? 'Transfer' : 'Reconcile',
      <View style={card}>
        {label(current.name + ' · ' + money(byId[id]), 19)}
        {mode === 'transfer' && (
          <AccountPicker
            label="Destination"
            accounts={accounts.filter((a) => a.id !== id)}
            value={to}
            onChange={choose}
            c={c}
          />
        )}
        {field(
          mode === 'transfer' ? 'Amount · LKR' : 'Actual balance · LKR',
          amount,
          enter,
          true,
        )}
        {mode === 'transfer' && field('Optional fee · LKR', fee, charge, true)}
        {button(
          mode === 'transfer' ? 'Record transfer' : 'Record adjustment',
          commit,
          true,
        )}
      </View>,
    );
  function history(key) {
    const name = (k) => accounts.find((a) => a.id === k)?.name;
    return [
      ...data.items.filter((i) => i.accountId === key),
      ...data.adjustments
        .filter((i) => i.accountId === key)
        .map((i) => ({ ...i, category: 'Adjustment' })),
      ...data.transfers
        .filter((t) => [t.from, t.to].includes(key))
        .map((t) => ({
          ...t,
          category: name(t.from) + ' → ' + name(t.to),
          amount: t.from === key ? -t.amount : t.amount,
        })),
    ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  }
  function shift(delta) {
    const next = [...accounts],
      i = next.indexOf(current);
    if (next[i + delta]) {
      next.splice(i, 1);
      next.splice(i + delta, 0, current);
      save({ accounts: next });
    }
  }
  const start = activity([], period)[0].date;
  const rows = history(id).filter((i) => all || new Date(i.date) >= start);
  const total = (k) => money(sumAmounts(rows.filter((i) => i.type === k)));
  return page(
    current.icon + ' ' + current.name,
    <>
      <View style={card}>
        {label('Recorded balance · ' + current.type)}
        {label(money(byId[id], current.currency), 26)}
        <View style={wrap}>
          {!current.archived &&
            button('Transfer', () => go('transfer', id), true)}
          {button('Edit', () => go('edit', id))}
          {button('Reconcile', () => go('reconcile', id))}
        </View>
      </View>
      <View style={card}>
        <Activity
          items={rows}
          c={c}
          money={money}
          hidden={hidden}
          period={period}
          setPeriod={(v) => {
            filter(v);
            showAll(false);
          }}
        />
      </View>
      <View style={card}>
        {button(
          all ? 'Show selected period' : 'All history',
          () => showAll(!all),
          all,
        )}
        {label('Income  ' + total('income'))}
        {label('Expenses  ' + total('expense'))}
        {rows.map((i) => (
          <View
            key={i.id}
            style={{
              gap: 4,
              paddingVertical: 8,
              borderTopWidth: 1,
              borderColor: c.soft,
            }}
          >
            {label(
              (i.merchant || i.category) +
                ' · ' +
                money(i.type === 'expense' ? -i.amount : i.amount),
            )}
            {label(new Date(i.date).toLocaleDateString())}
          </View>
        ))}
      </View>
      <View style={wrap}>
        {button('Move up', () => shift(-1))}
        {button('Move down', () => shift(1))}
        {button(current.archived ? 'Restore' : 'Archive', () => {
          if (id === data.defaultAccount)
            return Alert.alert('Choose another default account first');
          save({
            accounts: accounts.map((a) =>
              a.id === id ? { ...a, archived: !a.archived } : a,
            ),
          });
          router.back();
        })}
      </View>
    </>,
  );
}
