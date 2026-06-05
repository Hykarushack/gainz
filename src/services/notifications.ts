import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// ─── Messages hydratation ───────────────────────────────────────────────────
const HYDRATION_MESSAGES = [
  { title: '💧 Hydratation', body: 'T\'as bu de l\'eau récemment ? Allez, un grand verre maintenant.' },
  { title: '💧 Eau !', body: 'La récupération musculaire passe par l\'hydratation. Bois !' },
  { title: '💧 Check hydratation', body: '2L d\'eau par jour minimum. T\'en es où ?' },
  { title: '💧 Rappel eau', body: 'Un verre d\'eau toutes les heures = des muscles qui récupèrent mieux.' },
  { title: '💧 Bois de l\'eau', body: 'Si t\'as soif, c\'est déjà trop tard. Anticipe !' },
];

// ─── Messages motivation ────────────────────────────────────────────────────
const MOTIVATION_MESSAGES = [
  { title: '🔥 La régularité fait tout', body: 'Pas besoin d\'une séance parfaite. Juste être là, chaque jour.' },
  { title: '💪 Rappel du jour', body: 'Les résultats se voient dehors. Le travail se fait ici.' },
  { title: '🏆 Tu construis quelque chose', body: 'Chaque séance compte. Continue.' },
  { title: '⚡ Mindset', body: 'La version de toi dans 6 mois te remerciera de t\'être levé aujourd\'hui.' },
  { title: '🎯 Focus', body: 'Un jour à la fois. Une séance à la fois. C\'est comme ça que ça marche.' },
  { title: '💥 Pas d\'excuses', body: 'Tu n\'auras jamais envie à 100%. Lance-toi quand même.' },
  { title: '🔥 Rappel GAINZ', body: 'Les meilleurs corps se construisent dans les moments où t\'as pas envie.' },
  { title: '🧠 Mental', body: 'La douleur est temporaire. La fierté est permanente.' },
];

export async function scheduleAllNotifications(
  trainingHour: number,
  trainingMinute: number,
  trainingDays: number[]
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  // ── Séance : -30min + heure exacte ───────────────────────────────────────
  for (const day of trainingDays) {
    const expoWeekday = ((day + 1) % 7) + 1; // Expo: 1=Sun..7=Sat, nous: 0=Mon..6=Sun

    let preHour = trainingHour;
    let preMinute = trainingMinute - 30;
    if (preMinute < 0) { preMinute += 60; preHour -= 1; if (preHour < 0) preHour += 24; }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💪 T\'as 30 minutes !',
        body: 'Prépare-toi, la séance commence dans 30 minutes. Tu vas TOUT DÉCHIRER !',
        data: { type: 'pre_workout' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: expoWeekday, hour: preHour, minute: preMinute },
    });

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🔥 C'est l'heure !",
        body: "La séance commence MAINTENANT. Ouvre l'app et déchire tout.",
        data: { type: 'workout_start' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: expoWeekday, hour: trainingHour, minute: trainingMinute },
    });
  }

  // ── Hydratation : toutes les 2h de 8h à 20h ──────────────────────────────
  const hydrationHours = [8, 10, 12, 14, 16, 18, 20];
  for (const hour of hydrationHours) {
    const msg = HYDRATION_MESSAGES[hour % HYDRATION_MESSAGES.length];
    await Notifications.scheduleNotificationAsync({
      content: { title: msg.title, body: msg.body, data: { type: 'hydration' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute: 0,
      },
    });
  }

  // ── Motivation : 3 fois par jour (9h, 13h, 19h) ──────────────────────────
  const motivationSlots = [
    { hour: 9,  idx: 0 },
    { hour: 13, idx: 3 },
    { hour: 19, idx: 6 },
  ];
  for (const slot of motivationSlots) {
    const msg = MOTIVATION_MESSAGES[slot.idx % MOTIVATION_MESSAGES.length];
    await Notifications.scheduleNotificationAsync({
      content: { title: msg.title, body: msg.body, data: { type: 'motivation' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: slot.hour,
        minute: 0,
      },
    });
  }
}

// Garde l'ancienne signature pour compatibilité
export async function scheduleWorkoutReminder(
  trainingHour: number,
  trainingMinute: number,
  trainingDays: number[]
): Promise<void> {
  return scheduleAllNotifications(trainingHour, trainingMinute, trainingDays);
}
