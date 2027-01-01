import {categoryFor, validSubcategory} from '../utils/categories';
import {useBudgetData} from '../hooks/useBudgetData';
import { PressButton as Pressable } from './AnimatedUI';
import {original} from "../utils/rates";
import { AccountPicker } from './AccountPicker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BottomSheetModal, BottomSheetView } from '@expo/ui/community/bottom-sheet';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CURRENCIES } from '../constants/preferences';
import { BNPL_PROVIDERS, createBnplPlan, getBnplSummary } from '../utils/bnpl';
import { fromBaseCurrency, parseAmount, toBaseCurrency } from '../utils/financial';
import { advanceBillingDate, getSubscriptionProjections } from '../utils/subscriptions';

const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];

export function CommitmentManager({
  kind,
  data,
  c,
  preferences,
  money,
  save,
  confirmDelete,
  logSubscriptionPayment,
  logBnplPayment,
}) {
  const {persist} = useBudgetData();
  const lock = useRef(false);
  const [busy,setBusy] = useState(false);
  const suggested = useRef(null);
  const guarded = async action => {
    if(lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await action(); }
    catch(error) { Alert.alert('Could not save', error.message); }
    finally { lock.current=false; setBusy(false); }
  };
  const [chosen,chooseAccount]=useState(null);
  const accountId=data.accounts.some(a=>a.id===chosen&&!a.archived)?chosen:data.defaultAccount;
  const sheetRef = useRef(null);
  const dirtyRef = useRef(false);
  const [formType, setFormType] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [fees, setFees] = useState('');
  const [installments, setInstallments] = useState('3');
  const [provider, setProvider] = useState(BNPL_PROVIDERS[0].name);
  const [currency, setCurrency] = useState(preferences.defaultCurrency || 'LKR');
  const [cycle, setCycle] = useState('monthly');
  const [nextBillingDate, setNextBillingDate] = useState(() => {
    return new Date(advanceBillingDate(new Date().toISOString(), 'monthly'));
  });
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const markDirty = setter => value => {
    dirtyRef.current = true;
    setter(value);
  };
  const clearDirty = () => {
    dirtyRef.current = false;
  };

  const availableCurrencies = useMemo(
    () => CURRENCIES.filter(item => item.code === 'LKR' || preferences.exchangeRates?.[item.code]),
    [preferences.exchangeRates]
  );
  const bnplSummary = getBnplSummary(data.bnplPlans || []);
  const subscriptionSummary = getSubscriptionProjections(
    data.subscriptions || [],
    preferences.exchangeRates
  );

  useEffect(() => {
    if (formType) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [formType]);

  const openForm = (type, plan = null) => {
    clearDirty();
    setSelectedPlan(plan);
    setName('');
    setAmount('');
    setDownPayment('');
    setFees('');
    setInstallments('3');
    setProvider(BNPL_PROVIDERS[0].name);
    setCurrency(preferences.defaultCurrency || 'LKR');
    setCycle('monthly');
    setNextBillingDate(new Date(advanceBillingDate(new Date().toISOString(), 'monthly')));
    setDatePickerVisible(false);
    if (type === 'payment' && plan) {
      const nextInstallment = (plan.schedule || []).find(item => item.status !== 'paid');
      const nextAmount = nextInstallment
        ? nextInstallment.amount - nextInstallment.paidAmount
        : 0;
      const displayAmount = fromBaseCurrency(
        nextAmount,
        preferences.defaultCurrency,
        preferences.exchangeRates
      );
      suggested.current = {display:Math.round(displayAmount * 100) / 100, base:Math.round(nextAmount*100)/100};
      setAmount(nextInstallment ? String(Math.round(displayAmount * 100) / 100) : '');
      setCurrency(preferences.defaultCurrency || 'LKR');
    }
    setFormType(type);
  };

  const closeForm = () => {
    if (!dirtyRef.current) {
      setFormType(null);
      return;
    }
    Alert.alert('Discard changes?', 'Your unsaved changes will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { clearDirty(); setFormType(null); } },
    ]);
  };

  const saveForm = async () => {
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Enter a valid amount', 'The amount must be greater than zero.');
      return;
    }

    try {
      if (formType === 'bnpl') {
        const down = parseAmount(downPayment || '0');
        const fee = parseAmount(fees || '0');
        const count = Number(installments);
        if (!Number.isFinite(down) || down < 0 || down > value) {
          Alert.alert('Check the down payment', 'It must be zero or less than the purchase amount.');
          return;
        }
        if (!Number.isFinite(fee) || fee < 0 || !Number.isInteger(count) || count < 1 || count > 60) {
          Alert.alert('Check the plan details', 'Fees must be non-negative and installments must be from 1 to 60.');
          return;
        }
        const downLkr = toBaseCurrency(down, preferences);
        const plan = createBnplPlan({
          id: `bnpl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          merchant: name.trim(),
          provider,
          totalAmount: toBaseCurrency(value, preferences),
          downPayment: downLkr,
          interestAndFees: toBaseCurrency(fee, preferences),
          installmentsCount: count,
        });
        const downPaymentTransaction = downLkr > 0
          ? {
            id: `bnpl-down-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            bnplPlanId: plan.id, downPayment: true,
            type: 'expense',
            category: categoryFor(data,'Buy Now, Pay Later'),
            subcategory: validSubcategory(data.categories,categoryFor(data,'Buy Now, Pay Later'),provider),
            merchant: name.trim() || provider,
            accountId,conversion:original(down,preferences),amount: downLkr,
            note: `${provider} down payment`,
            date: new Date().toISOString(),
            paymentMethod: 'Cash',
          }
          : null;
        await persist(current => ({
          ...current,
          bnplPlans: [plan, ...(current.bnplPlans || [])],
          ...(downPaymentTransaction && { items: [downPaymentTransaction, ...(current.items || [])] }),
        }));
      } else if (formType === 'subscription') {
        if (!name.trim()) {
          Alert.alert('Enter a subscription name', 'Add a name so you can recognize this recurring cost.');
          return;
        }
        toBaseCurrency(value, { ...preferences, defaultCurrency: currency });
        const subscription = {
          id: `subscription-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: name.trim(),
          amount: value,
          currency,
          cycle,
          status: 'active',
          nextBillingDate: nextBillingDate.toISOString(),
        };
        await persist(current => ({ ...current, subscriptions: [subscription, ...(current.subscriptions || [])] }));
      } else if (formType === 'payment' && selectedPlan) {
        const payment = value===suggested.current?.display ? suggested.current.base : toBaseCurrency(value, preferences);
        await logBnplPayment(selectedPlan.id, payment,accountId,original(value,preferences));
      }
      clearDirty();
      setFormType(null);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      Alert.alert('Check the payment', error.message);
    }
  };

  const heading = kind === 'bnpl' ? 'Buy now, pay later' : 'Subscriptions';
  const formHeading = formType === 'bnpl'
    ? 'New installment plan'
    : formType === 'payment'
      ? 'Record a payment'
      : 'New subscription';

  return (
    <>
      <View style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 8 }}>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{heading}</Text>
        <AccountPicker accounts={data.accounts} value={accountId} onChange={chooseAccount} c={c} label="Pay from"/>
        {kind === 'bnpl' ? (
          <>
            <SummaryLine label="Outstanding" value={money(bnplSummary.outstanding)} c={c} />
            <SummaryLine label="Due this month" value={money(bnplSummary.monthlyObligation)} c={c} />
          </>
        ) : (
          <>
            <SummaryLine label="Monthly equivalent" value={money(subscriptionSummary.monthly)} c={c} />
            <SummaryLine label="Annual equivalent" value={money(subscriptionSummary.annual)} c={c} />
            {subscriptionSummary.unpricedCount > 0 && (
              <Text style={{ color: c.negative, fontSize: 13 }}>
                {subscriptionSummary.unpricedCount} active subscription(s) need an exchange rate in Settings.
              </Text>
            )}
          </>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => openForm(kind === 'bnpl' ? 'bnpl' : 'subscription')}
        style={{ backgroundColor: c.accent, borderRadius: 14, padding: 14 }}>
        <Text style={{ color: c.accentText, fontWeight: '700', textAlign: 'center' }}>
          {kind === 'bnpl' ? 'Add installment plan' : 'Add subscription'}
        </Text>
      </Pressable>

      {kind === 'bnpl'
        ? (data.bnplPlans || []).map(plan => {
          const scheduled = (plan.schedule || []).reduce((sum, item) => sum + item.amount, 0);
          const paid = (plan.schedule || []).reduce((sum, item) => sum + item.paidAmount, 0);
          const outstanding = Math.max(0, scheduled - paid);
          const nextInstallment = (plan.schedule || []).find(item => item.status !== 'paid');
          return (
            <View key={plan.id} style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 9 }}>
              <SummaryLine label={plan.merchant || plan.provider} value={money(outstanding)} c={c} />
              <Text style={{ color: c.muted, fontSize: 13 }}>
                {plan.provider} · {plan.installmentsCount} payments
                {nextInstallment ? ` · Next due ${new Date(nextInstallment.dueDate).toLocaleDateString()}` : ' · Complete'}
              </Text>
              <View style={{ height: 6, backgroundColor: c.soft, borderRadius: 4, overflow: 'hidden' }}>
                <View style={{ width: `${scheduled ? Math.min(100, (paid / scheduled) * 100) : 100}%`, height: '100%', backgroundColor: c.positive }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {outstanding > 0 && (
                  <Action label="Record payment" c={c} onPress={() => openForm('payment', plan)} />
                )}
                <Action
                  label="Delete"
                  destructive
                  c={c}
                  onPress={() => confirmDelete(() => save(current => ({
                    ...current,
                    bnplPlans: (current.bnplPlans || []).filter(item => item.id !== plan.id),
                  })))}
                />
              </View>
            </View>
          );
        })
        : (data.subscriptions || []).map(subscription => (
          <View key={subscription.id} style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 9 }}>
            <SummaryLine
              label={subscription.name}
              value={`${subscription.currency} ${Number(subscription.amount).toLocaleString('en-LK')}`}
              c={c}
            />
            <Text style={{ color: c.muted, fontSize: 13 }}>
              {subscription.cycle} · Next billing {new Date(subscription.nextBillingDate).toLocaleDateString()}
              {subscription.status !== 'active' ? ' · Paused' : ''}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {subscription.status === 'active' && (
                <Action label="Log payment" c={c} onPress={() => Alert.alert('Record payment?', subscription.name, [
                  {text:'Cancel',style:'cancel'},
                  {text:'Record',onPress:()=>guarded(()=>logSubscriptionPayment(subscription.id,accountId))}
                ])} />
              )}
              <Action
                label={subscription.status === 'active' ? 'Pause' : 'Resume'}
                c={c}
                onPress={() => save(current => ({
                  ...current,
                  subscriptions: (current.subscriptions || []).map(item =>
                    item.id === subscription.id
                      ? { ...item, status: item.status === 'active' ? 'paused' : 'active' }
                      : item
                  ),
                }))}
              />
              <Action
                label="Delete"
                destructive
                c={c}
                onPress={() => confirmDelete(() => save(current => ({
                  ...current,
                  subscriptions: (current.subscriptions || []).filter(item => item.id !== subscription.id),
                })))}
              />
            </View>
          </View>
        ))}

      {(kind === 'bnpl' ? data.bnplPlans : data.subscriptions).length === 0 && (
        <View style={{ backgroundColor: c.card, borderRadius: 16, padding: 16 }}>
          <Text style={{ color: c.muted }}>
            {kind === 'bnpl'
              ? 'Add a Koko, Mintpay, card installment, or custom plan to track what remains.'
              : 'Track memberships here. Payments are logged only when you choose Log payment.'}
          </Text>
        </View>
      )}

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={['70%', '92%']}
        enablePanDownToClose
        onDismiss={() => {
          if (!formType) return;
          if (!dirtyRef.current) {
            setFormType(null);
            return;
          }
          Alert.alert('Discard changes?', 'Your unsaved changes will be lost.', [
            { text: 'Keep editing', style: 'cancel', onPress: () => sheetRef.current?.present() },
            { text: 'Discard', style: 'destructive', onPress: () => { clearDirty(); setFormType(null); } },
          ]);
        }}>
        <BottomSheetView style={{ flex: 1 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: c.card }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
              <Pressable accessibilityRole="button" onPress={closeForm}>
                <Text style={{ color: c.accent, fontSize: 16 }}>Close</Text>
              </Pressable>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{formHeading}</Text>
              <View style={{ width: 44 }} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 44, gap: 14 }}>
              {kind==='bnpl' && <AccountPicker accounts={data.accounts} value={accountId} onChange={chooseAccount} c={c} label="Pay from"/>}
              {formType === 'bnpl' && (
                <>
                  <ChoiceList label="Provider" options={BNPL_PROVIDERS.map(item => item.name)} value={provider} onChange={markDirty(setProvider)} c={c} />
                  <TextInput value={name} onChangeText={markDirty(setName)} placeholder="Merchant or purchase (optional)" placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <TextInput value={amount} onChangeText={markDirty(setAmount)} keyboardType="decimal-pad" placeholder={`Purchase total (${preferences.defaultCurrency || 'LKR'})`} placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <TextInput value={downPayment} onChangeText={markDirty(setDownPayment)} keyboardType="decimal-pad" placeholder={`Down payment (${preferences.defaultCurrency || 'LKR'})`} placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <TextInput value={fees} onChangeText={markDirty(setFees)} keyboardType="decimal-pad" placeholder={`Interest and fees (${preferences.defaultCurrency || 'LKR'})`} placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <TextInput value={installments} onChangeText={markDirty(setInstallments)} keyboardType="number-pad" placeholder="Installments (1-60)" placeholderTextColor={c.muted} style={inputStyle(c)} />
                </>
              )}
              {formType === 'payment' && (
                <>
                  <Text style={{ color: c.muted }}>
                    {selectedPlan?.merchant || selectedPlan?.provider} · Outstanding {money(
                      selectedPlan?.schedule?.reduce((sum, item) => sum + item.amount - item.paidAmount, 0) || 0
                    )}
                  </Text>
                  <TextInput value={amount} onChangeText={markDirty(setAmount)} keyboardType="decimal-pad" placeholder={`Payment amount (${preferences.defaultCurrency || 'LKR'})`} placeholderTextColor={c.muted} style={inputStyle(c)} />
                </>
              )}
              {formType === 'subscription' && (
                <>
                  <TextInput value={name} onChangeText={markDirty(setName)} placeholder="Subscription name" placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <TextInput value={amount} onChangeText={markDirty(setAmount)} keyboardType="decimal-pad" placeholder="Amount per billing cycle" placeholderTextColor={c.muted} style={inputStyle(c)} />
                  <ChoiceList label="Currency" options={availableCurrencies.map(item => item.code)} value={currency} onChange={markDirty(setCurrency)} c={c} />
                  <ChoiceList label="Billing cycle" options={CYCLES} value={cycle} onChange={markDirty(setCycle)} c={c} />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDatePickerVisible(true)}
                    style={{ backgroundColor: c.soft, borderRadius: 12, padding: 14 }}>
                    <Text style={{ color: c.text }}>Next billing · {nextBillingDate.toLocaleDateString()}</Text>
                  </Pressable>
                  {datePickerVisible && (
                    <DateTimePicker
                      value={nextBillingDate}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'compact' : 'default'}
                      minimumDate={new Date()}
                      onChange={(event, date) => {
                        setDatePickerVisible(false);
                        if (event.type !== 'dismissed' && date) markDirty(setNextBillingDate)(date);
                      }}
                    />
                  )}
                </>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy} onPress={() => guarded(saveForm)}
                style={{ backgroundColor: c.accent, borderRadius: 14, padding: 15 }}>
                <Text style={{ color: c.accentText, textAlign: 'center', fontWeight: '700' }}>
                  {busy ? 'Saving…' : formType === 'payment' ? 'Save payment' : 'Save'}
                </Text>
              </Pressable>
            </ScrollView>
          </SafeAreaView>
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}

function SummaryLine({ label, value, c }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <Text numberOfLines={1} style={{ color: c.text, flex: 1, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: c.text, fontWeight: '700' }}>{value}</Text>
    </View>
  );
}

function Action({ label, c, onPress, destructive = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ backgroundColor: c.soft, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10 }}>
      <Text style={{ color: destructive ? c.negative : c.accent, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

function ChoiceList({ label, options, value, onChange, c }) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: c.text, fontWeight: '600' }}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {options.map(option => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option }}
            onPress={() => onChange(option)}
            style={{ backgroundColor: value === option ? c.accent : c.soft, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 }}>
            <Text style={{ color: value === option ? c.accentText : c.text }}>{option}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function inputStyle(c) {
  return {
    backgroundColor: c.soft,
    color: c.text,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  };
}
