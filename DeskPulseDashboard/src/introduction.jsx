import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { dashboardConfig } from './dashboardData.js';
import './introduction.css';

const components = [
  {
    name: 'Seat pressure pad',
    x: 27,
    y: 68,
    description:
      'The pad senses when you sit down and starts the timer. It keeps counting even when you sit still.',
  },
  {
    name: 'Chair movement sensor',
    x: 21,
    y: 45,
    description:
      'A sensor under the desk faces the chair. It picks up shifts in your seat while the pressure pad keeps track of sitting time.',
  },
  {
    name: 'Keyboard vibration sensor',
    x: 49,
    y: 40,
    description:
      'A piezo sensor under the keyboard picks up vibrations. Every 10 seconds, the system estimates typing activity as Idle, Low or High.',
  },
  {
    name: 'Temperature and light sensors',
    x: 82,
    y: 43,
    description:
      'The desktop pod measures room temperature in °C and ambient light in lux so you can see how your workspace changes.',
  },
  {
    name: 'Break reminder LED',
    x: 61,
    y: 53,
    description:
      'An amber light on the front edge turns on when you reach your sitting limit. Standing up turns it off and ends the session.',
  },
];

function Introduction() {
  const [active, setActive] = useState(0);
  const component = components[active];

  return (
    <>
      <header className="top">
        <nav className="shell menu" aria-label="Main navigation">
          <a className="brand" href="./index.html" aria-label="DeskPulse home">
            <img
              src="./deskpulse-logo.svg"
              alt="DeskPulse"
              width="176"
              height="36"
            />
          </a>
          <a className="how-link" href="#session">
            How it works
          </a>
          <a className="nav-demo" href="./dashboard.html">
            Open dashboard
          </a>
        </nav>
      </header>
      <main>
        <section className="intro shell" aria-labelledby="intro-heading">
          <div className="copy">
            <span className="kicker">
              <span className="rule"></span> Smart Desk IoT
            </span>
            <h1 id="intro-heading">
              Meet your
              <br />
              <em>smart desk.</em>
            </h1>
            <p className="lead">
              When you’re deep in work, it’s easy to lose track of how long
              you’ve been sitting. DeskPulse keeps time for you and lights up
              when it’s time to stand.
            </p>
            <a className="primary" href="./dashboard.html">
              <svg aria-hidden="true" viewBox="0 0 20 20">
                <rect x="2.5" y="2.5" width="6" height="6" rx="1.25" />
                <rect x="11.5" y="2.5" width="6" height="6" rx="1.25" />
                <rect x="2.5" y="11.5" width="6" height="6" rx="1.25" />
                <rect x="11.5" y="11.5" width="6" height="6" rx="1.25" />
              </svg>
              Open dashboard
            </a>
            {dashboardConfig.demoMode && (
              <p className="sample-note">
                Explore a session with sample readings.
              </p>
            )}
          </div>
          <div className="exhibit" aria-labelledby="model-title">
            <div className="figure-heading">
              <h2 id="model-title">Inside the desk</h2>
              <span>Interactive model</span>
            </div>
            <div className="stage">
              <div className="model">
                <img
                  src="./desk-model.webp"
                  width="740"
                  height="620"
                  alt="DeskPulse desk with a padded chair, external keyboard and a sensor pod on the desktop."
                />
                <div
                  id="pins"
                  role="group"
                  aria-label="Explore desk components"
                >
                  {components.map((part, index) => (
                    <button
                      key={part.name}
                      type="button"
                      className="pin"
                      style={{ left: part.x + '%', top: part.y + '%' }}
                      aria-label={part.name}
                      aria-pressed={index === active}
                      title={part.name}
                      onClick={() => setActive(index)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="caption">
              <div className="component" aria-live="polite" aria-atomic="true">
                <h3 id="component-name">{component.name}</h3>
                <p id="component-description">{component.description}</p>
              </div>
              <button
                type="button"
                id="next-component"
                onClick={() =>
                  setActive((index) => (index + 1) % components.length)
                }
              >
                Next part
              </button>
            </div>
          </div>
        </section>
        <section
          className="session"
          id="session"
          aria-labelledby="session-heading"
        >
          <div className="shell">
            <h2 id="session-heading">What happens during a session?</h2>
            <div className="steps">
              <article>
                <div className="step-head">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M6 13V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v8m-11 0h12a2 2 0 0 1 2 2v2H5zm2 4v4m10-4v4" />
                  </svg>
                  <h3>Sit down</h3>
                </div>
                <p>
                  Your weight on the seat pad starts a session. Reading quietly
                  counts as seated time, too.
                </p>
              </article>
              <article>
                <div className="step-head">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M2 12h5l3-7 4 14 3-8 2 2h3" />
                  </svg>
                  <h3>Work at your desk</h3>
                </div>
                <p>
                  The ESP32 collects chair movement, keyboard vibrations, room
                  temperature and light level. The dashboard shows these
                  alongside the timer.
                </p>
              </article>
              <article>
                <div className="step-head">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M6 15c1-1 1-3 1-5a5 5 0 0 1 10 0c0 2 0 4 1 5l1 2H5zm4 5a2.3 2.3 0 0 0 4 0M12 2v1" />
                  </svg>
                  <h3>Take a break</h3>
                </div>
                <p>
                  At your chosen sitting limit, an amber light turns on. When
                  you stand, it goes out and the dashboard records your session
                  duration.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>
      <footer className="shell foot">
        <span>DeskPulse · Smart Desk IoT</span>
        <span>Sana Saleh, Nedal Shoqo &amp; Tariq Abu Alsoud</span>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Introduction />
  </StrictMode>,
);
