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

  async authenticateBiometrics(promptMessage = 'Verify your identity to access Tenna'): Promise<boolean> {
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

  // Device-Specific Biometric Binding (Safaricom-style architecture)
  async getDeviceBindingId(): Promise<string> {
    try {
      let deviceId = await this.getSecureItem('tenna_device_binding_id');
      if (!deviceId) {
        deviceId = `dev_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
        await this.setSecureItem('tenna_device_binding_id', deviceId);
      }
      return deviceId;
    } catch {
      return 'dev_fallback_id';
    }
  },

  async isDeviceBiometricsEnrolled(): Promise<boolean> {
    try {
      const isAvailable = await this.isBiometricAvailable();
      if (!isAvailable) return false;
      const enrolledFlag = await this.getSecureItem('tenna_device_biometric_enabled');
      const vaultedToken = await this.getSecureItem('tenna_device_vaulted_token');
      return enrolledFlag === 'true' && !!vaultedToken;
    } catch {
      return false;
    }
  },

  async getEnrolledDeviceInfo(): Promise<{ enrolled: boolean; user: any | null; deviceId: string }> {
    try {
      const deviceId = await this.getDeviceBindingId();
      const enrolled = await this.isDeviceBiometricsEnrolled();
      const rawUser = await this.getSecureItem('tenna_device_bound_user');
      const user = rawUser ? JSON.parse(rawUser) : null;
      return { enrolled, user, deviceId };
    } catch {
      return { enrolled: false, user: null, deviceId: 'unknown' };
    }
  },

  async enrollDeviceBiometrics(user: any, token: string): Promise<boolean> {
    try {
      const isAvailable = await this.isBiometricAvailable();
      if (!isAvailable) {
        await this.triggerHaptic('error');
        return false;
      }

      // Prompt biometric authentication for explicit user consent on this hardware
      const authenticated = await this.authenticateBiometrics(
        `Authorize Face ID / Fingerprint unlock for ${user?.name || 'your account'} on this device`
      );

      if (!authenticated) {
        return false;
      }

      const deviceId = await this.getDeviceBindingId();

      // Store device-bound credentials
      await this.setSecureItem('tenna_device_vaulted_token', token);
      await this.setSecureItem('tenna_token', token);
      await this.setSecureItem('rentchain_token', token);
      await this.setSecureItem('tenna_device_bound_user', JSON.stringify({
        name: user.name || user.email?.split('@')[0] || 'User',
        email: user.email,
        role: user.role,
        user_id: user.user_id || user.id || user._id,
      }));
      await this.setSecureItem('tenna_device_biometric_enabled', 'true');
      await this.setSecureItem('tenna_device_registered_at', new Date().toISOString());

      await this.triggerHaptic('success');
      return true;
    } catch (err) {
      console.warn('Enrollment error:', err);
      await this.triggerHaptic('error');
      return false;
    }
  },

  async disableDeviceBiometrics(): Promise<void> {
    try {
      await this.deleteSecureItem('tenna_device_vaulted_token');
      await this.deleteSecureItem('tenna_device_bound_user');
      await this.deleteSecureItem('tenna_device_biometric_enabled');
      await this.triggerHaptic('light');
    } catch (err) {
      console.warn('Disable error:', err);
    }
  },

  async authenticateAndUnlockDevice(): Promise<{ success: boolean; token?: string; user?: any; error?: string }> {
    try {
      const isEnrolled = await this.isDeviceBiometricsEnrolled();
      if (!isEnrolled) {
        return { success: false, error: 'Biometrics not set up on this device.' };
      }

      const rawUser = await this.getSecureItem('tenna_device_bound_user');
      const user = rawUser ? JSON.parse(rawUser) : null;
      const promptName = user?.name ? `Welcome back, ${user.name}` : 'Verify identity';

      const authenticated = await this.authenticateBiometrics(
        `${promptName}. Scan Face / Fingerprint to unlock Tenna on this device.`
      );

      if (!authenticated) {
        return { success: false, error: 'Biometric verification cancelled or failed.' };
      }

      const token = await this.getSecureItem('tenna_device_vaulted_token');
      if (!token) {
        return { success: false, error: 'Device session expired. Please sign in with password.' };
      }

      // Sync active session token
      await this.setSecureItem('tenna_token', token);
      await this.setSecureItem('rentchain_token', token);
      await this.triggerHaptic('success');
      return { success: true, token, user };
    } catch (err) {
      console.warn('Unlock error:', err);
      return { success: false, error: 'Authentication failed.' };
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
