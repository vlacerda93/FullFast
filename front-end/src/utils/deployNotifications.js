const STORAGE_KEY = 'terabits_deploy_notifications';
const MAX_ITEMS = 20;
const UPDATE_EVENT = 'terabits:notifications-updated';

export function isBrowserNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function loadNotifications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotifications(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

export function subscribeNotifications(callback) {
  const handler = () => callback(loadNotifications());
  window.addEventListener(UPDATE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(UPDATE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function markAllNotificationsRead() {
  const list = loadNotifications().map((item) => ({ ...item, read: true }));
  saveNotifications(list);
}

export function clearNotifications() {
  saveNotifications([]);
}

export function notifyDeployEvent({ projectId, projectName, type = 'info', title, message }) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    projectId,
    projectName,
    type,
    title,
    message,
    createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    read: false,
  };

  const current = loadNotifications();
  saveNotifications([entry, ...current]);

  if (
    isBrowserNotificationSupported() &&
    window.Notification.permission === 'granted' &&
    (type === 'success' || type === 'error')
  ) {
    try {
      const n = new window.Notification(title, {
        body: message,
        tag: `fullfast-deploy-${projectId}`,
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } catch {
      // Fallback silencioso caso o navegador bloqueie notificações em segundo plano
    }
  }

  return entry;
}
