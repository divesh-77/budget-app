import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, Text, View } from 'react-native';
import { MotionPressable, Slide } from './AnimatedUI';

export function FloatingActionMenu({ c, snackbarVisible, onAction }) {
  const [expanded, setExpanded] = useState(false);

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
      <View
        pointerEvents="box-none"
        style={[styles.container, { bottom: snackbarVisible ? 176 : 100 }]}>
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
          <Text style={[styles.buttonSymbol, { color: c.accentText }]}>{expanded ? '×' : '+'}</Text>
        </MotionPressable>
      </View>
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
