const channelId = import.meta.env.VITE_THINGSPEAK_CHANNEL_ID;
const readKey = import.meta.env.VITE_THINGSPEAK_READ_KEY;

export const dashboardConfig = {
  demoMode: false,
  endpoint: `https://api.thingspeak.com/channels/${channelId}/feeds/last.json?api_key=${encodeURIComponent(readKey)}`,
  refreshMs: 10_000,
  staleAfterMs: 45_000,
};

// Convert ThingSpeak strings into numbers
function toNumber(value) {
  if (value == null || String(value).trim() === '') {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Convert ThingSpeak flags into booleans
function toBoolean(value) {
  const number = toNumber(value);

  if (number === 1) return true;
  if (number === 0) return false;

  return null;
}

// Convert ThingSpeak data into dashboard format
export function mapDashboardData(incoming) {
  const sittingSeconds = toNumber(incoming.field1);

  return {
    sampledAt: incoming.created_at,

    // Estimate occupancy from sitting duration
    seated: sittingSeconds === null
      ? null
      : sittingSeconds > 0,

    sittingSeconds: sittingSeconds,

    // Not currently provided by the ESP32
    breakLimitMinutes: null,
    reminderActive: null,

    // Movement detection
    movementDetected: toBoolean(incoming.field2),

    // Inactive means zero; active count is unknown
// Number of typing vibrations in the ESP32's 10-second window
typingVibrations: toNumber(incoming.field3),
    // Environmental sensors
    temperatureC: toNumber(incoming.field4),
    lightLux: toNumber(incoming.field5),

    // Overall desk activity
    userActive: toBoolean(incoming.field6),

    sessions: undefined,
  };
}

// Fetch the latest ThingSpeak reading
export async function readDashboardData(signal) {
  if (!channelId || !readKey) {
    throw new Error('ThingSpeak configuration is missing.');
  }

  const response = await fetch(dashboardConfig.endpoint, {
    signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Could not connect to ThingSpeak.');
  }

  const incoming = await response.json();

  if (!incoming || !incoming.created_at) {
    throw new Error('No valid ThingSpeak readings found.');
  }

  return mapDashboardData(incoming);
}