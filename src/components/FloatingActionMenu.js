import {useRouter,useLocalSearchParams} from 'expo-router';
import {floatingBottom} from '../utils/feedback';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from './MotionPreferences';
import { budgetStyles } from '../styles/budgetStyles';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, Text, View } from 'react-native';
import { MotionPressable, Slide } from './AnimatedUI';

export function FloatingActionMenu({ c, feedback, undo, onAction }) {
  const {entry}=useLocalSearchParams();
  const router=useRouter();
  useEffect(()=>{
    if(entry!=='expense' && entry!=='income')return;
    const timer=setTimeout(()=>{router.setParams({entry:''});onAction(entry)},0);
    return ()=>clearTimeout(timer);
  },[entry,router,onAction]);
  const bottom = floatingBottom(Platform.OS, useSafeAreaInsets().bottom);
  const reduced = useReduceMotion();
  const [last, setLast] = useState(null);
  const progress = useSharedValue(0);
  const [expanded, setExpanded] = useState(false);
  if (feedback && feedback !== last) { setExpanded(false); setLast(feedback); }
  useEffect(() => {
    progress.value = withTiming(feedback ? 1 : 0, { duration: reduced ? 0 : 220 });
  }, [feedback, progress, reduced]);
  const button = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - progress.value * 2),
    transform: [{ scale: 1 - progress.value * 0.12 }],
  }));
  const snack = useAnimatedStyle(() => ({
    opacity: Math.max(0, progress.value * 2 - 1),
    transform: [{ translateY: (1 - progress.value) * 28 }],
  }));
  const symbol = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(expanded ? '45deg' : '0deg', { duration: reduced ? 0 : 160 }) }],
  }));
  const active = feedback || last;

  useEffect(() => {
    if (!expanded || Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setExpanded(false);
      return true;
    });
    return () => subscription.remove();
  }, [expanded]);

  const selectAction = kind => {
    setExpanded(false);
    onAction(kind);
  };

  return (
    <>
      {expanded && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss add options"
          onPress={() => setExpanded(false)}
          style={styles.backdrop}
        />
      )}
      {active && <Animated.View pointerEvents={feedback ? 'auto' : 'none'} accessibilityElementsHidden={!feedback}
        importantForAccessibility={feedback ? 'auto' : 'no-hide-descendants'}
        style={[budgetStyles.undo, { bottom, backgroundColor: c.card }, snack]}>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: active.error ? c.negative : c.text }}>{active.message}</Text>
        {active.item && <MotionPressable onPress={undo} style={{ padding: 12 }}><Text style={{color:c.accent}}>Undo</Text></MotionPressable>}
      </Animated.View>}
      <Animated.View pointerEvents={feedback ? 'none' : 'box-none'} accessibilityElementsHidden={!!feedback}
        importantForAccessibility={feedback ? 'no-hide-descendants' : 'auto'}
        style={[styles.container, { bottom }, button]}>
        {expanded && (
          <Slide>
            <View style={styles.actions}>
              <Action label="Expense" symbol="−" c={c} onPress={() => selectAction('expense')} />
              <Action label="Income" symbol="+" c={c} onPress={() => selectAction('income')} />
            </View>
          </Slide>
        )}
        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Collapse add options' : 'Add transaction'}
          accessibilityState={{ expanded }}
          hitSlop={8}
          onPress={() => setExpanded(current => !current)}
          style={[styles.button, { backgroundColor: c.accent }]}>
          <Animated.Text style={[styles.buttonSymbol, { color: c.accentText }, symbol]}>+</Animated.Text>
        </MotionPressable>
      </Animated.View>
    </>
  );
}

function Action({ label, symbol, c, onPress }) {
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${label.toLowerCase()}`}
      onPress={onPress}
      style={[styles.action, { backgroundColor: c.card }]}>
      <View style={[styles.actionSymbol, { backgroundColor: c.soft }]}>
        <Text style={{ color: c.accent, fontSize: 19, fontWeight: '700' }}>{symbol}</Text>
      </View>
      <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </MotionPressable>
  );
}

const styles = {
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
  container: {
    position: 'absolute',
    right: 20,
    alignItems: 'flex-end',
    zIndex: 11,
  },
  actions: {
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 12,
  },
  action: {
    minWidth: 148,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  actionSymbol: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  buttonSymbol: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '400',
    lineHeight: 38,
  },
};
