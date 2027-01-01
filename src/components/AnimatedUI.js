import { useEffect, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useHapticsEnabled, useReduceMotion } from './MotionPreferences';

function useFeedback() {
  const hapticsEnabled = useHapticsEnabled();
  return () => {
    if (hapticsEnabled) {
      Haptics.selectionAsync().catch(error => {
        console.warn('Haptic feedback is unavailable', error);
      });
    }
  };
}

export function Tap({ onPress, onLongPress, style, children }) {
  const [scale] = useState(() => new Animated.Value(1));
  const reduceMotion = useReduceMotion();
  const feedback = useFeedback();
  const animate = value =>
    !reduceMotion && Animated.spring(scale, { toValue: value, useNativeDriver: true }).start();
  return (
    <Pressable
      onPress={event => {
        feedback();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      onPressIn={() => animate(0.95)}
      onPressOut={() => animate(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Grow({ to, side, style }) {
  const [value] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(value, { toValue: to, duration: 500, useNativeDriver: false }).start();
  }, [to, value, reduceMotion]);
  if (reduceMotion) {
    const size = side === 'width' ? `${Math.max(0, Math.min(to, 1)) * 100}%` : to;
    return <View style={[style, { [side]: size }]} />;
  }
  const size = side === 'width'
    ? value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] })
    : value;
  return <Animated.View style={[style, { [side]: size }]} />;
}

export function Slide({ children }) {
  const [value] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(value, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [value, reduceMotion]);
  if (reduceMotion) return <View style={{ gap: 12 }}>{children}</View>;
  const translateX = value.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  return (
    <Animated.View style={{ gap: 12, opacity: value, transform: [{ translateX }] }}>
      {children}
    </Animated.View>
  );
}

export function MotionPressable({ children, style, onPress, onLongPress, disabled, ...props }) {
  const [scale] = useState(() => new Animated.Value(1));
  const reduceMotion = useReduceMotion();
  const feedback = useFeedback();
  const animate = value => {
    if (!reduceMotion && !disabled) {
      Animated.spring(scale, { toValue: value, useNativeDriver: true }).start();
    }
  };
  return (
    <Pressable
      {...props}
      disabled={disabled}
      onPress={event => {
        feedback();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      onPressIn={() => animate(0.97)}
      onPressOut={() => animate(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
