import { Text, View } from 'react-native';
import { ValueText, Grow, Tap } from './AnimatedUI';

export function ProgressBar({ progress, color, backgroundColor, height = 10 }) {
  const safeProgress = Number.isFinite(progress) ? Math.max(0, Math.min(progress, 1)) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, overflow: 'hidden', backgroundColor }}>
      <Grow
        side="width"
        to={safeProgress}
        style={{ height, backgroundColor: color }}
      />
    </View>
  );
}

export function SummaryRow({ left, right, color, textStyle }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={textStyle}>{left}</Text>
      <ValueText style={[textStyle, color && { color }]}>{right}</ValueText>
    </View>
  );
}

export function SelectionChip({
  label,
  selected,
  onPress,
  selectedColor,
  selectedTextColor = '#fff',
  inactiveColor,
  textStyle,
}) {
  return (
    <Tap
      onPress={onPress}
      style={{ borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18, backgroundColor: selected ? selectedColor : inactiveColor }}>
      <Text style={[textStyle, { textAlign: 'center' }, selected && { color: selectedTextColor }]}>{label}</Text>
    </Tap>
  );
}
