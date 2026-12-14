import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';

const rnBiometrics = new ReactNativeBiometrics({
  allowDeviceCredentials: true,
});

export interface BiometricAvailability {
  available: boolean;
  biometryLabel: string;
}

export async function checkBiometricAvailability(): Promise<BiometricAvailability> {
  try {
    const { available, biometryType } = await rnBiometrics.isSensorAvailable();
    let biometryLabel = 'Device PIN / Biometrics';
    if (biometryType === BiometryTypes.FaceID) biometryLabel = 'Face ID';
    else if (biometryType === BiometryTypes.TouchID) biometryLabel = 'Touch ID';
    else if (biometryType === BiometryTypes.Biometrics)
      biometryLabel = 'Fingerprint / Biometrics';
    return { available, biometryLabel };
  } catch {
    return { available: false, biometryLabel: 'Unavailable' };
  }
}

export async function promptBiometricUnlock(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { success, error } = await rnBiometrics.simplePrompt({
      promptMessage: 'Unlock FutureWealth',
      cancelButtonText: 'Cancel',
    });
    return { success, error };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Authentication failed',
    };
  }
}
