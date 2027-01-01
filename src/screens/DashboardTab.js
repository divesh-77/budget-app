import { AllowanceOverview } from '../components/AllowanceOverview';
import { AccountCard } from '../components/AccountCard';
import { groups, upcoming } from '../utils/home';
import { ProgressBar } from '../components/FinancialCards';
import { Fragment, useState } from 'react';
import { Activity } from '../components/Activity';
import { AccountPicker } from '../components/AccountPicker';
import { router } from 'expo-router';
import { balances } from '../utils/accounts';
import { ScrollView, Text, View } from 'react-native';
import {
  PressButton as Pressable,
  ValueText,
  LedgerMotion,
  Tap,
} from '../components/AnimatedUI';
import { budgetStyles as s } from '../styles/budgetStyles';
import { getBnplSummary } from '../utils/bnpl';
import { getSubscriptionProjections } from '../utils/subscriptions';

export function DashboardTab({
  data,
  layout,
  c,
  text,
  card,
  greeting,
  quote,
  spent,
  income,
  wait,
  remaining,

  icons,
  money,
  green,
  red,
  open,

  row,
  entry,
  logFavorite,
  confirmDelete,
  save,
  onViewHistory,
}) {
  const [period, setPeriod] = useState('7D');
  const [account, select] = useState('all');
  const { combined, byId } = balances(data);
  const active = data.accounts.some((a) => a.id === account && !a.archived)
    ? account
    : 'all';
  const items =
    active === 'all'
      ? data.items
      : data.items.filter((i) => i.accountId === active);

  const bnpl = getBnplSummary(data.bnplPlans);
  const subs = getSubscriptionProjections(
    data.subscriptions,
    data.preferences.exchangeRates,
  );
  const bills = upcoming(data.bills || []).slice(0, 3);
  const sections = {
    allowance: <AllowanceOverview data={data} c={c} money={money} />,
    quote: (
      <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>
        {quote}
      </Text>
    ),
    balance: (
      <Tap onPress={() => router.push('/accounts')} style={{ gap: 8 }}>
        <Text style={[text, styles.label]}>RECORDED BALANCE ›</Text>
        <LedgerMotion key={combined}>
          <ValueText style={[s.title, { color: c.text }]}>
            {money(combined)}
          </ValueText>
        </LedgerMotion>
      </Tap>
    ),
    monthly: (
      <View style={styles.metricRow}>
        <Metric
          label="Income this month"
          value={money(income)}
          color={green}
          text={text}
        />
        <View style={[styles.divider, { backgroundColor: c.soft }]} />
        <Metric
          label="Spent this month"
          value={money(spent)}
          color={red}
          text={text}
        />
      </View>
    ),
    budget: (
      <>
        <Tap onPress={() => open('budget')}>
          {row(
            'Monthly budget',
            data.budget ? money(data.budget) : 'Set limit  ›',
          )}
        </Tap>
        {!!data.budget && data.preferences.amountsVisible !== false && (
          <ProgressBar
            progress={spent / data.budget}
            color={spent > data.budget ? red : green}
            backgroundColor={c.soft}
            height={6}
          />
        )}
      </>
    ),
    activity: (
      <View style={card}>
        <Activity
          items={items}
          period={period}
          setPeriod={setPeriod}
          c={c}
          money={money}
          hidden={data.preferences.amountsVisible === false}
        >
          <AccountPicker
            all
            accounts={data.accounts}
            c={c}
            value={active}
            onChange={select}
          />
        </Activity>
      </View>
    ),
    accounts: (
      <>
        <SectionHeading
          title="Accounts"
          subtitle="Recorded balances"
          action="Manage"
          onPress={() => router.push('/accounts')}
          text={text}
          accent={c.accent}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.favorites}
        >
          {data.accounts
            .filter((a) => !a.archived)
            .map((a) => (
              <AccountCard
                key={a.id}
                compact
                account={a}
                c={c}
                balance={money(byId[a.id])}
                primary={a.id === data.defaultAccount}
                onPress={() =>
                  router.push({
                    pathname: '/accounts',
                    params: { mode: 'detail', id: a.id },
                  })
                }
              />
            ))}
        </ScrollView>
      </>
    ),
    favorites: (data.favorites || []).length > 0 && (
      <>
        <SectionHeading
          title="Quick entries"
          subtitle="Tap to add · hold to remove"
          text={text}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.favorites}
        >
          {data.favorites.map((f) => (
            <Tap
              key={f.id}
              style={[s.chip, { backgroundColor: c.card }]}
              onPress={() => logFavorite(f)}
              onLongPress={() =>
                confirmDelete(() =>
                  save((d) => ({
                    ...d,
                    favorites: d.favorites.filter((x) => x.id !== f.id),
                  })),
                )
              }
            >
              <Text style={text}>
                {icons[f.category]} {f.note || f.category} {money(f.amount)}
              </Text>
            </Tap>
          ))}
        </ScrollView>
      </>
    ),
    recent: (
      <>
        <SectionHeading
          title="Recent activity"
          action="See all"
          onPress={onViewHistory}
          text={text}
          accent={c.accent}
        />
        {data.items.length === 0 ? (
          <View style={card}>
            <Text style={[text, styles.secondary]}>
              No transactions yet. Tap + to record one.
            </Text>
          </View>
        ) : (
          [...data.items]
            .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
            .slice(0, 3)
            .map(entry)
        )}
      </>
    ),
    payday: (
      <Tap style={card} onPress={() => open('payday')}>
        {row('Payday', data.payday ? 'In ' + wait + ' days' : 'Set payday  ›')}
        {!!data.payday && row('Available this cycle', money(remaining))}
      </Tap>
    ),
    bills: bills.length > 0 && (
      <View style={card}>
        <SectionHeading title="Upcoming bills" text={text} />
        {bills.map((b) => (
          <View key={b.id}>
            {row(b.name + ' · ' + b.due.toLocaleDateString(), money(b.amount))}
          </View>
        ))}
      </View>
    ),
    subscriptions: subs.activeCount > 0 && (
      <View style={card}>
        {row(
          'Subscriptions (' + subs.activeCount + ')',
          money(subs.monthly) + '/mo',
        )}
        {subs.unpricedCount > 0 &&
          row('Need a rate', String(subs.unpricedCount), red)}
      </View>
    ),
    bnpl: bnpl.outstanding > 0 && (
      <View style={card}>
        {row('BNPL outstanding', money(bnpl.outstanding), red)}
        {row('Due this month', money(bnpl.monthlyObligation))}
      </View>
    ),
    goals: data.goals.length > 0 && (
      <View style={card}>
        <SectionHeading title="Savings goals" text={text} />
        {data.goals.map((g) => (
          <View key={g.id} style={{ gap: 6 }}>
            {row(g.name, money(g.saved) + ' / ' + money(g.target))}
            {data.preferences.amountsVisible !== false && (
              <ProgressBar
                progress={g.target ? g.saved / g.target : 0}
                color={green}
                backgroundColor={c.soft}
              />
            )}
          </View>
        ))}
      </View>
    ),
  };
  const blocks = groups(layout);
  return (
    <>
      <View style={styles.welcome}>
        <Text style={[text, { fontSize: 21, fontWeight: '700' }]}>
          {greeting}
        </Text>
        {blocks[0]?.[0] === 'quote' && sections.quote}
      </View>
      {blocks.map((block, i) => {
        const key = block[0];
        if ((!i && key === 'quote') || !sections[key]) return null;
        const hero = ['balance', 'monthly', 'budget'].includes(key);
        return (
          <View key={key} style={hero ? [card, styles.hero] : { gap: 10 }}>
            {block.map((k) => (
              <Fragment key={k}>{sections[k]}</Fragment>
            ))}
          </View>
        );
      })}
    </>
  );
}
function Metric({ label, value, color, text }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={[text, styles.secondary]}>{label}</Text>
      <ValueText style={{ color, fontWeight: '700', fontSize: 16 }}>
        {value}
      </ValueText>
    </View>
  );
}

function SectionHeading({ title, subtitle, action, onPress, text, accent }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap',
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <Text style={[text, { fontSize: 16, fontWeight: '700' }]}>{title}</Text>
        {subtitle && <Text style={[text, styles.secondary]}>{subtitle}</Text>}
      </View>
      {action && (
        <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>
          <Text style={{ color: accent, fontWeight: '600' }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = {
  welcome: { gap: 3, marginBottom: 2 },
  secondary: { fontSize: 13, opacity: 0.68 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, opacity: 0.65 },
  hero: { gap: 7 },

  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 4,
  },
  divider: { width: 1, height: 34 },
  favorites: { flexDirection: 'row', gap: 8 },
};
