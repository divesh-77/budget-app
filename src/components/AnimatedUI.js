import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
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
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();
  const feedback = useFeedback();
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  const animate = value => {
    if (!reduceMotion) scale.set(withSpring(value, { damping: 20, stiffness: 300 }));
  };

  useEffect(() => {
    if (reduceMotion) scale.set(1);
  }, [reduceMotion, scale]);

  return (
    <Pressable
      onPress={event => {
        feedback();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      onPressIn={() => animate(0.95)}
      onPressOut={() => animate(1)}>
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Grow({ to, side, style }) {
  const value = useSharedValue(0);
  const reduceMotion = useReduceMotion();
  const target = side === 'width' ? Math.max(0, Math.min(to, 1)) : to;
  const animatedStyle = useAnimatedStyle(() => ({
    [side]: side === 'width' ? `${value.get() * 100}%` : value.get(),
  }));

  useEffect(() => {
    value.set(reduceMotion ? target : withTiming(target, { duration: 500 }));
  }, [target, value, reduceMotion]);

  if (reduceMotion) {
    const size = side === 'width' ? `${target * 100}%` : target;
    return <View style={[style, { [side]: size }]} />;
  }

  return <Animated.View style={[style, animatedStyle]} />;
}

export function Slide({ children }) {
  const value = useSharedValue(0);
  const reduceMotion = useReduceMotion();
  const animatedStyle = useAnimatedStyle(() => {
    const progress = value.get();
    return {
      opacity: progress,
      transform: [{ translateX: (1 - progress) * 40 }],
    };
  });

  useEffect(() => {
    value.set(reduceMotion ? 1 : withTiming(1, { duration: 250 }));
  }, [value, reduceMotion]);

  if (reduceMotion) return <View style={{ gap: 12 }}>{children}</View>;

  return (
    <Animated.View style={[{ gap: 12 }, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

export function MotionPressable({ children, outerStyle, style, onPress, onLongPress, disabled, ...props }) {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();
  const feedback = useFeedback();
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const animate = value => {
    if (!reduceMotion && !disabled) {
      scale.set(withSpring(value, { damping: 20, stiffness: 300 }));
    }
  };

  useEffect(() => {
    if (reduceMotion || disabled) scale.set(1);
  }, [reduceMotion, disabled, scale]);

  return (
    <Pressable
      {...props}
      style={outerStyle}
      disabled={disabled}
      onPress={event => {
        feedback();
        onPress?.(event);
      }}
      onLongPress={onLongPress}
      onPressIn={() => animate(0.97)}
      onPressOut={() => animate(1)}>
      <Animated.View style={[style, animatedStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function LedgerMotion({children}){
 const reduced=useReduceMotion();
 if(reduced)return <View>{children}</View>;
 return <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} layout={LinearTransition.duration(200)}>{children}</Animated.View>
}
