import { Keyboard } from 'react-native';
import * as Haptics from 'expo-haptics';

export function feedbackError() {
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)?.catch?.(() => {});
  } catch {
    // Ignore in environments without haptics (tests, web).
  }
}

export function feedbackSuccess({ dismissKeyboard = true } = {}) {
  if (dismissKeyboard) Keyboard.dismiss();
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)?.catch?.(() => {});
  } catch {
    // Ignore in environments without haptics (tests, web).
  }
}