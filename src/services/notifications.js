import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Rappels locaux (aucun serveur) : programmés chaque jour à heure fixe.
export const HYDRATION_TIMES = [
  { hour: 10, minute: 30 },
  { hour: 14, minute: 30 },
  { hour: 17, minute: 30 },
];

export const MEAL_TIMES = [
  { hour: 8, minute: 0, label: 'petit-déjeuner' },
  { hour: 12, minute: 30, label: 'déjeuner' },
  { hour: 19, minute: 30, label: 'dîner' },
];

const CHANNEL_ID = 'mizane-rappels';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Environnement sans notifications (tests, web) : on ignore.
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Rappels Mizane',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

// Demande l'autorisation si nécessaire. Renvoie true si les notifications sont autorisées.
export async function ensurePermission() {
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (current.canAskAgain === false) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return Boolean(asked.granted);
  } catch {
    return false;
  }
}

export async function cancelAllReminders() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return true;
  } catch {
    return false;
  }
}

function dailyTrigger({ hour, minute }) {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
    channelId: CHANNEL_ID,
  };
}

// Reprogramme tous les rappels selon les interrupteurs choisis.
// Renvoie { ok: true } ou { ok: false, reason: 'PERMISSION' | 'ERROR' }.
export async function scheduleReminders({ hydration = false, meals = false }) {
  try {
    await cancelAllReminders();
    if (!hydration && !meals) return { ok: true };

    const granted = await ensurePermission();
    if (!granted) return { ok: false, reason: 'PERMISSION' };

    if (hydration) {
      for (const time of HYDRATION_TIMES) {
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Pensez à boire', body: 'Un verre d’eau pour rester hydraté.' },
          trigger: dailyTrigger(time),
        });
      }
    }
    if (meals) {
      for (const time of MEAL_TIMES) {
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Mizane', body: `C’est l’heure du ${time.label} : pensez à l’ajouter à votre journal.` },
          trigger: dailyTrigger(time),
        });
      }
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'ERROR' };
  }
}
