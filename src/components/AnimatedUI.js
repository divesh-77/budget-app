import { useEffect } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useHapticsEnabled, useReduceMotion } from './MotionPreferences';

function useFeedback() {
  const hapticsEnabled = useHapticsEnabled();
  return () => {
    if (hapticsEnabled) {
      Haptics.selectionAsync().catch((error) => {
        console.warn('Haptic feedback is unavailable', error);
      });
    }
  };
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const colors = {
  transitionProperty: ['backgroundColor', 'borderColor'],
  transitionDuration: 170,
};

export function useColorTransition() {
  return useReduceMotion() ? undefined : colors;
}

export function MotionModal(props) {
  const reduced = useReduceMotion();
  return <Modal {...props} animationType={reduced ? 'none' : 'slide'} />;
}

export function PressButton({ style, disabled, onPress, ...props }) {
  const reduced = useReduceMotion();
  const feedback = useFeedback();
  const scale = useSharedValue(1);
  const press = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  useEffect(() => {
    if (reduced || disabled) scale.set(1);
  }, [reduced, disabled, scale]);
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      style={[style, !reduced && colors, press]}
      onPressIn={() => {
        if (!reduced) scale.set(withTiming(0.975, { duration: 75 }));
      }}
      onPressOut={() => {
        if (!reduced)
          scale.set(
            withSpring(1, {
              damping: 24,
              stiffness: 380,
              overshootClamping: true,
            }),
          );
      }}
      onPress={(e) => {
        feedback();
        onPress?.(e);
      }}
    />
  );
}

// Keep the existing outer layout and hit area for cards and chips.
export function MotionPressable({ outerStyle, style, children, ...props }) {
  const transition = useColorTransition();
  return (
    <PressButton {...props} style={outerStyle}>
      <Animated.View style={[style, transition]}>{children}</Animated.View>
    </PressButton>
  );
}
export const Tap = MotionPressable;

export function Grow({ to, side, style }) {
  const value = useSharedValue(0);
  const reduceMotion = useReduceMotion();
  const target = side === 'width' ? Math.max(0, Math.min(to, 1)) : to;
  const animatedStyle = useAnimatedStyle(() => ({
    [side]: side === 'width' ? `${value.get() * 100}%` : value.get(),
  }));

  useEffect(() => {
    value.set(reduceMotion ? target : withTiming(target, { duration: 320 }));
  }, [target, value, reduceMotion]);

  if (reduceMotion) {
    const size = side === 'width' ? `${target * 100}%` : target;
    return <View style={[style, { [side]: size }]} />;
  }

  return <Animated.View style={[style, animatedStyle]} />;
}

const enter = FadeIn.duration(155);
const exit = FadeOut.duration(105);
const layout = LinearTransition.duration(185);

export function LedgerMotion({ children, style, ...props }) {
  const reduced = useReduceMotion();
  return (
    <Animated.View
      {...props}
      style={style}
      entering={reduced ? undefined : enter}
      exiting={reduced ? undefined : exit}
      layout={reduced ? undefined : layout}
    >
      {children}
    </Animated.View>
  );
}

export function Slide({ children }) {
  return <LedgerMotion style={{ gap: 12 }}>{children}</LedgerMotion>;
}

// Replace immediately, including when balances are hidden. Never animate old amounts out.
export function ValueText({ children, ...props }) {
  const reduced = useReduceMotion();
  return (
    <Animated.Text
      key={String(children)}
      {...props}
      entering={reduced ? undefined : enter}
    >
      {children}
    </Animated.Text>
  );
}
