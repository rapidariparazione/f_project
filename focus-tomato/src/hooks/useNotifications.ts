import { useCallback } from 'react';

export function useNotifications() {
  const permission = typeof Notification !== 'undefined' ? Notification.permission : 'denied';

  const request = useCallback(async (): Promise<NotificationPermission> => {
    if (typeof Notification === 'undefined') return 'denied';
    if (Notification.permission === 'granted') return 'granted';
    return Notification.requestPermission();
  }, []);

  const notify = useCallback((title: string, body: string) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      new Notification(title, { body, icon: '/tomato.png' });
    } catch { /* ignored */ }
  }, []);

  return { permission, request, notify };
}
