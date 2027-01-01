import { AccountCard } from '../../components/AccountCard';
import { RateSource } from '../../components/RateSource';
import { useState, useRef } from 'react';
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
  correctTransfer,
  deleteTransfer,
} from '../../utils/accounts';
import {
  formatColomboDate,
  formatMoney,
  sumAmounts,
  toBaseCurrency,
} from '../../utils/financial';
import { activity } from '../../utils/activity';
import { CURRENCIES } from '../../constants/preferences';
import { LedgerMotion, Tap } from '../../components/AnimatedUI';
import { AccountPicker } from '../../components/AccountPicker';
import { Activity } from '../../components/Activity';

function useAccountSave() {
  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  async function run(operation) {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      await operation();
      router.back();
    } catch (e) {
      lock.current = false;
      setSaving(false);
      Alert.alert('Check details', e.message);
    }
  }
  return { run, saving };
}
function go(mode, id = '') {
  router.push({ pathname: '/accounts', params: { mode, id } });
}
export default function Accounts() {
  const { data } = useBudgetData();
  const { mode, id, transferId } = useLocalSearchParams();
  if (!data) return null;
  return (
    <AccountPage
      data={data}
      mode={mode}
      id={id}
      transferId={transferId}
      key={mode + id + transferId}
    />
  );
}
function AccountPage({ data, mode, id, transferId }) {
  const { save, persist } = useBudgetData();
  const previous = data.transfers.find((t) => t.id === transferId);
  const { run, saving } = useAccountSave();

  const [manage, setManage] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [source, setSource] = useState(previous?.from || id);
  const [key] = useState(
    () => Date.now() + '-' + Math.random().toString(36).slice(2),
  );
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
      : previous
        ? String(previous.amount)
        : '',
  );
  const [fee, charge] = useState(
    previous
      ? String(
          previous.fee ??
            data.items.find((i) => i.id === previous.id + '-fee')?.amount ??
            0,
        )
      : '',
  );
  const [to, choose] = useState(previous?.to || '');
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
      disabled={saving}
      accessibilityRole="button"
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: on ? c.accent : c.soft,
      }}
      onPress={fn}
    >
      <Text style={{ color: on ? c.accentText : c.text, fontWeight: '600' }}>
        {saving && fn === commit ? 'Saving…' : s}
      </Text>
    </Tap>
  );
  const field = (title, value, onChangeText, numeric = false) => (
    <View style={{ gap: 6 }}>
      {label(title)}
      <TextInput
        accessibilityLabel={title}
        value={value}
        secureTextEntry={hidden && numeric}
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
        {p.automatic && <RateSource c={c} />}
      </ScrollView>
    </SafeAreaView>
  );
  async function commit(remove = false) {
    return run(async () => {
      const date = new Date().toISOString();
      if (transferId && !previous) throw Error('Transfer no longer exists.');
      if (remove === true && previous) {
        await persist((d) => deleteTransfer(d, previous.id));
        return;
      }
      if (mode !== 'edit' && current?.archived)
        throw Error('Restore this account first.');
      if (
        !/^-?\d+(\.\d{1,2})?$/.test(amount || '0') ||
        !Number.isSafeInteger(Math.round(Number(amount) * 100))
      )
        throw Error('Enter a valid amount with up to two decimals.');
      if (mode === 'transfer') {
        if (!/^\d+(\.\d{1,2})?$/.test(fee || '0'))
          throw Error('Check the fee.');
        const move = {
          id: previous?.id || key,
          from: source,
          to,
          amount: Number(amount),
          fee: Number(fee),
          date: previous?.date || date,
        };
        await persist((d) =>
          previous ? correctTransfer(d, move) : transfer(d, move),
        );
      } else if (mode === 'reconcile') {
        if (!amount) throw Error('Enter the recorded balance.');
        await persist((d) => reconcile(d, id, Number(amount), key, date));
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
        await persist((d) => ({
          ...d,
          accounts: current
            ? d.accounts.map((a) => (a.id === id ? account : a))
            : [...d.accounts, account],
          defaultAccount: primary ? account.id : d.defaultAccount,
        }));
      }
    });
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
        <Text style={{ color: c.muted }}>
          Locally recorded balances · No bank connection
        </Text>
        {accounts.map((a) => (
          <LedgerMotion key={a.id}>
            <AccountCard
              account={a}
              c={c}
              primary={a.id === data.defaultAccount}
              balance={money(byId[a.id], a.currency)}
              last={history(a.id)[0]}
              onPress={() => go('detail', a.id)}
            />
          </LedgerMotion>
        ))}
      </>,
    );
  if (mode === 'transfer' || mode === 'reconcile')
    return page(
      mode === 'transfer'
        ? previous
          ? 'Correct transfer'
          : 'Transfer'
        : 'Reconcile',
      <View style={card}>
        {mode === 'transfer' ? (
          <AccountPicker
            accounts={accounts}
            value={source}
            label="From"
            onChange={(v) => {
              setSource(v);
              if (to === v) choose('');
            }}
            c={c}
          />
        ) : (
          label(current.name + ' · ' + money(byId[id]), 19)
        )}
        {mode === 'transfer' && (
          <AccountPicker
            label="Destination"
            accounts={accounts.filter((a) => a.id !== source)}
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
          mode === 'transfer'
            ? previous
              ? 'Save correction'
              : 'Record transfer'
            : 'Record adjustment',
          commit,
          true,
        )}
        {previous &&
          (confirmRemove ? (
            <View style={{ gap: 8 }}>
              {label('Remove this transfer and its fee from both accounts?')}
              {button('Confirm removal', () => commit(true))}
              {button('Cancel', () => setConfirmRemove(false))}
            </View>
          ) : (
            button('Remove transfer', () => setConfirmRemove(true))
          ))}
      </View>,
    );
  function history(key) {
    const name = (k) => accounts.find((a) => a.id === k)?.name;
    return [
      ...data.items.filter((i) => i.accountId === key),
      ...data.adjustments
        .filter((i) => i.accountId === key)
        .map((i) => {
          const loan=i.loanId&&data.loans?.find(l=>l.id===i.loanId);
          const category=loan?(i.loanPaymentId?'Repayment':loan.kind)+' · '+loan.name:'Adjustment';
          return {...i,category};
        }),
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
    save((d) => {
      const next = [...d.accounts];
      const i = next.findIndex((a) => a.id === id);
      if (i < 0 || !next[i + delta]) return d;
      next.splice(i + delta, 0, ...next.splice(i, 1));
      return { ...d, accounts: next };
    });
    router.back();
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
          {!current.archived && button('Reconcile', () => go('reconcile', id))}
          {button('Manage', () => setManage(!manage), manage)}
        </View>
      </View>
      {manage && (
        <LedgerMotion style={wrap}>
          {button('Edit account', () => go('edit', id))}
          {accounts[0] !== current && button('Move up', () => shift(-1))}
          {accounts.at(-1) !== current && button('Move down', () => shift(1))}
          {button(current.archived ? 'Restore' : 'Archive', () => {
            if (id === data.defaultAccount)
              return Alert.alert('Choose another default account first');
            save((d) => ({
              ...d,
              accounts: d.accounts.map((a) =>
                a.id === id ? { ...a, archived: !a.archived } : a,
              ),
            }));
            router.back();
          })}
        </LedgerMotion>
      )}
      <View style={card}>
        <Activity
          items={data.items.filter((i) => i.accountId === id)}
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
            <View style={wrap}>
              {label(formatColomboDate(i.date))}
              {i.from &&
                i.to &&
                button('Review transfer', () =>
                  router.push({
                    pathname: '/accounts',
                    params: { mode: 'transfer', id: i.from, transferId: i.id },
                  }),
                )}
              {['expense', 'income'].includes(i.type) &&
                button('Details', () =>
                  router.push({
                    pathname: '/history',
                    params: { transactionId: i.id },
                  }),
                )}
            </View>
          </View>
        ))}
      </View>
    </>,
  );
}
