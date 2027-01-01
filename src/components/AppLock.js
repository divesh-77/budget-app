import { useWidgetSync, widgetsEnabled } from './WidgetSync';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import * as Auth from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Capture from 'expo-screen-capture';
import { mustLock, readTimeout } from '../utils/security';
import { useBudgetData } from '../hooks/useBudgetData';
import { PressButton } from './AnimatedUI';

const Lock = createContext(null);
const key = 'budget.lock.minutes';
const native = Platform.OS !== 'web';
export function AppLock({ children }) {
  const { data, loadFailed } = useBudgetData();
  const [minutes, setMinutes] = useState(null);
  const [phase, setPhase] = useState(native ? 'starting' : 'open');
  useWidgetSync(data, phase !== 'open' || minutes !== null);
  const [message, say] = useState('');
  const [working, setWorking] = useState(false);
  const last = useRef(0),
    authenticating = useRef(false);
  const touch = () => {
    last.current = Date.now();
  };
  async function start() {
    try {
      const config = readTimeout(await SecureStore.getItemAsync(key));
      setMinutes(config);
      setPhase(config === null ? 'open' : 'locked');
    } catch {
      setPhase('retry');
    }
  }
  useEffect(() => {
    if (native) void Promise.resolve().then(start);
  }, []);
  useEffect(() => {
    if (!minutes) return;
    const ios = Platform.OS === 'ios';
    const shield = ios
      ? Capture.enableAppSwitcherProtectionAsync(1)
      : Capture.preventScreenCaptureAsync('budget');
    shield.catch(() => say('Screen protection unavailable on this device.'));
    const lock = () => {
      if (!authenticating.current) setPhase('locked');
    };
    const sub = AppState.addEventListener('change', (state) => {
      if (
        state === 'background' ||
        (state === 'active' && mustLock(minutes, last.current, Date.now()))
      )
        lock();
    });
    const timer = setInterval(() => {
      if (mustLock(minutes, last.current, Date.now())) lock();
    }, 1000);
    return () => {
      clearInterval(timer);
      sub.remove();
      (ios
        ? Capture.disableAppSwitcherProtectionAsync()
        : Capture.allowScreenCaptureAsync('budget')
      ).catch(() => {});
    };
  }, [minutes]);
  async function authenticate(next) {
    if (authenticating.current) return;
    authenticating.current = true;
    setWorking(true);
    say('');
    try {
      if ((await Auth.getEnrolledLevelAsync()) === Auth.SecurityLevel.NONE)
        throw Error(
          'Set a device passcode or enroll biometrics in system settings.',
        );
      const result = await Auth.authenticateAsync({
        promptMessage: 'Unlock Budget',
        disableDeviceFallback: false,
        fallbackLabel: 'Use device passcode',
      });
      if (!result.success)
        throw Error('Authentication was not completed. Try again.');
      if (next !== undefined) {
        if (next === null) await SecureStore.deleteItemAsync(key);
        else
          await SecureStore.setItemAsync(key, String(next), {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          });
        setMinutes(next);
      }
      touch();
      setPhase(AppState.currentState === 'background' ? 'locked' : 'open');
    } catch (error) {
      say(error.message || 'Authentication unavailable.');
    } finally {
      authenticating.current = false;
      setWorking(false);
    }
  }
  if (phase !== 'open' || !data) {
    const retry = phase === 'retry',
      locked = phase === 'locked';
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          padding: 32,
          backgroundColor: '#102337',
        }}
      >
        <Text style={{ fontSize: 29, fontWeight: '700', color: 'white' }}>
          Budget
        </Text>
        <Text style={{ textAlign: 'center', color: '#D6E2EF' }}>
          {retry
            ? 'Secure storage is unavailable.'
            : locked
              ? 'Your records are locked.'
              : loadFailed
                ? 'Could not read your records. Restart to retry.'
                : 'Opening your records…'}
        </Text>
        {locked || retry ? (
          <Pressable
            accessibilityRole="button"
            disabled={working}
            onPress={() => (retry ? start() : authenticate())}
            style={{
              padding: 16,
              borderRadius: 16,
              backgroundColor: '#DCF0FF',
            }}
          >
            <Text style={{ color: '#122740', fontWeight: '700' }}>
              {retry ? 'Retry' : 'Unlock'}
            </Text>
          </Pressable>
        ) : (
          !loadFailed && <ActivityIndicator color="white" />
        )}
        {!!message && <Text style={{ color: 'white' }}>{message}</Text>}
      </View>
    );
  }
  return (
    <Lock.Provider value={{ minutes, authenticate, message, working }}>
      <View
        style={{ flex: 1 }}
        onTouchStart={touch}
        onTouchMove={touch}
        onKeyPress={touch}
      >
        {children}
      </View>
    </Lock.Provider>
  );
}

export function SecurityPanel({ c }) {
  const { minutes, authenticate, message, working } = useContext(Lock);
  const { data, save } = useBudgetData();
  return (
    <>
      <Text style={{ color: c.text, lineHeight: 22 }}>
        Use device authentication when opening Budget, returning from the
        background and after inactivity. Locking closes open forms. Save drafts
        before leaving.
      </Text>
      <Text style={{ color: c.muted }}>
        This protects access on this device. Local records and exported files
        are not encrypted by the app lock. Only the lock setting lives in secure
        storage.
      </Text>
      {widgetsEnabled &&
        !minutes &&
        data.preferences.amountsVisible !== false && (
          <PressButton
            accessibilityRole="switch"
            accessibilityState={{ checked: !!data.preferences.widgetAmounts }}
            onPress={() =>
              save((d) => ({
                ...d,
                preferences: {
                  ...d.preferences,
                  widgetAmounts: !d.preferences.widgetAmounts,
                },
              }))
            }
            style={{ padding: 16, backgroundColor: c.card, borderRadius: 16 }}
          >
            <Text style={{ color: c.text }}>
              Widget amounts ·{' '}
              {data.preferences.widgetAmounts ? 'Shown' : 'Hidden'}
            </Text>
          </PressButton>
        )}
      {[null, 1, 5, 15].map((value) => (
        <PressButton
          key={String(value)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === minutes }}
          disabled={working || value === minutes}
          onPress={() => authenticate(value)}
          style={{ backgroundColor: c.card, borderRadius: 15, padding: 16 }}
        >
          <Text style={{ color: c.text, fontWeight: '600' }}>
            {value === minutes ? '✓  ' : ''}
            {value ? 'Lock after ' + value + ' min' : 'Off'}
          </Text>
        </PressButton>
      ))}
      <Text accessibilityLiveRegion="polite" style={{ color: c.negative }}>
        {message}
      </Text>
    </>
  );
}
