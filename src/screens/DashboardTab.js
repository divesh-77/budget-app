import {useState} from 'react';
import {Activity} from '../components/Activity';
import {AccountPicker} from '../components/AccountPicker';
import {router} from 'expo-router';
import {balances} from '../utils/accounts';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LedgerMotion, Tap } from '../components/AnimatedUI';
import { budgetStyles as s } from '../styles/budgetStyles';
import { getBnplSummary } from '../utils/bnpl';
import { getSubscriptionProjections } from '../utils/subscriptions';

export function DashboardTab({
  data,
  c,
  text,
  card,
  greeting, quote,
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
  const [period,setPeriod]=useState('7D');
  const [account,select]=useState('all');
  const {combined,byId}=balances(data);
  const active=data.accounts.some(a=>a.id===account&&!a.archived)?account:'all';
  const items=active==='all'?data.items:data.items.filter(i=>i.accountId===active);
  return (
    <>
      <View style={styles.welcome}>
        <Text style={[text,{fontSize:21,fontWeight:'700'}]}>{greeting}</Text>
        <Text style={{color:c.muted,fontSize:14,lineHeight:20}}>{quote}</Text>
      </View>
      <View style={[card,styles.hero]}>
        <Tap onPress={()=>router.push('/accounts')} style={{gap:8}}>
          <Text style={[text,styles.label]}>RECORDED BALANCE  ›</Text>
          <LedgerMotion key={combined}><Text style={[s.title,{color:c.text}]}>{money(combined)}</Text></LedgerMotion>
        </Tap>
        <View style={styles.metricRow}>
          <Metric label="Income this month" value={money(income)} color={green} text={text} />
          <View style={[styles.divider,{backgroundColor:c.soft}]} />
          <Metric label="Spent this month" value={money(spent)} color={red} text={text} />
        </View>
        <Tap onPress={()=>open('budget')}>{row('Monthly budget',data.budget?money(data.budget):'Set limit  ›')}</Tap>
      </View>
      <View style={card}>
        <AccountPicker all accounts={data.accounts} label="Financial activity" c={c} value={active} onChange={select}/>
        <Activity items={items} period={period} setPeriod={setPeriod} c={c} money={money} hidden={data.preferences.amountsVisible===false}/>
      </View>
      <SectionHeading title="Accounts" action="Manage" onPress={()=>router.push('/accounts')} text={text} accent={c.accent}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.favorites}>
        {data.accounts.filter(a=>!a.archived).map(a=><Tap key={a.id} onPress={()=>router.push({pathname:'/accounts',params:{mode:'detail',id:a.id}})}
          style={[card,{paddingVertical:13,maxWidth:210,gap:5}]}>
          <Text style={[text,styles.secondary]} numberOfLines={1}><Text style={{color:a.color}}>●</Text> {a.icon} {a.name}</Text>
          <Text style={[text,{fontWeight:'700'}]}>{money(byId[a.id])}</Text>
        </Tap>)}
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
          <Text style={[text, styles.secondary]}>No transactions yet. Tap + to record one.</Text>
        </View>
      ) : (
        [...data.items].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0, 3).map(entry)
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
      <Tap style={card} onPress={()=>open('payday')}>
        {row('Payday',data.payday?'In '+wait+' days':'Set payday  ›')}
        {!!data.payday&&row('Available this cycle',money(remaining))}
      </Tap>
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
  favorites: { flexDirection: 'row', gap: 8 },
  sectionCopy: { gap: 2 },
};
