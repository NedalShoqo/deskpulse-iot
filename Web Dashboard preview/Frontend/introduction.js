const components = [
  {name: 'Seat pressure pad', x: 27, y: 68, description: 'The pad senses when you sit down and starts the timer. It keeps counting even when you sit still.'},
  {name: 'Chair movement sensor', x: 21, y: 45, description: 'A sensor under the desk faces the chair. It picks up shifts in your seat while the pressure pad keeps track of sitting time.'},
  {name: 'Keyboard vibration sensor', x: 49, y: 40, description: 'A piezo sensor under the keyboard picks up vibrations. Every 10 seconds, the system estimates typing activity as Idle, Low or High.'},
  {name: 'Temperature and light sensors', x: 82, y: 43, description: 'The desktop pod measures room temperature in °C and ambient light in lux so you can see how your workspace changes.'},
  {name: 'Break reminder LED', x: 61, y: 53, description: 'An amber light on the front edge turns on when you reach your sitting limit. Standing up turns it off and ends the session.'}
];

const pins = document.getElementById('pins');
const next = document.getElementById('next-component');
const title = document.getElementById('component-name');
const detail = document.getElementById('component-description');
let active = 0;

function selectComponent(index) {
  active = index;
  const part = components[index];
  title.textContent = part.name;
  detail.textContent = part.description;
  Array.from(pins.children).forEach((pin, i) => pin.setAttribute('aria-pressed', String(i === index)));
}

for (const [index, part] of components.entries()) {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'pin';
  pin.style.left = part.x + '%';
  pin.style.top = part.y + '%';
  pin.setAttribute('aria-label', part.name);
  pin.setAttribute('aria-pressed', String(index === active));
  pin.title = part.name;
  pin.addEventListener('click', () => selectComponent(index));
  pins.append(pin);
}

next.hidden = false;
next.addEventListener('click', () => selectComponent((active + 1) % components.length));
