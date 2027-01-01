import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { activity, periods, pointIndex, linePath, resizeActivityFrame } from '../utils/activity';
import { MotionPressable } from './AnimatedUI';
import { useHapticsEnabled, useReduceMotion } from './MotionPreferences';

const names = ['7 days', '30 days', '3 months', '6 months', 'This year'];
// Interpolate the previous curve at the new dates when the number of buckets changes.
function useCurve(values, reduced) {
  const key = values.join(',');
  const [frame, draw] = useState(values);
  const previous = useRef(values);
  useEffect(() => {
    const target = key.split(',').map(Number);
    const source = previous.current;
    if (reduced || source.join(',') === key) {
      previous.current = target;
      draw(target);
      return;
    }
    const start = resizeActivityFrame(source, target.length - 1);
    let id, origin;
    const tick = (time) => {
      origin ??= time;
      const t = Math.min(1, (time - origin) / 240);
      previous.current = target.map(
        (v, i) => v + (start[i] - v) * (1 - t) ** 3,
      );
      draw(previous.current);
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [key, reduced]);
  if (reduced) return values;
  return frame.length === values.length ? frame : resizeActivityFrame(frame, values.length - 1);
}

export function Activity({
  items,
  c,
  money,
  hidden,
  period,
  setPeriod,
  children,
}) {
  const [series, change] = useState('income');
  const [width, measure] = useState(300);
  const [selection, select] = useState(null);
  const gradient = 'fill' + useId().replace(/[^a-z0-9]/gi, '');
  const haptics = useHapticsEnabled();
  const reduced = useReduceMotion();
  const points = useMemo(() => activity(items, period), [items, period]);
  const amounts = points.map((p) => (hidden ? 0 : p[series]));
  const peak = Math.max(0.01, ...amounts);
  const total = amounts.reduce((sum, n) => sum + Math.round(n * 100), 0) / 100;
  const frame = useCurve(
    [...amounts.map((n) => n / peak), total],
    reduced || hidden,
  );
  const line = frame.slice(0, -1);
  const path = linePath(line, width);
  const color = series === 'income' ? c.positive : c.negative;
  const index = Math.min(selection ?? points.length - 1, points.length - 1);
  const x =
    points.length === 1
      ? width / 2
      : 6 + ((width - 12) * index) / (points.length - 1);
  const y = 126 - line[index] * 114;
  function scrub(e) {
    const i = pointIndex(e.nativeEvent.locationX, width, points.length);
    if (i !== selection && haptics)
      Haptics.selectionAsync().catch((error) =>
        console.warn('Haptics unavailable', error),
      );
    select(i);
  }
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          backgroundColor: c.soft,
          borderRadius: 15,
          padding: 4,
          flexDirection: 'row',
        }}
      >
        {['income', 'expense'].map((k) => (
          <MotionPressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: k === series }}
            outerStyle={{ flex: 1 }}
            onPress={() => change(k)}
            style={{
              paddingVertical: 10,
              borderRadius: 12,
              alignItems: 'center',
              backgroundColor: k === series ? c.card : 'transparent',
            }}
          >
            <Text
              style={{
                color: k === series ? color : c.muted,
                fontWeight: '600',
              }}
            >
              {k === 'income' ? 'Income' : 'Expenses'}
            </Text>
          </MotionPressable>
        ))}
      </View>
      {children}
      <Text
        style={{
          fontSize: 26,
          fontWeight: '700',
          color: c.text,
          fontVariant: ['tabular-nums'],
        }}
      >
        {money(frame.at(-1))}
      </Text>
      <Text style={{ fontSize: 13, color: c.muted }}>
        {points[index].label} ·{' '}
        <Text style={{ color, fontWeight: '600' }}>
          {money(amounts[index])}
        </Text>
      </Text>
      <View
        style={{ height: 132 }}
        onLayout={(e) => measure(Math.max(20, e.nativeEvent.layout.width))}
        onStartShouldSetResponder={() => true}
        onResponderGrant={scrub}
        onResponderMove={scrub}
        accessibilityRole="adjustable"
        accessible
        accessibilityLabel={points[index].label + ' ' + money(amounts[index])}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          select(
            Math.min(
              points.length - 1,
              Math.max(
                0,
                index + (e.nativeEvent.actionName === 'increment' ? 1 : -1),
              ),
            ),
          )
        }
      >
        <View pointerEvents="none">
          <Svg height={132} width={width}>
            <Defs>
              <LinearGradient id={gradient} x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={color} stopOpacity={0.19} />
                <Stop offset="100%" stopColor={color} stopOpacity={0.01} />
              </LinearGradient>
            </Defs>
            <Path
              d={path + ' L' + (width - 6) + ' 132 L6 132 Z'}
              fill={'url(#' + gradient + ')'}
            />
            <Path
              d={path}
              stroke={color}
              strokeWidth={2.6}
              fill="none"
              strokeLinecap="round"
            />
            <Line
              x1={x}
              x2={x}
              y1={0}
              y2={132}
              stroke={color}
              strokeOpacity={0.5}
              strokeDasharray="3 4"
            />
            <Circle
              cx={x}
              cy={y}
              r={5}
              fill={c.card}
              stroke={color}
              strokeWidth={2.5}
            />
          </Svg>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: c.muted, fontSize: 12 }}>{points[0].label}</Text>
        {points.length > 1 && (
          <Text style={{ color: c.muted, fontSize: 12 }}>
            {points.at(-1).label}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {periods.map((p, i) => (
          <MotionPressable
            key={p}
            accessibilityRole="button"
            accessibilityLabel={names[i]}
            accessibilityState={{ selected: p === period }}
            onPress={() => {
              select(null);
              setPeriod(p);
            }}
            style={{
              borderRadius: 12,
              paddingHorizontal: 9,
              paddingVertical: 11,
              backgroundColor: p === period ? c.soft : 'transparent',
            }}
          >
            <Text
              style={{
                color: p === period ? c.accent : c.muted,
                fontWeight: '600',
                fontSize: 13,
              }}
            >
              {p}
            </Text>
          </MotionPressable>
        ))}
      </View>
    </View>
  );
}
