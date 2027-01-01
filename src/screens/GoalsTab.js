import { Text, View } from 'react-native';
import { Tap } from '../components/AnimatedUI';
import { budgetStyles as s } from '../styles/budgetStyles';

export function GoalsTab({
  data,
  text,
  card,
  view,
  setView,
  bills,
  monthly,
  yearly,
  when,
  removeBill,
  money,
  green,
  chip,
  row,
  bar,
  open,
  confirmDelete,
  save,
}) {
  return (
    <>
      <View style={s.wrap}>
        {['Goals', 'Bills', 'Debts'].map(v => chip(v, view === v, () => setView(v)))}
      </View>
      {view === 'Goals' && (
        <>
          {chip('+ New goal', true, () => open('goal'))}
          {data.goals.map(g => (
            <Tap
              key={g.id}
              style={card}
              onPress={() => open('deposit', g.id)}
              onLongPress={() => confirmDelete(() => save({ goals: data.goals.filter(x => x.id !== g.id) }))}>
              {row(g.name, `${money(g.saved)} / ${money(g.target)}`)}
              {bar(g.target > 0 ? g.saved / g.target : 0, green)}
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
              <Text style={text}>
                {when(b)}
                {b.notice ? '  🔔' : ''}
              </Text>
            </Tap>
          ))}
        </>
      )}
      {view === 'Debts' && (
        <>
          {chip('+ New debt', true, () => open('debt'))}
          {(data.debts || []).map(d => (
            <Tap
              key={d.id}
              style={card}
              onPress={() => open('pay', d.id)}
              onLongPress={() => confirmDelete(() => save({ debts: data.debts.filter(x => x.id !== d.id) }))}>
              {row(d.name, `${money(d.total - d.paid)} left`)}
              {bar(d.total > 0 ? d.paid / d.total : 0, green)}
            </Tap>
          ))}
          <Text style={text}>Tap a debt to record a payment.</Text>
        </>
      )}
    </>
  );
}
