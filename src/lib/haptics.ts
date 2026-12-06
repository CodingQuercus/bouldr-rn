import * as Haptics from 'expo-haptics';

/** Haptics are a nicety: never let a missing module or web break a tap. */
export const tick = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
