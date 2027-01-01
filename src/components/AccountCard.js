import { Text, View } from 'react-native';
import { Tap, ValueText } from './AnimatedUI';
import { formatColomboDate } from '../utils/financial';
import { getContrastingTextColor, isHexColor } from '../utils/theme';

// Original lettermarks remain available offline without bundling bank artwork.
const marks = {
  'Commercial Bank of Ceylon': 'CB',
  'Bank of Ceylon (BOC)': 'BOC',
  FriMi: 'FM',
};

export function AccountCard({
  account: a,
  c,
  balance,
  primary,
  last,
  compact = false,
  onPress,
}) {
  const mark = Object.hasOwn(marks, a.provider) ? marks[a.provider] : null;
  const color = isHexColor(a.color) ? a.color : c.accent;
  const size = compact ? 32 : 44;
  return (
    <Tap
      accessibilityRole="button"
      accessibilityHint="View recorded activity and account settings"
      onPress={onPress}
      style={{
        backgroundColor: c.card,
        borderRadius: 19,
        padding: compact ? 12 : 17,
        width: compact ? 190 : undefined,
        gap: compact ? 8 : 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            backgroundColor: mark ? color : color + '24',
            borderRadius: size * 0.35,
            width: size,
            height: size,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              color: mark ? getContrastingTextColor(color) : c.text,
              fontWeight: '800',
              fontSize: mark ? size * 0.32 : size * 0.5,
            }}
          >
            {mark || a.icon || '🏦'}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text
            numberOfLines={compact ? 1 : 2}
            style={{
              color: c.text,
              fontWeight: '600',
              fontSize: compact ? 14 : 17,
            }}
          >
            {a.name}
          </Text>
          <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>
            {a.type}
            {a.archived ? ' · Archived' : primary ? ' · Default' : ''}
          </Text>
        </View>
        {!compact && <Text style={{ color: c.muted, fontSize: 22 }}>›</Text>}
      </View>
      <ValueText
        style={{
          color: c.text,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          fontSize: compact ? 16 : 21,
        }}
      >
        {balance}
      </ValueText>
      {!compact && last && (
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 13 }}>
          {last.merchant || last.category} · {formatColomboDate(last.date)}
        </Text>
      )}
    </Tap>
  );
}
