import { Pressable, ScrollView, Text, View } from 'react-native';
import { Grow, Tap } from '../components/AnimatedUI';
import { budgetStyles as s } from '../styles/budgetStyles';
import { getBnplSummary } from '../utils/bnpl';
import { getSubscriptionProjections } from '../utils/subscriptions';

export function DashboardTab({
  data,
  c,
  text,
  card,
  greeting,
  spent,
  income,
  wait,
  remaining,
  days,
  top,
  icons,
  money,
  green,
  red,
  open,
  bar,
  row,
  chip,
  entry,
  logFavorite,
  confirmDelete,
  save,
  onViewHistory,
}) {
  return (
    <>
      <View style={styles.welcome}>
        <Text style={[text, { fontSize: 21, fontWeight: '700' }]}>{greeting}</Text>
        <Text style={[text, styles.secondary]}>A clear view of your money this month.</Text>
      </View>
      <Tap style={[card, styles.hero]} onPress={() => open('budget')}>
        <View style={s.between}>
          <Text style={[text, styles.label]}>MONTHLY BUDGET</Text>
          <Text style={[text, { color: data.budget && spent > data.budget ? red : green, fontWeight: '600' }]}>
            {data.budget ? `${Math.round((spent / data.budget) * 100)}% used` : 'Set up'}
          </Text>
        </View>
        <Text style={[s.title, { color: spent > data.budget && data.budget ? red : green }]}>
          {data.budget ? money(data.budget - spent) : 'Set a budget'}
        </Text>
        <Text style={[text, styles.secondary]}>{data.budget ? 'remaining in your monthly plan' : 'Tap to add a monthly limit'}</Text>
        {bar(data.budget ? Math.min(spent / data.budget, 1) : 0, spent > data.budget ? red : green)}
        <View style={styles.metricRow}>
          <Metric label="Income" value={money(income)} color={green} text={text} />
          <View style={[styles.divider, { backgroundColor: c.soft }]} />
          <Metric label="Spent" value={money(spent)} color={red} text={text} />
        </View>
      </Tap>
      <Tap style={[card, styles.payday]} onPress={() => open('payday')}>
        {data.payday ? (
          <>
            <View style={s.between}>
              <Text style={[text, { fontWeight: '700' }]}>Until payday</Text>
              <Text style={{ color: green, fontWeight: '700' }}>In {wait} day{wait === 1 ? '' : 's'}</Text>
            </View>
            <Text style={[text, styles.secondary]}>Tap to update your payday</Text>
            {row('Available until then', money(remaining), remaining < 0 ? red : green)}
            {row('Daily guide', money(Math.max(0, remaining) / (wait || 1)))}
          </>
        ) : (
          <>
            <Text style={[text, { fontWeight: '700' }]}>Plan around payday</Text>
            <Text style={[text, styles.secondary]}>Add a payday to see your daily spending guide.</Text>
          </>
        )}
      </Tap>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickActions}>
        {chip('+ Expense', true, () => open('expense'))}
        {chip('+ Income', false, () => open('income'))}
      </ScrollView>
      {(data.favorites || []).length > 0 && (
        <>
          <SectionHeading title="Quick entries" subtitle="Tap to add · hold to remove" text={text} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.favorites}>
            {data.favorites.map(f => (
              <Tap
                key={f.id}
                style={[s.chip, { backgroundColor: c.card }]}
                onPress={() => logFavorite(f)}
                onLongPress={() =>
                  confirmDelete(() => save({ favorites: data.favorites.filter(x => x.id !== f.id) }))
                }>
                <Text style={text}>
                  {icons[f.category]} {f.note || f.category} {money(f.amount)}
                </Text>
              </Tap>
            ))}
          </ScrollView>
        </>
      )}
      <SectionHeading title="Recent activity" action="See all" onPress={onViewHistory} text={text} accent={c.accent} />
      {data.items.length === 0 ? (
        <View style={card}>
          <Text style={[text, styles.secondary]}>No transactions yet. Add your first expense or income above.</Text>
        </View>
      ) : (
        data.items.slice(0, 3).map(entry)
      )}
      {(() => {
        const bnpl = getBnplSummary(data.bnplPlans);
        const subs = getSubscriptionProjections(data.subscriptions, data.preferences?.exchangeRates);
        if (bnpl.outstanding === 0 && subs.activeCount === 0) return null;
        return (
          <View style={card}>
            <Text style={[text, { fontWeight: '700' }]}>Upcoming commitments</Text>
            {bnpl.outstanding > 0 && row('BNPL outstanding', money(bnpl.outstanding), red)}
            {bnpl.monthlyObligation > 0 && row('BNPL due this month', money(bnpl.monthlyObligation))}
            {subs.activeCount > 0 && row(`Subscriptions (${subs.activeCount})`, `${money(subs.monthly)}/mo`)}
            {subs.unpricedCount > 0 && row('Subscriptions need a currency rate', String(subs.unpricedCount), red)}
          </View>
        );
      })()}
      <View style={card}>
        <Text style={[text, { fontWeight: '700' }]}>Last 7 days</Text>
        <View style={s.chart}>
          {days.map(d => (
            <View key={d.label} style={s.day}>
              <View style={s.pair}>
                <Grow side="height" to={(d.in / top) * 100} style={[s.column, { backgroundColor: green }]} />
                <Grow side="height" to={(d.out / top) * 100} style={[s.column, { backgroundColor: red }]} />
              </View>
              <Text style={{ color: c.text }}>{d.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}

function Metric({ label, value, color, text }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={[text, styles.secondary]}>{label}</Text>
      <Text style={{ color, fontWeight: '700', fontSize: 16 }}>{value}</Text>
    </View>
  );
}

function SectionHeading({ title, subtitle, action, onPress, text, accent }) {
  return (
    <View style={s.between}>
      <View style={styles.sectionCopy}>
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
  payday: { gap: 8 },
  metricRow: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 4 },
  divider: { width: 1, height: 34 },
  quickActions: { flexDirection: 'row', gap: 8 },
  favorites: { flexDirection: 'row', gap: 8 },
  sectionCopy: { gap: 2 },
};
