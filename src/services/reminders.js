import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { reminderDates } from '../utils/deadlines';

const key = (uid) => `@autocare/reminders/${uid}`;
const prefix = 'autocare-reminder:';
const channelId = 'autocare-reminders';
let queue = Promise.resolve();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }),
});

export async function remindersEnabled(uid) {
  return (await AsyncStorage.getItem(key(uid))) === 'yes';
}

export async function setRemindersEnabled(uid, enabled) {
  if (enabled) {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(channelId, {
        name: 'Rappels AutoCare', importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;
  }
  await AsyncStorage.setItem(key(uid), enabled ? 'yes' : 'no');
  return true;
}

function plannedReminders(uid, vehicles, deadlines) {
  if (!uid || !vehicles.length) return [];
  const names = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.modelLabel]));
  const now = Date.now();
  const upcoming = deadlines.filter((deadline) => names.has(deadline.vehicleId))
    .map((deadline) => ({ ...deadline, at: reminderDates(deadline.date, deadline.leadDays, now) }))
    .filter((deadline) => deadline.at != null).sort((a, b) => a.at - b.at).slice(0, 59);
  const types = Notifications.SchedulableTriggerInputTypes;
  return [{
    identifier: `${prefix}${uid}:weekly`,
    content: { title: 'AutoCare · Kilométrage', body: 'Pensez à relever le compteur de vos véhicules.' },
    trigger: { type: types.WEEKLY, weekday: 1, hour: 18, minute: 0, channelId },
  }, ...upcoming.map(({ id, vehicleId, at, label }) => ({
    identifier: `${prefix}${uid}:${id}`,
    content: { title: 'AutoCare · Échéance à venir', body: `${label} · ${names.get(vehicleId)}`, data: { at: String(at) } },
    trigger: { type: types.DATE, date: at, channelId },
  }))];
}

export function syncReminders(uid, vehicles = [], deadlines = []) {
  queue = queue.catch(() => {}).then(async () => {
    const desired = new Map(plannedReminders(uid, vehicles, deadlines).map((entry) => [entry.identifier, entry]));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const entry of scheduled.filter((item) => item.identifier.startsWith(prefix))) {
      const next = desired.get(entry.identifier);
      if (next && entry.content.body === next.content.body && entry.content.data?.at === next.content.data?.at) {
        desired.delete(entry.identifier);
      } else {
        await Notifications.cancelScheduledNotificationAsync(entry.identifier);
      }
    }
    for (const entry of desired.values()) await Notifications.scheduleNotificationAsync(entry);
  });
  return queue;
}

export function removeOtherAccountsReminders(uid) {
  queue = queue.catch(() => {}).then(async () => {
    const currentPrefix = uid ? `${prefix}${uid}:` : null;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const { identifier } of scheduled) {
      if (identifier.startsWith(prefix) && (!currentPrefix || !identifier.startsWith(currentPrefix))) {
        await Notifications.cancelScheduledNotificationAsync(identifier);
      }
    }
  });
  return queue;
}
