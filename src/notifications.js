import { beep } from './audio.js'

export async function ensurePermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission !== 'denied') {
    const res = await Notification.requestPermission();
    return res === 'granted';
  }
  return false;
}

export async function notify({ title, body, vibrate = [100, 50, 100], volume = 0.6 }) {
  let shown = false;
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: './assets/icon.svg', badge: './assets/icon.svg' });
      shown = true;
    }
  } catch {}
  try { navigator.vibrate && navigator.vibrate(vibrate); } catch {}
  beep({ volume });
  return shown;
}

