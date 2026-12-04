import { useEffect, useState } from 'react';
import { dashboardConfig, readDashboardData } from './dashboardData.js';

const validNumber = (value, min = 0) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min
    ? value
    : null;
const validBoolean = (value) => (typeof value === 'boolean' ? value : null);
const time = (value) => (typeof value === 'string' ? Date.parse(value) : NaN);

export const sensors = [
  {
    key: 'movementDetected',
    style: 'movement',
    title: 'Chair movement',
    icon: '≈',
  },
  {
    key: 'typingVibrations',
    style: 'typing',
    title: 'Typing activity',
    icon: '⌨',
  },
  {
    key: 'temperatureC',
    style: 'temperature',
    title: 'Temperature',
    icon: '♨',
    unit: '°C',
  },
  {
    key: 'lightLux',
    style: 'lighting',
    title: 'Ambient light',
    icon: '☼',
    unit: 'lux',
  },
];

function normalize(data) {
  const sampledAt = time(data.sampledAt);
  if (!Number.isFinite(sampledAt) || sampledAt > Date.now() + 5_000) {
    throw new Error('The source did not provide a valid reading timestamp.');
  }
  const sessions = Array.isArray(data.sessions) ? data.sessions : null;
  return {
    sampledAt,
    seated: validBoolean(data.seated),
    sittingSeconds: validNumber(data.sittingSeconds),
    breakLimitMinutes: validNumber(data.breakLimitMinutes, 1),
    reminderActive: validBoolean(data.reminderActive),
    movementDetected: validBoolean(data.movementDetected),
    typingVibrations: validNumber(data.typingVibrations),
    temperatureC: validNumber(data.temperatureC, -273.15),
    lightLux: validNumber(data.lightLux),
    sessions: sessions
      ?.filter(Boolean)
      .map((row) => ({
        start: time(row.startedAt),
        end: time(row.endedAt),
        reminded: validBoolean(row.reminderTriggered),
      }))
      .filter(
        (row) =>
          Number.isFinite(row.start) &&
          Number.isFinite(row.end) &&
          row.end >= row.start,
      )
      .sort((a, b) => b.start - a.start),
  };
}

export function sittingDuration(data, now, staleAfterMs) {
  if (data?.seated === false) return 0;
  if (data?.sittingSeconds == null) return null;
  if (data.seated !== true) return data.sittingSeconds;
  const age = Math.max(0, now - data.sampledAt);
  return data.sittingSeconds + Math.floor(Math.min(age, staleAfterMs) / 1000);
}

export function updateObservedHistory(previous, data, maxGapMs) {
  const last = previous.data;
  const recent =
    last &&
    data.sampledAt > last.sampledAt &&
    data.sampledAt - last.sampledAt <= maxGapMs;
  const continuing =
    recent &&
    last.seated === true &&
    data.seated === true &&
    (last.sittingSeconds == null ||
      data.sittingSeconds == null ||
      data.sittingSeconds >= last.sittingSeconds);
  const observedReminder =
    data.seated === true &&
    (data.reminderActive === true || (continuing && previous.observedReminder));
  const observedSessions = previous.observedSessions;

  if (
    !recent ||
    last.seated !== true ||
    data.seated !== false ||
    last.sittingSeconds == null
  ) {
    return { observedSessions, observedReminder };
  }
  const session = {
    start: last.sampledAt - Math.round(last.sittingSeconds * 1000),
    end: data.sampledAt,
    reminded: previous.observedReminder ? true : null,
  };
  return {
    observedSessions: [session, ...observedSessions].slice(0, 100),
    observedReminder,
  };
}

export function useLiveData() {
  const [state, setState] = useState({
    data: null,
    samples: [],
    error: '',
    observedSessions: [],
    observedReminder: false,
  });

  useEffect(() => {
    if (dashboardConfig.demoMode) return;
    const lifetime = new AbortController();
    let next;
    async function refresh() {
      try {
        const signal = AbortSignal.any([
          lifetime.signal,
          AbortSignal.timeout(8_000),
        ]);
        const data = normalize(await readDashboardData(signal));
        if (lifetime.signal.aborted) return;
        setState((previous) => {
          if (previous.data && previous.data.sampledAt > data.sampledAt) {
            return { ...previous, error: 'An older reading was ignored.' };
          }
          const samples = previous.samples.filter(
            (sample) => sample.sampledAt !== data.sampledAt,
          );
          const history =
            previous.data?.sampledAt === data.sampledAt
              ? {
                  observedSessions: previous.observedSessions,
                  observedReminder:
                    previous.observedReminder ||
                    (data.seated === true && data.reminderActive === true),
                }
              : updateObservedHistory(
                  previous,
                  data,
                  dashboardConfig.staleAfterMs,
                );
          return {
            data,
            samples: [...samples, data].slice(-12),
            error: '',
            ...history,
          };
        });
      } catch (error) {
        if (!lifetime.signal.aborted) {
          const message =
            error instanceof Error && error.name === 'Error'
              ? error.message
              : 'Could not load readings. Retrying automatically.';
          setState((previous) => ({ ...previous, error: message }));
        }
      } finally {
        if (!lifetime.signal.aborted)
          next = setTimeout(refresh, dashboardConfig.refreshMs);
      }
    }

    refresh();
    return () => {
      lifetime.abort();
      clearTimeout(next);
    };
  }, []);
  return state;
}
