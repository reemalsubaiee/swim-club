import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { group, shift, type Lang } from './data';
import { STRINGS } from './i18n';
import { eveBefore, loc, sessions, type Booking } from './logic';

/* Local class reminders (evening before at 7 pm, and 1 hour before). Phones only: the web build has no notifications. */
export const notifSupported = Platform.OS !== 'web';
const UPCOMING = 6; // schedule the next few classes; iOS keeps at most 64 pending notifications per app

if (notifSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (!notifSupported) return false;
  if (Platform.OS === 'android') {
    // AndroidImportance is re-exported via `export *`, which eslint-plugin-import can't follow; TypeScript resolves it.
    // eslint-disable-next-line import/namespace
    await Notifications.setNotificationChannelAsync('default', { name: 'Class reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function scheduleReminders(b: Booking, lang: Lang): Promise<string[]> {
  if (!notifSupported || (!b.rem.eve && !b.rem.hour)) return [];
  const s = STRINGS[lang], g = loc(group(b.group), 'name', lang), time = shift(b.shift).time, now = new Date();
  const ids: string[] = [];
  const at = async (date: Date, body: string) => {
    if (date <= now) return;
    ids.push(await Notifications.scheduleNotificationAsync({
      content: { title: s.notifTitle(b.child, g), body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    }));
  };
  for (const d of sessions(b).filter(x => x > now).slice(0, UPCOMING)) {
    if (b.rem.eve) await at(eveBefore(d), s.notifEve(time));
    if (b.rem.hour) await at(new Date(d.getTime() - 3600e3), s.notifHour(time));
  }
  return ids;
}

export async function cancelReminders(ids?: string[]) {
  if (!notifSupported || !ids?.length) return;
  await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
}
