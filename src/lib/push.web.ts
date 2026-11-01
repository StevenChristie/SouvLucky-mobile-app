// Push notifications are phone-only, and expo-notifications throws on web — so these do nothing here.

export async function registerForPushNotifications(_userId: string) {}

export async function unregisterPushNotifications() {}

export function useOpenNotificationTaps(_enabled: boolean) {}
