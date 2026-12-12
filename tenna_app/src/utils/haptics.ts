import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const safeHaptic = async (action: () => Promise<void>) => {
  if (Platform.OS === 'web') return;
  try {
    await action();
  } catch {
    // Ignore haptic failures on unsupported hardware or simulator
  }
};

export const AppHaptics = {
  selection: () => safeHaptic(() => Haptics.selectionAsync()),
  impactLight: () => safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  impactMedium: () => safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  impactHeavy: () => safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  notificationSuccess: () => safeHaptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  notificationWarning: () => safeHaptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  notificationError: () => safeHaptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};

export default AppHaptics;
