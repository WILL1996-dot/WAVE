import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from './supabase.js';

/**
 * Registers native FCM/APNs push and securely associates the device token
 * with the signed-in Waves user. Browser-only sessions keep using Supabase
 * Realtime and do not request native notification permissions.
 */
let activePushToken = null;

export async function unregisterWavesPush(userId) {
  if (!userId || !supabase || !activePushToken) return;
  const token = activePushToken;
  activePushToken = null;
  const { error } = await supabase.rpc('waves_remove_device_push_token', { p_token: token });
  if (error) console.warn('Waves device token could not be removed:', error.message);
}

export async function registerWavesPush(userId, onNotification) {
  if (!userId || !supabase || !Capacitor.isNativePlatform()) return () => {};

  const listeners = [];
  const add = async (event, callback) => {
    const handle = await PushNotifications.addListener(event, callback);
    listeners.push(handle);
  };

  await add('registration', async ({ value }) => {
    if (!value) return;
    activePushToken = value;
    const { error } = await supabase.rpc('waves_register_device_push_token', {
      p_token: value,
      p_platform: Capacitor.getPlatform(),
    });
    if (error) console.error('Waves device token could not be saved:', error.message);
  });

  await add('registrationError', error => {
    console.error('Waves push registration failed:', error);
  });

  await add('pushNotificationReceived', notification => {
    onNotification?.(notification);
  });

  await add('pushNotificationActionPerformed', action => {
    onNotification?.(action?.notification);
  });

  if (Capacitor.getPlatform() === 'android') {
    try {
      await PushNotifications.createChannel({
        id: 'waves_calls',
        name: 'Waves calls',
        description: 'Incoming audio and video calls',
        importance: 5,
        sound: 'default',
        vibration: true,
        visibility: 1,
      });
    } catch (error) {
      console.warn('Waves call notification channel:', error?.message || error);
    }
  }

  let permission = await PushNotifications.checkPermissions();
  if (permission.receive !== 'granted') {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== 'granted') {
    await Promise.all(listeners.map(handle => handle.remove().catch(() => {})));
    throw new Error('Push notification permission was not granted. Enable Waves notifications in device settings to receive calls while the app is in the background.');
  }

  await PushNotifications.register();

  return () => {
    Promise.all(listeners.map(handle => handle.remove().catch(() => {}))).catch(() => {});
  };
}
