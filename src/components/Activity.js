import { useState } from 'react';
import { Text, View } from 'react-native';
import { activity, periods } from '../utils/activity';
import { Grow, Tap } from './AnimatedUI';
export function Activity({ items, c, money, hidden, period, setPeriod }) {
  const [selection, select] = useState(null);
  const [focus, emphasize] = useState(null);
  const [width, measure] = useState(1);
  const points = activity(items, period);
  const index = Math.min(selection ?? points.length - 1, points.length - 1);
  const point = points[index];
  const maximum = Math.max(1, ...points.flatMap((p) => [p.income, p.expense]));
  const scrub = (e) =>
    select(
      Math.max(
        0,
        Math.min(
          points.length - 1,
          Math.floor((e.nativeEvent.locationX / width) * points.length),
        ),
      ),
    );
  const series = ['income', 'expense'];
  const color = (k) => (k === 'income' ? c.positive : c.negative);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {periods.map((p) => (
          <Tap
            key={p}
            onPress={() => {
              select(null);
              setPeriod(p);
            }}
            style={{
              padding: 10,
              borderRadius: 12,
              backgroundColor: p === period ? c.accent : c.soft,
            }}
          >
            <Text
              style={{
                color: p === period ? c.accentText : c.text,
                fontWeight: '600',
              }}
            >
              {p}
            </Text>
          </Tap>
        ))}
      </View>
      <Text style={{ color: c.muted }}>{point.label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {series.map((k) => (
          <Tap key={k} onPress={() => emphasize(focus === k ? null : k)}>
            <Text
              style={{
                color: color(k),
                fontWeight: '600',
                textTransform: 'capitalize',
              }}
            >
              ● {k}
            </Text>
            <Text style={{ color: c.text, maxWidth: 140 }}>
              {money(point[k])}
            </Text>
          </Tap>
        ))}
      </View>
      <View
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={scrub}
        onResponderMove={scrub}
        style={{ height: 132, flexDirection: 'row' }}
      >
        {points.map((p, i) => (
          <View
            pointerEvents="none"
            key={i}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-end',
              backgroundColor: i === index ? c.soft : 'transparent',
              borderRadius: 6,
            }}
          >
            {i === index && (
              <View
                style={{
                  position: 'absolute',
                  width: 1,
                  height: '100%',
                  backgroundColor: c.muted,
                }}
              />
            )}
            <View
              style={{
                width: '85%',
                maxWidth: 34,
                flexDirection: 'row',
                alignItems: 'flex-end',
                gap: 1,
              }}
            >
              {series.map((k) => (
                <Grow
                  key={k}
                  side="height"
                  to={hidden ? 2 : Math.max(2, (120 * p[k]) / maximum)}
                  style={{
                    flex: 1,
                    backgroundColor: color(k),
                    borderRadius: 4,
                    opacity: focus && focus !== k ? 0.22 : 1,
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: c.muted }}>{points[0].label}</Text>
        <Text style={{ color: c.muted }}>{points.at(-1).label}</Text>
      </View>
    </View>
  );
}
