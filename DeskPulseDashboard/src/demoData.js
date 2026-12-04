const initialTime = Date.now();

export const initialDemo = {
  start: initialTime - 24 * 60_000 - 18_000,
  breakLimitMinutes: 45,
  movementDetected: true,
  typingVibrations: 3,
  temperatureC: 23.6,
  lightLux: 425,
  sessions: [45, 20, 53, 31, 47].map((minutes, index) => {
    const end = initialTime - (50 + index * 160) * 60_000;
    return {
      start: end - minutes * 60_000,
      end,
      reminded: [0, 2, 4].includes(index),
    };
  }),
};

export function demoSnapshot(demo, now) {
  const seated = demo.start !== null;
  return {
    ...demo,
    seated,
    sampledAt: now,
    sittingSeconds: seated
      ? Math.max(0, Math.floor((now - demo.start) / 1000))
      : 0,
    reminderActive: null,
  };
}

export const demoTrend = Array.from({ length: 12 }, (_, i) => ({
  movementDetected: [2, 4, 5, 8, 11].includes(i),
  typingVibrations: [0, 1, 2, 6, 3, 2, 5, 3, 1, 4, 2, 3][i],
  temperatureC: [
    22.9, 23, 23.1, 23, 23.2, 23.3, 23.2, 23.3, 23.5, 23.4, 23.5, 23.6,
  ][i],
  lightLux: [383, 390, 402, 392, 405, 415, 409, 418, 413, 424, 420, 425][i],
}));
