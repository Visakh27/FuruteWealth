import { Fingerprint, Lock } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View, type AppStateStatus } from 'react-native';
import { useWealth } from '../context/WealthContext';
import {
  checkBiometricAvailability,
  promptBiometricUnlock,
} from '../services/biometrics';
import { COLORS } from '../theme/colors';
import { PrimaryButton } from './ui';

export function BiometricLockGate({ children }: { children: React.ReactNode }) {
  const { ready, biometricLockEnabled } = useWealth();
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [sensorAvailable, setSensorAvailable] = useState(true);
  const [biometryLabel, setBiometryLabel] = useState('Biometrics / Device PIN');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const promptingRef = useRef(false);

  const authenticate = useCallback(async () => {
    if (promptingRef.current) return;
    promptingRef.current = true;
    setErrorMsg(null);

    try {
      const avail = await checkBiometricAvailability();
      setSensorAvailable(avail.available);
      setBiometryLabel(avail.biometryLabel);

      if (!avail.available) {
        // Device has no biometric hardware or no PIN/lockscreen enrolled
        setUnlocked(true);
        return;
      }

      const res = await promptBiometricUnlock();
      if (res.success) {
        setUnlocked(true);
      } else {
        setUnlocked(false);
        setErrorMsg(res.error || 'Authentication cancelled. Tap Unlock to retry.');
      }
    } finally {
      setChecking(false);
      promptingRef.current = false;
    }
  }, []);

  // Initial launch check
  useEffect(() => {
    if (!ready) return;
    if (!biometricLockEnabled) {
      setUnlocked(true);
      setChecking(false);
      return;
    }
    void authenticate();
  }, [ready, biometricLockEnabled, authenticate]);

  // Re-lock when returning from background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (!biometricLockEnabled) return;

      if (prev === 'background' && nextState === 'active') {
        setUnlocked(false);
        void authenticate();
      }
    });
    return () => sub.remove();
  }, [biometricLockEnabled, authenticate]);

  if (!ready || checking) {
    return (
      <View style={styles.lockContainer}>
        <View style={styles.iconCircle}>
          <Lock size={34} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>FutureWealth</Text>
        <Text style={styles.subtitle}>Securing your financial vault...</Text>
      </View>
    );
  }

  if (biometricLockEnabled && sensorAvailable && !unlocked) {
    return (
      <View style={styles.lockContainer}>
        <View style={styles.iconCircle}>
          <Fingerprint size={40} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>FutureWealth Locked</Text>
        <Text style={styles.subtitle}>
          Verify with {biometryLabel} to access your wealth plan
        </Text>
        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        <View style={{ width: '100%', maxWidth: 260, marginTop: 24 }}>
          <PrimaryButton
            title={`Unlock with ${biometryLabel}`}
            onPress={() => void authenticate()}
            style={{ backgroundColor: COLORS.teal }}
          />
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  lockContainer: {
    flex: 1,
    backgroundColor: COLORS.navy,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: COLORS.teal,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 13,
    color: '#CBD5E1',
    textAlign: 'center',
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#FCA5A5',
    textAlign: 'center',
    marginTop: 14,
  },
});
