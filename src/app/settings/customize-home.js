import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  Switch,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useBudgetData } from '../../hooks/useBudgetData';
import { resolveTheme } from '../../utils/theme';
import { homeLayout, titles, moveModule, toggleModule } from '../../utils/home';
import { MotionPressable } from '../../components/AnimatedUI';
import { useReduceMotion } from '../../components/MotionPreferences';

export default function Customize() {
  const { data } = useBudgetData();
  return data ? <Editor initial={data.preferences.homeLayout} /> : null;
}
function Editor({ initial }) {
  const { data, persist } = useBudgetData();
  const c = resolveTheme(data.preferences, useColorScheme());
  const [layout, set] = useState(() => homeLayout(initial));
  const [dragging, drag] = useState(null);
  const [busy, saving] = useState(false);
  const start = useRef(null);
  const hold = useRef(null);
  useEffect(() => () => clearTimeout(hold.current), []);
  const reduced = useReduceMotion();
  const action = (title, fn, accessibilityLabel = title, disabled = false) => (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled || busy}
      onPress={fn}
      style={{
        minHeight: 44,
        minWidth: 38,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text
        style={{
          color: c.accent,
          fontSize: 16,
          fontWeight: '600',
          opacity: disabled ? 0.3 : 1,
        }}
      >
        {title}
      </Text>
    </MotionPressable>
  );
  async function save() {
    saving(true);
    try {
      await persist((d) => ({
        ...d,
        preferences: { ...d.preferences, homeLayout: layout },
      }));
      router.back();
    } catch (error) {
      Alert.alert('Could not save layout', error.message);
    } finally {
      saving(false);
    }
  }
  function finish() {
    clearTimeout(hold.current);
    start.current = null;
    drag(null);
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
        }}
      >
        {action('‹ Settings', () => router.back())}
        {action(busy ? 'Saving…' : 'Save Layout', save)}
      </View>
      <ScrollView
        scrollEnabled={!dragging}
        contentContainerStyle={{ padding: 18, gap: 8, paddingBottom: 120 }}
      >
        <Text style={{ fontSize: 25, fontWeight: '700', color: c.text }}>
          Customize Home Screen
        </Text>
        <Text style={{ color: c.muted, lineHeight: 20 }}>
          Hold the handle to move a section, or use the arrows. Empty sections
          appear when they have data.
        </Text>
        {action('Preview Home Layout', () =>
          router.push({
            pathname: '/settings/home-preview',
            params: {
              order: layout.order.join(','),
              hidden: layout.hidden.join(','),
            },
          }),
        )}
        {layout.order.map((id, i) => (
          <Animated.View
            key={id}
            layout={reduced ? undefined : LinearTransition.duration(175)}
            style={{
              minHeight: 66,
              paddingHorizontal: 9,
              gap: 3,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: dragging === id ? c.soft : c.card,
              borderRadius: 18,
            }}
          >
            <View
              style={{
                width: 30,
                height: 54,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onStartShouldSetResponder={() => true}
              onResponderGrant={(e) => {
                start.current = {
                  active: false,
                  y: e.nativeEvent.pageY,
                  index: i,
                };
                clearTimeout(hold.current);
                hold.current = setTimeout(() => {
                  if (start.current) {
                    start.current.active = true;
                    drag(id);
                  }
                }, 320);
              }}
              onResponderTerminationRequest={() => !start.current?.active}
              onResponderMove={(e) => {
                const origin = start.current;
                if (!origin?.active) return;
                const to = Math.min(
                  layout.order.length - 1,
                  Math.max(
                    0,
                    origin.index +
                      Math.round((e.nativeEvent.pageY - origin.y) / 74),
                  ),
                );
                set((l) => moveModule(l, id, to));
              }}
              onResponderRelease={finish}
              onResponderTerminate={finish}
            >
              <Text style={{ color: c.muted, fontSize: 21 }}>≡</Text>
            </View>
            <Text
              style={{
                flex: 1,
                color: c.text,
                fontSize: 15,
                fontWeight: '500',
              }}
            >
              {titles[id]}
            </Text>
            {action(
              '↑',
              () => set((l) => moveModule(l, id, i - 1)),
              'Move ' + titles[id] + ' up',
              i === 0,
            )}
            {action(
              '↓',
              () => set((l) => moveModule(l, id, i + 1)),
              'Move ' + titles[id] + ' down',
              i === layout.order.length - 1,
            )}
            <Switch
              accessibilityLabel={titles[id]}
              trackColor={{ true: c.accent }}
              value={!layout.hidden.includes(id)}
              onValueChange={() => set((l) => toggleModule(l, id))}
            />
          </Animated.View>
        ))}
        {action('Reset to Default', () => set(homeLayout()))}
      </ScrollView>
    </SafeAreaView>
  );
}
