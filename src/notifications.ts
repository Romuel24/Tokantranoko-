import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Reminder } from './db'

export function nativeNotificationsAvailable() {
  return Capacitor.isNativePlatform()
}

export async function requestNotificationPermission() {
  if (!nativeNotificationsAvailable()) return { granted: false, native: false }
  const current = await LocalNotifications.checkPermissions()
  const status = current.display === 'granted' ? current : await LocalNotifications.requestPermissions()
  return { granted: status.display === 'granted', native: true }
}

function reminderDate(dateISO: string) {
  const [y, m, d] = dateISO.split('-').map(Number)
  const when = new Date(y, (m || 1) - 1, d || 1, 8, 0, 0, 0)
  if (when.getTime() <= Date.now()) when.setTime(Date.now() + 5000)
  return when
}

export async function scheduleLocalReminder(reminder: Reminder) {
  if (!nativeNotificationsAvailable() || !reminder.id || reminder.done) return false
  const permission = await requestNotificationPermission()
  if (!permission.granted) return false

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 100000 + reminder.id,
        title: 'Tokantranoko',
        body: reminder.title,
        schedule: { at: reminderDate(reminder.dueDate), allowWhileIdle: true },
        extra: { reminderId: reminder.id },
      },
    ],
  })
  return true
}

export async function cancelLocalReminder(reminderId: number) {
  if (!nativeNotificationsAvailable()) return
  await LocalNotifications.cancel({ notifications: [{ id: 100000 + reminderId }] })
}

export async function syncPendingReminders(reminders: Reminder[]) {
  if (!nativeNotificationsAvailable()) return { scheduled: 0, native: false }
  const permission = await requestNotificationPermission()
  if (!permission.granted) return { scheduled: 0, native: true }

  const pending = reminders.filter((r) => !r.done && r.id)
  for (const reminder of pending) {
    await scheduleLocalReminder(reminder)
  }
  return { scheduled: pending.length, native: true }
}
