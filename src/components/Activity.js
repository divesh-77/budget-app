import {useColomboClock} from '../hooks/useColomboClock';
import { useEffect, useId, useMemo, useState } from 'react';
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
import {
  precedingTotal,
  activity,
  periods,
  pointIndex,
  linePath,
  resizeActivityFrame,
} from '../utils/activity';
import { ValueText, MotionPressable } from './AnimatedUI';
import { useHapticsEnabled, useReduceMotion } from './MotionPreferences';

import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  useDerivedValue,
} from 'react-native-reanimated';
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedDot = Animated.createAnimatedComponent(Circle);

const names = ['7 days', '30 days', '3 months', '6 months', 'This year'];
// Only geometry interpolates. Labels, totals and the selected point always
// report recorded amounts, including during a change of period or series.
function Curve({ heights, width, x, index, color, c, gradient, reduced }) {
  const values = useSharedValue(heights);
  useEffect(() => {
    if (reduced) {
      values.set(heights);
      return;
    }
    if (values.get().length !== heights.length) {
      values.set(
        resizeActivityFrame([...values.get(), 0], heights.length).slice(0, -1),
      );
    }
    values.set(withTiming(heights, { duration: 215 }));
  }, [heights, reduced, values]);
  const path = useDerivedValue(() => linePath(values.get(), width));
  const stroke = useAnimatedProps(() => ({ d: path.get() }));
  const area = useAnimatedProps(() => ({
    d: path.get() + ' L' + (width - 6) + ' 132 L6 132 Z',
  }));
  const dot = useAnimatedProps(() => ({
    cy: 126 - (values.get()[index] ?? 0) * 114,
  }));
  return (
    <>
      <AnimatedPath animatedProps={area} fill={'url(#' + gradient + ')'} />
      <AnimatedPath
        animatedProps={stroke}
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
      <AnimatedDot
        cx={x}
        animatedProps={dot}
        r={5}
        fill={c.card}
        stroke={color}
        strokeWidth={2.5}
      />
    </>
  );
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
  const [compare, toggleCompare] = useState(false);
  const clock = useColomboClock(true);
  const today = useMemo(() => new Date(clock.dayIndex * 86400000), [clock.dayIndex]);
  const points = useMemo(
    () => activity(items, period, today),
    [items, period, today],
  );
  const amounts = useMemo(
    () => points.map((p) => (hidden ? 0 : p[series])),
    [points, hidden, series],
  );
  const heights = useMemo(() => {
    const peak = Math.max(0.01, ...amounts);
    return amounts.map((n) => n / peak);
  }, [amounts]);
  const total = amounts.reduce((sum, n) => sum + Math.round(n * 100), 0) / 100;
  const previous = useMemo(
    () =>
      compare && !hidden
        ? precedingTotal(
            items,
            series,
            points[0].date,
            today,
          )
        : null,
    [compare, hidden, items, series, points, today],
  );
  const color = series === 'income' ? c.positive : c.negative;
  const index = Math.min(selection ?? points.length - 1, points.length - 1);
  const x =
    points.length === 1
      ? width / 2
      : 6 + ((width - 12) * index) / (points.length - 1);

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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <Text style={{ color: c.muted, fontSize: 13 }}>
          {series === 'income' ? 'Income' : 'Expenses'} ·{' '}
          {names[periods.indexOf(period)]}
        </Text>
        {!hidden && (
          <MotionPressable
            accessibilityRole="button"
            accessibilityState={{ selected: compare }}
            onPress={() => toggleCompare((v) => !v)}
            hitSlop={8}
          >
            <Text style={{ color: c.accent, fontSize: 13, fontWeight: '600' }}>
              {compare ? 'Hide comparison' : 'Compare'}
            </Text>
          </MotionPressable>
        )}
      </View>
      <ValueText
        style={{
          fontSize: 26,
          fontWeight: '700',
          color: c.text,
          fontVariant: ['tabular-nums'],
        }}
      >
        {hidden ? '••••' : money(total)}
      </ValueText>
      {previous !== null && (
        <Text style={{ color: c.muted, fontSize: 13 }}>
          Previous equal period · {money(previous)}
        </Text>
      )}
      <View
        style={{ height: 132 }}
        onLayout={(e) => measure(Math.max(20, e.nativeEvent.layout.width))}
        onStartShouldSetResponder={() => true}
        onResponderGrant={scrub}
        onResponderMove={scrub}
        accessibilityRole="adjustable"
        accessible
        accessibilityLabel={
          points[index].label +
          ' ' +
          (hidden ? 'Hidden' : money(amounts[index]))
        }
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
            {[12, 50, 88, 126].map((y) => (
              <Line
                key={y}
                x1={6}
                x2={width - 6}
                y1={y}
                y2={y}
                stroke={c.border}
                strokeWidth={0.7}
              />
            ))}
            {!hidden && (
              <Curve
                {...{ heights, width, x, index, color, c, gradient, reduced }}
              />
            )}
          </Svg>
          {hidden ? (
            <Text
              style={{
                position: 'absolute',
                alignSelf: 'center',
                top: 54,
                color: c.muted,
              }}
            >
              Amounts hidden
            </Text>
          ) : (
            <View
              style={{
                position: 'absolute',
                left: Math.max(0, Math.min(width - 140, x - 70)),
                width: Math.min(width, 140),
                top: heights[index] > 0.5 ? 72 : 1,
                borderRadius: 12,
                paddingHorizontal: 8,
                paddingVertical: 6,
                backgroundColor: c.soft,
              }}
            >
              <Text style={{ fontSize: 11, color: c.muted }}>
                {points[index].label}
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontSize: 13, color, fontWeight: '700' }}
              >
                {money(amounts[index])}
              </Text>
            </View>
          )}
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
