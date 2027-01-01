import {RecurringManager} from '../components/RecurringManager';
import {LoanManager} from '../components/LoanManager';
import {AllowanceManager} from '../components/AllowanceOverview';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PressButton as Pressable, Tap } from '../components/AnimatedUI';
import { CommitmentManager } from '../components/CommitmentManager';
import { getBnplSummary } from '../utils/bnpl';
import { getSubscriptionProjections } from '../utils/subscriptions';

const FEATURES = [
  {
    name: 'Goals',
    icon: '◎',
    description: 'Save toward what matters',
  },
  {
    name: 'Bills',
    icon: '▤',
    description: 'Stay ahead of upcoming costs',
  },
  {
    name: 'Debts',
    icon: '↘',
    description: 'Track what you still owe',
  },
  {
    name: 'Subscriptions',
    icon: '↻',
    description: 'Review recurring memberships',
  },
  {
    name: 'BNPL',
    icon: '▣',
    description: 'Track installment plans and payments',
  },
];

export function GoalsTab(props) {
  const {
    data,
    c,
    text,
    card,
    view,
    bills,
    monthly,
    yearly,
    when,
    removeBill,
    money,
    green,
    accent,
    chip,
    row,
    bar,
    open,
    confirmDelete,
    save,
    preferences,
    logSubscriptionPayment,
    logBnplPayment,
  } = props;
  const router = useRouter();
  const visible = preferences.amountsVisible !== false;
  const goals = data.goals || [];
  const debts = data.debts || [];
  const bnplSummary = getBnplSummary(data.bnplPlans || []);
  const subscriptionSummary = getSubscriptionProjections(
    data.subscriptions || [],
    preferences.exchangeRates
  );
  const saved = goals.reduce((total, goal) => total + Number(goal.saved || 0), 0);
  const target = goals.reduce((total, goal) => total + Number(goal.target || 0), 0);
  const debtRemaining = debts.reduce((total, debt) => total + debt.total - debt.paid, 0);

  if (view === 'Overview') {
    return (
      <>
        <View style={styles.intro}>
          <Text style={[text, styles.overviewTitle]}>Plan with intention</Text>
          <Text style={[text, styles.description]}>Your goals, regular bills, and debt in one calm place.</Text>
        </View>
        {FEATURES.map(feature => (
          <PlanFeatureCard
            key={feature.name}
            feature={feature}
            metric={feature.name === 'Goals'
              ? `${money(saved)} saved`
              : feature.name === 'Bills'
                ? `${money(monthly + yearly / 12)} / month`
                : feature.name === 'Debts'
                  ? `${money(debtRemaining)} remaining`
                  : feature.name === 'Subscriptions'
                    ? `${money(subscriptionSummary.monthly)} / month`
                    : `${money(bnplSummary.outstanding)} outstanding`}
            count={feature.name === 'Goals'
              ? goals.length
              : feature.name === 'Bills'
                ? bills.length
                : feature.name === 'Debts'
                  ? debts.length
                  : feature.name === 'Subscriptions'
                    ? subscriptionSummary.activeCount
                    : (data.bnplPlans || []).length}
            c={c}
            accent={accent}
            onPress={() => router.push(`/goals/${feature.name.toLowerCase()}`)}
          />
        ))}
        <PlanFeatureCard feature={{name:'Allowance',description:'Expected and received funds',icon:'◷'}} count={data.allowances?.length||0} c={c} accent={accent} onPress={()=>router.push('/goals/allowance')}/>
        <PlanFeatureCard feature={{name:'Money owed',description:'Loans, shared bills and repayments',icon:'⇄'}} count={data.loans?.length||0} c={c} accent={accent} onPress={()=>router.push('/goals/lending')}/>
        <PlanFeatureCard feature={{name:'Recurring',description:'Confirm repeating income and expenses',icon:'↺'}} count={data.templates?.length||0} c={c} accent={accent} onPress={()=>router.push('/goals/recurring')}/>
        {goals.length > 0 && (
          <View style={card}>
            {row('Goal progress', `${money(saved)} / ${money(target)}`)}
            {visible && bar(target > 0 ? saved / target : 0, green)}
          </View>
        )}
        <View style={styles.quickAction}>
          {chip('+ New goal', true, () => open('goal'))}
        </View>
      </>
    );
  }

  return (
    <>
      <View style={styles.subpageHeader}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={10}>
          <Text style={{ color: accent, fontSize: 16, fontWeight: '600' }}>‹  Plan</Text>
        </Pressable>
        <Text style={[text, { fontSize: 19, fontWeight: '700' }]}>{view}</Text>
        <View style={{ width: 48 }} />
      </View>
      {view === 'Allowance' && <AllowanceManager {...{data,c,money}}/>}
      {view === 'Money owed' && <LoanManager {...{data,c,money}}/>}
      {view === 'Recurring' && <RecurringManager {...{data,c,money}}/>}
      {view === 'Goals' && (
        <>
          {chip('+ New goal', true, () => open('goal'))}
          {goals.length === 0 && <EmptyState text={text} c={c} message="Create a goal to start setting money aside." />}
          {goals.map(goal => (
            <Tap
              key={goal.id}
              style={card}
              onPress={() => open('deposit', goal.id)}
              onLongPress={() => confirmDelete(() => save({ goals: goals.filter(item => item.id !== goal.id) }))}>
              {row(goal.name, `${money(goal.saved)} / ${money(goal.target)}`)}
              {visible && bar(goal.target > 0 ? goal.saved / goal.target : 0, green)}
            </Tap>
          ))}
          {goals.length > 0 && <Text style={[text, styles.hint]}>Tap a goal to add money. Press and hold to delete.</Text>}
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
          {bills.length === 0 && <EmptyState text={text} c={c} message="Add a recurring payment to keep your monthly plan complete." />}
          {bills.map(bill => (
            <Tap key={bill.id} style={card} onLongPress={() => removeBill(bill)}>
              {row(bill.name, money(bill.amount))}
              <Text style={text}>
                {when(bill)}
                {bill.notice ? '  🔔' : ''}
              </Text>
            </Tap>
          ))}
        </>
      )}
      {view === 'Debts' && (
        <>
          {chip('+ New debt', true, () => open('debt'))}
          {debts.length === 0 && <EmptyState text={text} c={c} message="Add a debt to track your payoff progress." />}
          {debts.map(debt => (
            <Tap
              key={debt.id}
              style={card}
              onPress={() => open('pay', debt.id)}
              onLongPress={() => confirmDelete(() => save({ debts: debts.filter(item => item.id !== debt.id) }))}>
              {row(debt.name, `${money(debt.total - debt.paid)} left`)}
              {visible && bar(debt.total > 0 ? debt.paid / debt.total : 0, green)}
            </Tap>
          ))}
          {debts.length > 0 && <Text style={[text, styles.hint]}>Tap a debt to record a payment.</Text>}
        </>
      )}
      {(view === 'Subscriptions' || view === 'BNPL') && (
        <CommitmentManager
          kind={view === 'BNPL' ? 'bnpl' : 'subscriptions'}
          data={data}
          c={c}
          preferences={preferences}
          money={money}
          save={save}
          confirmDelete={confirmDelete}
          logSubscriptionPayment={logSubscriptionPayment}
          logBnplPayment={logBnplPayment}
        />
      )}
    </>
  );
}

function PlanFeatureCard({ feature, metric, count, c, accent, onPress }) {
  return (
    <Tap onPress={onPress} style={[styles.featureCard, { backgroundColor: c.card }]}>
      <View style={[styles.featureIcon, { backgroundColor: c.soft }]}>
        <Text style={{ color: accent, fontSize: 22, fontWeight: '700' }}>{feature.icon}</Text>
      </View>
      <View style={styles.featureCopy}>
        <View style={styles.featureTitleRow}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{feature.name}</Text>
          <Text style={{ color: c.text, opacity: 0.6, fontSize: 12 }}>{count}</Text>
        </View>
        <Text style={{ color: c.text, opacity: 0.68, fontSize: 13 }}>{feature.description}</Text>
        <Text style={{ color: accent, fontWeight: '600', marginTop: 4 }}>{metric}</Text>
      </View>
      <Text style={{ color: c.text, opacity: 0.45, fontSize: 22 }}>›</Text>
    </Tap>
  );
}

function EmptyState({ text, c, message }) {
  return (
    <View style={[styles.empty, { backgroundColor: c.card }]}>
      <Text style={[text, { opacity: 0.68, lineHeight: 20 }]}>{message}</Text>
    </View>
  );
}

const styles = {
  intro: { gap: 5, marginBottom: 4 },
  overviewTitle: { fontSize: 20, fontWeight: '700' },
  description: { fontSize: 14, lineHeight: 20, opacity: 0.68 },
  featureCard: { minHeight: 102, borderRadius: 19, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 13 },
  featureIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  featureCopy: { flex: 1, gap: 4 },
  featureTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quickAction: { alignItems: 'flex-start' },
  subpageHeader: { minHeight: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  hint: { fontSize: 13, opacity: 0.68 },
  empty: { minHeight: 70, justifyContent: 'center', padding: 16, borderRadius: 16 },
};
