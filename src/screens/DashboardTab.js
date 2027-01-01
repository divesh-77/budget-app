import { Text, View } from 'react-native';
import { Grow, Tap } from '../components/AnimatedUI';
import { budgetStyles as s } from '../styles/budgetStyles';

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
}) {
  return (
    <>
      <Text style={[text, { fontSize: 19, fontWeight: '700', marginBottom: 4 }]}>{greeting}</Text>
      <Tap style={card} onPress={() => open('budget')}>
        <Text style={text}>{data.budget ? 'Left this month' : 'Tap to set a monthly budget'}</Text>
        <Text style={[s.title, { color: spent > data.budget && data.budget ? red : green }]}>
          {money(data.budget ? data.budget - spent : 0)}
        </Text>
        {bar(data.budget ? spent / data.budget : 0, spent > data.budget ? red : green)}
        {row('Income', money(income), green)}
        {row('Spent', money(spent), red)}
      </Tap>
      <Tap style={card} onPress={() => open('payday')}>
        {data.payday ? (
          <>
            {row('Next payday', `${wait} day${wait === 1 ? '' : 's'}`)}
            {row('Left until then', money(remaining), remaining < 0 ? red : green)}
            {row('Per day', money(Math.max(0, remaining) / (wait || 1)))}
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
