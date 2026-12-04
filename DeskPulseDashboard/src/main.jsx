import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { dashboardConfig } from './dashboardData.js';
import { demoSnapshot, demoTrend, initialDemo } from './demoData.js';
import { sensors, sittingDuration, useLiveData } from './telemetry.js';
import './dashboard.css';

const { demoMode, refreshMs, staleAfterMs } = dashboardConfig;
const asset = (name) => import.meta.env.BASE_URL + name;
const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

function clock(seconds) {
  if (seconds == null) return '—';
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const parts = [Math.floor(whole / 60) % 60, whole % 60];
  return (
    (hours ? hours + ':' : '') +
    parts.map((part) => String(part).padStart(2, '0')).join(':')
  );
}

function Reminder({ data, seconds }) {
  const limit = data?.breakLimitMinutes;
  const target = limit == null ? null : limit * 60;
  const progress =
    target && seconds != null
      ? Math.min(100, Math.floor((100 * seconds) / target))
      : null;
  const limitReached = data?.seated === true && progress === 100;
  const due = data?.reminderActive === true || limitReached;
  const counting = data?.seated === true && progress != null;
  const title = due
    ? limitReached && data?.reminderActive === false
      ? 'Sitting limit reached'
      : 'Break due'
    : counting
      ? Math.max(0, Math.ceil((target - seconds) / 60))
      : data?.seated === false
        ? 'Paused'
        : '—';
  return (
    <article className={'reminder' + (due ? ' due' : '')}>
      <div className="remHead">
        <h2>Break reminder</h2>
        <span aria-hidden="true">◷</span>
      </div>
      <div className="remMain">
        <strong>{title}</strong>
        {counting && !due && <small> min</small>}
        <p>
          {due
            ? 'Time to stand up.'
            : counting
              ? 'until the sitting limit'
              : data?.seated === false
                ? 'Starts when you sit down'
                : 'Waiting for session data'}
        </p>
        {data?.reminderActive != null && (
          <p>Device LED · {data.reminderActive ? 'On' : 'Off'}</p>
        )}
      </div>
      <div className="remFoot">
        <progress
          aria-label="Sitting limit progress"
          max={100}
          value={progress ?? 0}
        ></progress>
        <div className="progressText">
          <span>
            {limit == null ? 'Limit unavailable' : limit + ' min limit'}
          </span>
          <span>{progress == null ? '—' : progress + '%'}</span>
        </div>
      </div>
    </article>
  );
}

function Trend({ samples, sensor }) {
  const values = samples.map((sample) => sample[sensor.key]);
  const numbers = values.filter((value) => value != null).map(Number);
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const spread = Math.max(max - min, sensor.style === 'temperature' ? 0.6 : 1);
  if (numbers.length < 2)
    return <p className="trendEmpty">Collecting samples</p>;

  let previousPresent = false;
  const path = values
    .map((value, index) => {
      const command = previousPresent ? 'L' : 'M';
      previousPresent = value != null;
      if (!previousPresent) return '';
      const x = 4 + (182 * index) / (values.length - 1);
      const y = 15 - (19 * (Number(value) - (min + max) / 2)) / spread;
      return command + x + ' ' + y;
    })
    .join(' ');
  return (
    <svg
      className="chart"
      viewBox="0 0 190 30"
      preserveAspectRatio="none"
      role="img"
      aria-label={sensor.title + ' over recent samples'}
    >
      <path d="M0 28H190" stroke="currentColor" opacity=".2" />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      {values.map((value, index) =>
        value == null ? null : (
          <circle
            key={index}
            cx={4 + (182 * index) / (values.length - 1)}
            cy={15 - (19 * (Number(value) - (min + max) / 2)) / spread}
            r="1.5"
            fill="currentColor"
          />
        ),
      )}
    </svg>
  );
}

function SensorCard({ sensor, data, samples }) {
  const reading = data?.[sensor.key];
  let value = '—';
  let detail = 'No reading available';
  if (reading != null) {
    switch (sensor.key) {
      case 'movementDetected':
        value = reading ? 'Detected' : 'Still';
        detail = reading ? 'Motion near the chair' : 'No movement detected';
        break;
      case 'typingVibrations':
        value = reading >= 6 ? 'High' : reading >= 2 ? 'Low' : 'Idle';
        detail =
          reading +
          (reading === 1 ? ' vibration' : ' vibrations') +
          ' in 10 seconds';
        break;
      default:
        value = reading.toLocaleString(undefined, { maximumFractionDigits: 1 });
        detail =
          sensor.unit === '°C' ? 'Room temperature' : 'Light at the desk';
    }
  }
  return (
    <article className={'card ' + sensor.style}>
      <div className="cardHead">
        <span className="iconTile" aria-hidden="true">
          {sensor.icon}
        </span>
        <h3>{sensor.title}</h3>
      </div>
      <div className="valueLine">
        <strong className="value">{value}</strong>
        {reading != null && <span className="unit">{sensor.unit}</span>}
      </div>
      <p>{detail}</p>
      <Trend samples={samples} sensor={sensor} />
    </article>
  );
}

function History({ sessions, estimated, expanded, openHistory }) {
  const [filter, setFilter] = useState('all');
  const rows = expanded
    ? sessions.filter(
        (row) => filter === 'all' || row.reminded === (filter === 'fired'),
      )
    : sessions.slice(0, 3);
  return (
    <section className="group tableBox" aria-labelledby="history-title">
      <div className="tableTop">
        <div>
          <h2 id="history-title">
            {expanded ? 'Session history' : 'Recent sessions'}
          </h2>
          {estimated && (
            <p className="historySummary">
              Estimated from readings received while this page is open.
            </p>
          )}
        </div>
        {expanded ? (
          <label className="filterLabel">
            Show{' '}
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All sessions</option>
              <option value="fired">Reminded</option>
              <option value="none">Within limit</option>
            </select>
          </label>
        ) : (
          <button className="link" onClick={openHistory}>
            View history
          </button>
        )}
      </div>
      {rows.length ? (
        <div
          className="tableScroll"
          tabIndex={0}
          role="region"
          aria-label="Session history table"
        >
          <table>
            <thead>
              <tr>
                {['Date', 'Start', 'End', 'Seated time', 'Break reminder'].map(
                  (label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.start + '-' + i}>
                  <td>{dayFormat.format(row.start)}</td>
                  <td>{timeFormat.format(row.start)}</td>
                  <td>{timeFormat.format(row.end)}</td>
                  <td>{clock((row.end - row.start) / 1000)}</td>
                  <td>
                    {row.reminded == null
                      ? 'Unknown'
                      : row.reminded
                        ? 'Reminded'
                        : 'Within limit'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          {sessions.length
            ? 'No sessions match this filter.'
            : 'No completed sessions available.'}
        </p>
      )}
    </section>
  );
}

function DemoControls({ dialog, demo, update, skip, due }) {
  return (
    <dialog ref={dialog} aria-labelledby="controls-title">
      <div className="dialogBody">
        <div className="panelHead">
          <h2 id="controls-title">Demo controls</h2>
          <button
            aria-label="Close controls"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
        </div>
        <p className="intro">
          Change a sample reading or fast-forward the sitting timer.
        </p>
        <div className="control">
          <label htmlFor="typing">Typing activity</label>
          <select
            id="typing"
            value={demo.typingVibrations}
            onChange={(e) => update('typingVibrations', Number(e.target.value))}
          >
            <option value={0}>Quiet reading</option>
            <option value={1}>Single desk bump</option>
            <option value={3}>Slow typing</option>
            <option value={6}>Fast typing</option>
          </select>
        </div>
        <div className="control">
          <label htmlFor="movement">Chair movement</label>
          <select
            id="movement"
            value={String(demo.movementDetected)}
            onChange={(e) =>
              update('movementDetected', e.target.value === 'true')
            }
          >
            <option value="true">Detected</option>
            <option value="false">Still</option>
          </select>
        </div>
        {[
          ['temperatureC', 'Room temperature', 15, 35, 0.1, '°C'],
          ['lightLux', 'Ambient light', 0, 1000, 5, 'lux'],
        ].map(([key, label, min, max, step, unit]) => (
          <div className="control" key={key}>
            <div className="row">
              <label htmlFor={key}>{label}</label>
              <output htmlFor={key}>
                {demo[key]} {unit}
              </output>
            </div>
            <input
              id={key}
              type="range"
              min={min}
              max={max}
              step={step}
              value={demo[key]}
              onChange={(e) => update(key, Number(e.target.value))}
            />
          </div>
        ))}
        <div className="control">
          <label htmlFor="limit">Break reminder limit</label>
          <select
            id="limit"
            value={demo.breakLimitMinutes}
            onChange={(e) =>
              update('breakLimitMinutes', Number(e.target.value))
            }
          >
            {[30, 45, 60].map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes
              </option>
            ))}
          </select>
        </div>
        <div className="dialogFoot">
          <button
            className="btn"
            disabled={demo.start === null || due}
            onClick={skip}
          >
            Simulate break due
          </button>
          <button className="btn dark" onClick={() => dialog.current.close()}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

function App() {
  const live = useLiveData();
  const [now, setNow] = useState(Date.now);
  const [demo, setDemo] = useState(initialDemo);
  const [demoSamples, setDemoSamples] = useState(demoTrend);
  const [view, setView] = useState('overview');
  const dialog = useRef(null);
  const data = demoMode ? demoSnapshot(demo, now) : live.data;
  const stale = !demoMode && data && now - data.sampledAt > staleAfterMs;
  const seconds = sittingDuration(data, now, staleAfterMs);
  const due =
    demo.start !== null && now - demo.start >= demo.breakLimitMinutes * 60_000;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!demoMode) return;
    const id = setInterval(() => {
      setDemoSamples((previous) => [
        ...previous.slice(-11),
        demoSnapshot(demo, Date.now()),
      ]);
    }, 10_000);
    return () => clearInterval(id);
  }, [demo]);

  function toggleSeat() {
    const time = Date.now();
    setNow(time);
    setDemo((current) => {
      if (current.start === null) return { ...current, start: time };
      const reminded =
        current.reminded ||
        time - current.start >= current.breakLimitMinutes * 60_000;
      return {
        ...current,
        start: null,
        reminded: false,
        sessions: [
          { start: current.start, end: time, reminded },
          ...current.sessions,
        ],
      };
    });
  }

  function updateDemo(key, value) {
    setDemo((current) => ({
      ...current,
      [key]: value,
      reminded: current.reminded || due,
    }));
  }

  function skip() {
    const time = Date.now();
    setNow(time);
    setDemo((current) => ({
      ...current,
      start: time - current.breakLimitMinutes * 60_000,
      reminded: true,
    }));
  }

  const status = demoMode
    ? 'Sample data'
    : live.error
      ? 'Connection issue'
      : stale
        ? 'Stale data'
        : data
          ? 'Live data'
          : 'Connecting';
  const samples = demoMode ? [...demoSamples.slice(0, -1), data] : live.samples;

  return (
    <>
      <header className="top">
        <div className="bar shell">
          <a className="brand" href="./index.html" aria-label="DeskPulse home">
            <img src={asset('deskpulse-logo.svg')} alt="DeskPulse" />
          </a>
          <nav className="nav" aria-label="Dashboard">
            {['overview', 'history', 'about'].map((page) => (
              <button
                key={page}
                className={view === page ? 'active' : ''}
                aria-current={view === page ? 'page' : undefined}
                onClick={() => setView(page)}
              >
                {page[0].toUpperCase() + page.slice(1)}
              </button>
            ))}
          </nav>
          <span className="sample" role="status">
            <i aria-hidden="true" />
            {status}
          </span>
        </div>
      </header>
      <main className="shell">
        <div className="heading">
          <div>
            <h1>
              {
                {
                  overview: 'Desk overview',
                  history: 'Session history',
                  about: 'Meet your smart desk',
                }[view]
              }
            </h1>
            <p className="dateline">
              {!demoMode && data
                ? 'Last reading · ' +
                  dayFormat.format(data.sampledAt) +
                  ' · ' +
                  timeFormat.format(data.sampledAt)
                : dayFormat.format(now)}
            </p>
          </div>
          {demoMode && view === 'overview' && (
            <button
              className="btn headAction"
              onClick={() => dialog.current.showModal()}
            >
              Demo controls
            </button>
          )}
        </div>
        {(live.error || stale) && (
          <p className="notice" role="status">
            {live.error || 'The latest reading is older than expected.'}{' '}
            {data && 'Showing the last available snapshot.'}
          </p>
        )}
        {view === 'overview' && (
          <>
            <section className="summary" aria-label="Current sitting session">
              <article className="hero">
                <img src={asset('session-desk.webp')} alt="" />
                <div className="heroHead">
                  <h2>Current session</h2>
                  <span className="status">
                    <i />
                    {data?.seated == null
                      ? 'Unknown'
                      : data.seated
                        ? 'Seated'
                        : 'Away'}
                  </span>
                </div>
                <div className="heroMetric">
                  <div className="time">{clock(seconds)}</div>
                  <p className="metricLabel">Sitting duration</p>
                </div>
                {demoMode && (
                  <button className="btn heroButton" onClick={toggleSeat}>
                    {data.seated ? 'Simulate standing' : 'Simulate sitting'}
                  </button>
                )}
              </article>
              <Reminder data={data} seconds={seconds} />
            </section>
            <section className="group" aria-labelledby="sensor-title">
              <div className="subHead">
                <h2 id="sensor-title">Sensor readings</h2>
                <span className="secondary">
                  {demoMode
                    ? '10-second samples'
                    : 'Polls every ' + refreshMs / 1000 + ' s'}
                </span>
              </div>
              <div className="cards">
                {sensors.map((sensor) => (
                  <SensorCard
                    key={sensor.key}
                    sensor={sensor}
                    data={data}
                    samples={samples}
                  />
                ))}
              </div>
            </section>
          </>
        )}
        {view !== 'about' && (
          <History
            sessions={data?.sessions ?? live.observedSessions}
            estimated={!demoMode && data != null && data.sessions == null}
            expanded={view === 'history'}
            openHistory={() => setView('history')}
          />
        )}
        {view === 'about' && (
          <section className="about card">
            <div>
              <h2>How DeskPulse works</h2>
              <p>
                The seat pressure sensor starts a session when you sit. The
                ESP32 keeps timing while you read or work, even when you sit
                still.
              </p>
              <p>
                Chair movement, keyboard vibrations, room temperature and
                ambient light appear alongside the timer. The break reminder
                activates at the sitting limit.
              </p>
            </div>
            <img
              src={asset('desk-model.webp')}
              alt="DeskPulse desk model with seat pad, keyboard and sensor pod"
            />
          </section>
        )}
        <footer className="foot">
          <span>DeskPulse · Smart Desk IoT</span>
          <span>Sana Saleh, Nedal Shoqo &amp; Tariq Abu Alsoud</span>
        </footer>
      </main>
      {demoMode && (
        <DemoControls
          dialog={dialog}
          demo={demo}
          update={updateDemo}
          skip={skip}
          due={due}
        />
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
