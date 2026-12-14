import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  TriggerType,
  type TimestampTrigger,
} from '@notifee/react-native';
import type { ActionChecklistItem } from '../engine/types';

export async function requestNotificationPermissions(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return (
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
  );
}

export async function syncScheduledReminders(
  actionItems: ActionChecklistItem[],
): Promise<number> {
  const granted = await requestNotificationPermissions();
  if (!granted) return 0;

  await notifee.cancelAllNotifications();
  const channelId = await notifee.createChannel({
    id: 'futurewealth-reminders',
    name: 'FutureWealth Fiduciary Reminders',
    importance: AndroidImportance.HIGH,
  });

  let scheduledCount = 0;
  const now = new Date();

  const nextOnDay = (day: number, hour: number, monthIndex?: number): number => {
    const d = new Date(now.getFullYear(), monthIndex ?? now.getMonth(), day, hour, 0, 0);
    if (d <= now) {
      if (monthIndex != null) d.setFullYear(d.getFullYear() + 1);
      else d.setMonth(d.getMonth() + 1);
    }
    return d.getTime();
  };

  // 1. Next 5th-of-month SIP debit reminder
  const sipTrigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextOnDay(5, 9),
  };
  await notifee.createTriggerNotification(
    {
      title: 'SIP Debit Day (5th)',
      body: 'Verify your Groww Direct SIPs & liquid fund transfer for this month.',
      android: { channelId },
    },
    sipTrigger,
  );
  scheduledCount++;

  // 2. Annual January Review (~2 hrs)
  const janTrigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextOnDay(5, 10, 0),
  };
  await notifee.createTriggerNotification(
    {
      title: 'Annual Wealth Review (~2 hrs)',
      body: 'Update actual salary & balances, check glide path (5% bands), and renew health cover.',
      android: { channelId },
    },
    janTrigger,
  );
  scheduledCount++;

  // 3. Feb 15 LTCG ₹1.25L Tax-Free Harvesting reminder
  const ltcgTrigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextOnDay(15, 10, 1),
  };
  await notifee.createTriggerNotification(
    {
      title: 'Feb-Mar LTCG Harvesting',
      body: 'Book up to ₹1.25L of tax-free equity LTCG (units > 12 months) before March 31.',
      android: { channelId },
    },
    ltcgTrigger,
  );
  scheduledCount++;

  // 4. Upcoming dated action checklist items (within next 2 years)
  const cutoff = new Date(now);
  cutoff.setFullYear(cutoff.getFullYear() + 2);

  for (const item of actionItems) {
    if (item.status !== 'Pending' || !item.reminderEnabled) continue;
    const target = new Date(`${item.targetDate}T09:00:00`);
    if (target > now && target <= cutoff) {
      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: target.getTime(),
      };
      await notifee.createTriggerNotification(
        {
          title: `${item.category}: Due Today`,
          body: item.title,
          android: { channelId },
        },
        trigger,
      );
      scheduledCount++;
    }
  }

  return scheduledCount;
}
