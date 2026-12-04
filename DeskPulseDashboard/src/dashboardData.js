// This is the only file you edit to connect your IoT data.
export const dashboardConfig = {
  demoMode: true,                 // Set false when your endpoint is ready.
  endpoint: '/api/desk/latest',  // Your JSON endpoint or public feed URL.
  refreshMs: 10_000,
  staleAfterMs: 45_000,
};

export function mapDashboardData(incoming) {
  // Change the right-hand side of each line to match your JSON fields.
  // This example expects one snapshot per response. Use null for unavailable readings.
  return {
    sampledAt: incoming.sampledAt,            // ISO 8601 timestamp with timezone
    seated: incoming.seated,                  // true / false
    sittingSeconds: incoming.sittingSeconds,  // Current session duration in seconds
    breakLimitMinutes: incoming.breakLimitMinutes,
    reminderActive: incoming.reminderActive,  // Optional actual device LED state
    movementDetected: incoming.movementDetected,
    typingVibrations: incoming.typingVibrations, // Count in the last 10 seconds
    temperatureC: incoming.temperatureC,
    lightLux: incoming.lightLux,
    // Optional. Omit to show estimated sessions observed while the dashboard is open.
    // Each row has startedAt, endedAt (ISO timestamps), and reminderTriggered (boolean).
    sessions: incoming.sessions,
  };
}

export async function readDashboardData(signal) {
  const response = await fetch(dashboardConfig.endpoint, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('The data source is temporarily unavailable.');
  return mapDashboardData(await response.json());
}
