import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as ScreenCapture from 'expo-screen-capture';
import * as Haptics from 'expo-haptics';

export const SecurityService = {
  // Biometrics
  async isBiometricAvailable(): Promise<boolean> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && isEnrolled;
    } catch {
      return false;
    }
  },

  async authenticateBiometrics(promptMessage = 'Verify your identity to access RentChain'): Promise<boolean> {
    try {
      const available = await this.isBiometricAvailable();
      if (!available) return true; // Fallback if no biometric hardware

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Use PIN / Password',
        fallbackLabel: 'Enter Passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        await this.triggerHaptic('success');
        return true;
      }
      await this.triggerHaptic('error');
      return false;
    } catch (err) {
      console.warn('Biometric error:', err);
      return false;
    }
  },

  // Encrypted KeyChain Storage
  async setSecureItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch (err) {
      console.warn('SecureStore set error:', err);
    }
  },

  async getSecureItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (err) {
      console.warn('SecureStore get error:', err);
      return null;
    }
  },

  async deleteSecureItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      console.warn('SecureStore delete error:', err);
    }
  },

  // Screenshot & Screen Record Protection
  async enableScreenProtection(): Promise<void> {
    try {
      await ScreenCapture.preventScreenCaptureAsync();
    } catch (err) {
      console.warn('ScreenCapture enable error:', err);
    }
  },

  async disableScreenProtection(): Promise<void> {
    try {
      await ScreenCapture.allowScreenCaptureAsync();
    } catch (err) {
      console.warn('ScreenCapture disable error:', err);
    }
  },

  // Haptics Sensory Feedback
  async triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error' = 'light'): Promise<void> {
    try {
      switch (type) {
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'selection':
          await Haptics.selectionAsync();
          break;
        case 'success':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
      }
    } catch {
      // Ignore if device does not support haptics
    }
  },
};
