// The rotary telephone of the Technical Toolkit. Each entry of data/skills.js is a hole in the dial.
// Visitors turn a hole to the metal stop, tap it, or use the keyboard, and the details open once
// the dial is back. The telephone is a picture. The holes, numbers and names are drawn on top of
// it, and every place and size below follows from the number of entries.

const LEARNING = 'Currently Learning';
const PICTURE_WIDTH = 6.9; // the telephone picture is this many units wide, and the wheel's radius is 1.985
const DIAL_SIZE = 4.2; // units, a little larger than the wheel
const STOP = 132; // degrees clockwise from the top, at the near side of the metal stop
const FIRST_HOLE = 62;
const MOST_HOLES = 10; // as on a real telephone. More entries go to another page of the dial.
const FEWEST_HOLES = 6;
const SMALLEST_RADIUS = 40; // pixels a hole needs, so that its name can be read
const TOLERANCE = 7; // degrees before the stop that still count as reaching it
const DRAG_START = 7; // pixels before a press becomes a turn
const TURN_SPEED = .34; // degrees per millisecond when the telephone dials by itself
const RETURN_SPEED = .27;

const COLOURS = { navy: '#0B1B3A', plate: '#F7F1E3', learning: '#CFE0FF', chosen: '#F3B044', accent: '#1F52D2' };
const RADIAN = Math.PI / 180;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/* ---------- Places and sizes ---------- */

// Number 1 is at the upper right and the others follow anticlockwise, up to the metal stop.
function getLayout(count) {
  const step = count > 1 ? Math.min(52, 284 / (count - .55)) : 52;
  const share = .86 * Math.sin((step / 2) * RADIAN); // a hole's radius for each unit it is away from the middle
  let distance = 1.92 / (1 + share);
  let radius = distance * share;
  if (radius > .5) {
    radius = .5;
    distance = 1.42;
  }
  const halfHole = Math.asin(radius / distance) / RADIAN;
  const getAngle = (index) => FIRST_HOLE - step * index;
  return { distance, radius, getAngle, getTurn: (index) => STOP - halfHole - getAngle(index) };
}

// As many holes as still have readable names at this size.
function getCapacity(unit) {
  for (let count = MOST_HOLES; count > FEWEST_HOLES; count--) {
    if (getLayout(count).radius * unit >= SMALLEST_RADIUS) return count;
  }
  return FEWEST_HOLES;
}

// Short words share a line, so "Git & GitHub" becomes two lines.
function splitName(name) {
  const lines = [];
  for (const word of name.split(' ')) {
    if (lines.length && `${lines.at(-1)} ${word}`.length <= 6) lines.push(`${lines.pop()} ${word}`);
    else lines.push(word);
  }
  return lines;
}

/* ---------- Drawing ---------- */

const getFont = (weight, size, family) => `${weight} ${size}px ${family}`;
const SERIF = 'Newsreader, Georgia, serif';
const SANS = '"Hanken Grotesk", system-ui, sans-serif';

// The number and name that lie still on the plate. `radius` is the hole's.
function drawEntry(context, entry, number, x, y, radius, isChosen) {
  const isLearning = entry.category === LEARNING;
  const lines = splitName(entry.name);
  const isTall = lines.length > 1;

  if (isChosen || isLearning) {
    context.fillStyle = isChosen ? COLOURS.chosen : COLOURS.learning;
    context.beginPath();
    context.arc(x, y, radius * 1.1, 0, 7);
    context.fill();
  }

  let size = radius * (lines.length > 2 ? .27 : .35);
  context.font = getFont(600, size, SANS);
  const widest = Math.max(...lines.map((line) => context.measureText(line).width));
  size *= Math.min(1, (radius * 1.52) / widest);

  context.fillStyle = COLOURS.navy;
  context.font = getFont(400, radius * (isTall ? .52 : .68), SERIF);
  context.fillText(number, x, y - radius * (lines.length > 2 ? .5 : isTall ? .42 : .27));
  context.font = getFont(600, size, SANS);
  lines.forEach((line, i) => context.fillText(line, x, y + radius * (lines.length > 2 ? -.1 : isTall ? .02 : .32) + i * size * 1.08));
  if (isLearning && lines.length < 3) {
    context.fillStyle = isChosen ? COLOURS.navy : COLOURS.accent;
    context.font = getFont(600, Math.max(radius * .21, 9.5), SANS);
    context.fillText('learning', x, y + radius * (isTall ? .7 : .64));
  }
}

// One hole of the wheel: the plate that shows through it, the shadow of its edge and its metal rim.
function drawHole(context, x, y, radius, drawPlate) {
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fillStyle = COLOURS.plate;
  context.fill();
  context.clip();
  drawPlate();
  context.fillStyle = '#0B1B3A1F';
  for (const [shift, spread] of [[.12, 1.04], [.1, 1.07]]) {
    context.beginPath();
    context.arc(x, y, radius * 2, 0, 7);
    context.arc(x + radius * shift, y + radius * shift * 1.3, radius * spread * .98, 0, 7, true);
    context.fill();
  }
  context.restore();

  const rim = context.createLinearGradient(x - radius * .7, y - radius * .7, x + radius * .7, y + radius * .7);
  rim.addColorStop(0, '#FFFFFF');
  rim.addColorStop(.35, '#A9B4C8');
  rim.addColorStop(.6, '#7E8AA2');
  rim.addColorStop(1, '#F2F5FA');
  context.strokeStyle = '#081430';
  context.lineWidth = Math.max(1, radius * .03);
  context.beginPath();
  context.arc(x, y, radius - context.lineWidth, 0, 7);
  context.stroke();
  context.strokeStyle = rim;
  context.lineWidth = Math.max(1.5, radius * .05);
  context.beginPath();
  context.arc(x, y, radius + context.lineWidth / 2, 0, 7);
  context.stroke();
}

/* ---------- The telephone ---------- */

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

// `onChoose` receives the entry, once the dial is back in its place.
export function createRotaryPhone(phone, entries, onChoose) {
  const canvas = createElement('canvas', 'phone-holes');
  canvas.setAttribute('aria-hidden', 'true');
  const holes = createElement('ol', 'phone-numbers');
  const middle = createElement('p', 'phone-middle');
  middle.setAttribute('aria-hidden', 'true');
  const stop = createElement('img', 'phone-stop');
  stop.src = 'assets/images/skills/finger-stop.webp';
  stop.alt = '';
  stop.draggable = false;
  const dial = createElement('div', 'phone-dial', canvas, holes, middle, stop);
  const keys = createElement('div', 'phone-pages');
  keys.setAttribute('role', 'group');
  keys.setAttribute('aria-label', 'Pages of the dial');
  phone.append(dial, keys);

  let capacity = 0;
  let page = 0;
  let layout = null;
  let shown = []; // the entries on this page
  let buttons = [];
  let unit = 0; // pixels
  let turn = 0; // degrees clockwise from the resting place
  let chosen = -1; // index in `entries`
  let isBusy = false; // the dial is turning by itself
  let held = null; // the hole that a finger is in
  let frame = 0;

  const getFirst = () => page * capacity;

  function draw() {
    const context = canvas.getContext('2d');
    const scale = canvas.width / DIAL_SIZE;
    const centre = canvas.width / 2;
    const radius = layout.radius * scale;
    const getPlace = (index, extra) => {
      const angle = (layout.getAngle(index) + extra) * RADIAN;
      return [centre + Math.sin(angle) * layout.distance * scale, centre - Math.cos(angle) * layout.distance * scale];
    };
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const drawPlate = () => shown.forEach((entry, i) => {
      drawEntry(context, entry, getFirst() + i + 1, ...getPlace(i, 0), radius, getFirst() + i === chosen);
    });
    shown.forEach((entry, i) => drawHole(context, ...getPlace(i, turn), radius, drawPlate));
  }

  function setTurn(value) {
    turn = value;
    dial.style.setProperty('--turn', `${turn}deg`);
    draw();
  }

  function setMiddle(...lines) {
    middle.replaceChildren(...lines.map((line) => createElement('span', '', line)));
    const longest = Math.max(...lines.map((line) => line.length));
    middle.style.setProperty('--letters', Math.max(7, longest));
  }

  const showChosen = () => (chosen < 0 ? setMiddle('Dial', 'a skill') : setMiddle(...splitName(entries[chosen].name)));

  // Moves the dial at a steady speed, as the spring in a real telephone does.
  function moveTo(target, speed, easing = (t) => t) {
    cancelAnimationFrame(frame);
    const from = turn;
    const time = Math.max(1, Math.abs(target - from) / speed);
    if (reducedMotion.matches || Math.abs(target - from) < .1) {
      setTurn(target);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let start = null;
      frame = requestAnimationFrame(function move(now) {
        start ??= now;
        const done = Math.min(1, (now - start) / time);
        setTurn(from + (target - from) * easing(done));
        if (done < 1) frame = requestAnimationFrame(move);
        else resolve();
      });
    });
  }

  function choose(index) {
    chosen = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(getFirst() + i === chosen)));
    showChosen();
    draw();
    onChoose(entries[index]);
  }

  // Lets the dial go. `index` is the hole that reached the stop, if there is one.
  async function release(index = null) {
    const picked = index === null ? null : getFirst() + index;
    isBusy = true;
    await moveTo(0, RETURN_SPEED);
    isBusy = false;
    if (picked !== null) choose(picked);
  }

  async function dialNumber(index) {
    if (isBusy) return;
    isBusy = true;
    if (!reducedMotion.matches) {
      await moveTo(layout.getTurn(index), TURN_SPEED, (t) => (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2));
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
    await release(index);
  }

  /* Turning with a finger or the mouse */

  function getPointerAngle(event) {
    const box = dial.getBoundingClientRect();
    return Math.atan2(event.clientX - box.left - box.width / 2, box.top + box.height / 2 - event.clientY) / RADIAN;
  }

  function hold(event, index) {
    if (isBusy || held || !event.isPrimary || event.button) return;
    held = { index, id: event.pointerId, x: event.clientX, y: event.clientY, angle: getPointerAngle(event), sum: 0, isTurning: false };
    buttons[index].setPointerCapture(event.pointerId);
  }

  function follow(event) {
    if (!held || event.pointerId !== held.id) return;
    const angle = getPointerAngle(event);
    held.sum += ((angle - held.angle + 540) % 360) - 180; // the short way round
    held.angle = angle;
    if (!held.isTurning && Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAG_START) return;
    held.isTurning = true;
    phone.classList.add('is-turning');
    setTurn(clamp(held.sum, 0, layout.getTurn(held.index)));
  }

  function letGo(event) {
    if (!held || event.pointerId !== held.id) return;
    const { index, isTurning } = held;
    held = null;
    phone.classList.remove('is-turning');
    if (!isTurning) return; // a tap, which arrives as a click
    buttons[index].dataset.wasTurned = '';
    setTimeout(() => { delete buttons[index]?.dataset.wasTurned; }, 60); // the click that follows a turn is not a tap
    const hasArrived = event.type === 'pointerup' && turn >= layout.getTurn(index) - TOLERANCE;
    if (!hasArrived && turn > 12) {
      setMiddle('Turn it', 'to the', 'stop');
      setTimeout(showChosen, 2200);
    }
    release(hasArrived ? index : null);
  }

  function createHole(entry, index) {
    const number = getFirst() + index + 1;
    const button = createElement('button', 'phone-hole');
    button.type = 'button';
    button.setAttribute('aria-label', `${number}, ${entry.name}${entry.category === LEARNING ? ', currently learning' : ''}`);
    button.setAttribute('aria-pressed', String(number - 1 === chosen));
    button.addEventListener('pointerdown', (event) => hold(event, index));
    button.addEventListener('pointermove', follow);
    button.addEventListener('pointerup', letGo);
    button.addEventListener('pointercancel', letGo);
    button.addEventListener('click', () => { if (!('wasTurned' in button.dataset)) dialNumber(index); });
    return button;
  }

  // The number keys work as well while the telephone has the focus, with 0 for number 10.
  phone.addEventListener('keydown', (event) => {
    if (!/^\d$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
    const index = (Number(event.key) || 10) - 1 - getFirst();
    if (!shown[index]) return;
    event.preventDefault();
    buttons[index].focus({ preventScroll: true });
    dialNumber(index);
  });

  /* Pages */

  function createKey(index) {
    const first = index * capacity + 1;
    const last = Math.min(entries.length, first + capacity - 1);
    const range = first === last ? `${first}` : `${first}–${last}`;
    const key = createElement('button', 'phone-page', range);
    key.type = 'button';
    key.setAttribute('aria-label', first === last ? `Number ${first}` : `Numbers ${first} to ${last}`);
    key.setAttribute('aria-pressed', String(index === page));
    key.addEventListener('click', () => {
      if (isBusy || index === page) return;
      page = index;
      showPage();
      [...keys.children].forEach((other, i) => other.setAttribute('aria-pressed', String(i === page)));
    });
    return key;
  }

  function showPage() {
    shown = entries.slice(getFirst(), getFirst() + capacity);
    layout = getLayout(shown.length);
    dial.style.setProperty('--hole', layout.radius);
    buttons = shown.map(createHole);
    holes.start = getFirst() + 1;
    holes.replaceChildren(...buttons.map((button, i) => {
      const angle = layout.getAngle(i) * RADIAN;
      button.style.setProperty('--x', (Math.sin(angle) * layout.distance).toFixed(4));
      button.style.setProperty('--y', (-Math.cos(angle) * layout.distance).toFixed(4));
      return createElement('li', '', button);
    }));
    setTurn(0);
  }

  function resize() {
    const width = phone.clientWidth;
    if (width < 100) return; // the styles are not there yet
    unit = width / PICTURE_WIDTH;
    const size = Math.round(DIAL_SIZE * unit * Math.min(3, devicePixelRatio || 1));
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const newCapacity = getCapacity(unit);
    if (newCapacity === capacity) {
      draw();
      return;
    }
    // Stays on the page of the chosen entry, or of the first one that was shown.
    const anchor = chosen >= 0 ? chosen : getFirst();
    cancelAnimationFrame(frame);
    isBusy = false;
    held = null;
    capacity = newCapacity;
    page = Math.floor(anchor / capacity);
    const pages = Math.ceil(entries.length / capacity);
    phone.classList.toggle('has-pages', pages > 1);
    keys.replaceChildren(...(pages > 1 ? Array.from({ length: pages }, (_, i) => createKey(i)) : []));
    showPage();
  }

  showChosen();
  new ResizeObserver(resize).observe(phone);
  resize();
  document.fonts.ready.then(() => { if (layout) draw(); });
  Promise.allSettled(['400 20px Newsreader', '600 20px "Hanken Grotesk"'].map((font) => document.fonts.load(font)))
    .then(() => { if (layout) draw(); });
}
