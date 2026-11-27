import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn('[Notifications] Push notifications only work on physical devices.');
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7f1616',
    });
  }

  const existingPermissions = await Notifications.getPermissionsAsync();
  let finalPermissions = existingPermissions;

  const isGranted = (perms: Notifications.NotificationPermissionsStatus) => {
    if (Platform.OS === 'ios') {
      return (
        perms.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
        perms.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
      );
    }
    return perms.android?.importance !== undefined && perms.android.importance > 0;
  };

  if (!isGranted(existingPermissions)) {
    finalPermissions = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
  }

  if (!isGranted(finalPermissions)) {
    console.warn('[Notifications] Permission not granted.');
    return null;
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync();
  return token;
}

export async function saveDeviceToken(userId: string, token: string): Promise<void> {
  const platform = Platform.OS as 'ios' | 'android';
  const { error } = await supabase
    .from('device_tokens')
    .upsert({ user_id: userId, token, platform }, { onConflict: 'user_id,token' });

  if (error) console.error('[Notifications] Failed to save device token:', error.message);
}
