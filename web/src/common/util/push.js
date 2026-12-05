// Notificaciones push propias (Firebase Cloud Messaging del proyecto de Roadsafe).
// - App Android (Capacitor): usa el plugin nativo PushNotifications.
// - Web instalada (iPhone 16.4+ desde "Agregar a inicio", Android, PC): Web Push con Firebase.
// El token se guarda en el atributo notificationTokens del usuario (lo usa el notificador "firebase").

export const nativeApp = () => Boolean(window.Capacitor?.isNativePlatform?.());

export const standalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const iosDevice = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

export const androidDevice = () => /android/i.test(window.navigator.userAgent);

export const webPushConfig = (server) => {
  const attributes = server?.attributes || {};
  const config = {
    apiKey: attributes.firebaseApiKey,
    projectId: attributes.firebaseProjectId,
    messagingSenderId: attributes.firebaseSenderId,
    appId: attributes.firebaseAppId,
  };
  const vapidKey = attributes.firebaseVapidKey;
  if (Object.values(config).every(Boolean) && vapidKey) {
    return { config, vapidKey };
  }
  return null;
};

export const webPushSupported = () =>
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

export const webPushPermission = () =>
  webPushSupported() ? Notification.permission : 'unsupported';

// Pide permiso (debe llamarse desde un toque del usuario en iPhone) y devuelve el token.
export const requestWebPushToken = async ({ config, vapidKey }, askPermission) => {
  if (!webPushSupported()) {
    return null;
  }
  let permission = Notification.permission;
  if (permission === 'default' && askPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return null;
  }
  const registration = await navigator.serviceWorker.ready;
  const { initializeApp, getApps } = await import('firebase/app');
  const { getMessaging, getToken } = await import('firebase/messaging');
  const app = getApps().find((it) => it.name === 'roadsafe') || initializeApp(config, 'roadsafe');
  return getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration });
};

// App Android: registra el equipo en Firebase y devuelve el token por callback.
export const registerNativePush = async (onToken, onOpen) => {
  const plugin = window.Capacitor?.Plugins?.PushNotifications;
  if (!plugin) {
    return () => {};
  }
  const handles = [
    await plugin.addListener('registration', (token) => onToken(token.value)),
    await plugin.addListener('pushNotificationActionPerformed', (action) =>
      onOpen(action.notification?.data?.eventId),
    ),
  ];
  let permission = await plugin.checkPermissions();
  if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') {
    permission = await plugin.requestPermissions();
  }
  if (permission.receive === 'granted') {
    await plugin.register();
  }
  return () => handles.forEach((handle) => handle.remove());
};
