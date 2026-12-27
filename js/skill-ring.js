// The ring of the Technical Toolkit. Every entry of data/skills.js is a circle on a ring that turns
// both ways. The one that reaches the details panel grows, turns blue and flows into the panel.
//
// Sizes follow from the width of the ring, the number of entries and the length of their names.
// The ring never gets larger than its space. When there are more entries than fit at a readable
// size, names appear and disappear on the far side while the ring turns.

const COLOURS = { ring: '#13264F', circle: '#24427F', chosen: '#2C66F5', chosenBelow: '#3169F6' };
const SMALLEST_TEXT = 12; // pixels
const DRAG_START = 7; // pixels before a press becomes a turn
const FLING = 110; // milliseconds that the ring goes on after a quick swipe
const QUICK = .0004; // entries per millisecond. A quicker swipe always reaches another entry.
const JOIN_TIME = 240; // milliseconds in which a circle flows into the panel
const PART_TIME = 110; // and lets go of it

const below = matchMedia('(max-width: 1099px)'); // the panel is under the ring, not beside it
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (value, size) => ((value % size) + size) % size;

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function createShape(tag, attributes = {}, ...children) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
  shape.append(...children);
  return shape;
}

function mixColours(from, to, t) {
  const read = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const target = read(to);
  return `rgb(${read(from).map((value, i) => Math.round(value + (target[i] - value) * t)).join(' ')})`;
}

/* ---------- Names ---------- */

// Short words share a line, so "Git & GitHub" becomes two lines.
function splitName(name) {
  const lines = [];
  for (const word of name.split(' ')) {
    if (lines.length && `${lines.at(-1)} ${word}`.length <= 6) lines.push(`${lines.pop()} ${word}`);
    else lines.push(word);
  }
  return lines;
}

// The radius that a circle needs around its name, for each pixel of the text's size.
function measureName(lines, context) {
  context.font = '600 100px "Hanken Grotesk", system-ui, sans-serif';
  return Math.max(...lines.map((line, i) => {
    const height = Math.abs(i - (lines.length - 1) / 2) * 1.12 + .35;
    return Math.hypot(context.measureText(line).width / 200, height);
  })) / .9;
}

/* ---------- Sizes ---------- */

// How many circles the ring shows, and how large they are.
function getSizes(size, count, longestName) {
  const isSmall = size < 480;
  const chosen = size * (isSmall ? .31 : size < 700 ? .255 : .234);
  const gap = isSmall ? 8 : 13;
  const band = isSmall ? 12 : size * .034; // the part of the ring around the circles
  const smallest = Math.min(chosen, Math.max(isSmall ? 84 : size < 700 ? 104 : 118, longestName * SMALLEST_TEXT * 2));
  const largest = Math.max(smallest, size * (isSmall ? .25 : size < 700 ? .213 : .195));
  const getRadius = (circle) => (size - circle - band) / 2;

  const room = Math.floor((2 * Math.PI * getRadius(smallest) - chosen - gap) / (smallest + gap)) + 1;
  // With entries out of sight, an odd number keeps both sides of the chosen one the same.
  const places = count <= room ? count : Math.max(3, room - (room % 2 ? 0 : 1));
  let circle = largest;
  for (let i = 0; i < 8 && places > 1; i++) {
    circle = clamp((2 * Math.PI * getRadius(circle) - chosen - gap * places) / (places - 1), smallest, largest);
  }
  return { size, chosen, gap, band, circle, places, isSmall, radius: getRadius(circle) };
}

/* ---------- The ring ---------- */

// `entries` are objects with a `name` and `isLearning`. `onShow` receives the number of the entry
// at the panel and how far its details have opened, from 0 to 1. `onFit` receives the number of
// circles that fit. `createPicture` makes the picture in the middle of the ring.
export function createSkillRing(ring, panel, entries, { onShow, onFit, createPicture }) {
  const count = entries.length;
  const names = entries.map(({ name }) => splitName(name));
  const context = document.createElement('canvas').getContext('2d');

  const circles = entries.map(({ name, isLearning }, index) => {
    const circle = createElement('button', `ring-circle${isLearning ? ' is-learning' : ''}`, ...names[index].map((line) => createElement('span', '', line)));
    circle.type = 'button';
    circle.setAttribute('role', 'radio');
    circle.setAttribute('aria-label', isLearning ? `${name}, currently learning` : name);
    circle.setAttribute('aria-posinset', index + 1);
    circle.setAttribute('aria-setsize', count);
    circle.addEventListener('click', () => turnTo(index));
    return circle;
  });
  const list = createElement('div', 'ring-circles', ...circles);
  list.setAttribute('role', 'radiogroup');
  list.setAttribute('aria-labelledby', ring.getAttribute('aria-labelledby'));

  const pictures = entries.map((entry, index) => createPicture(index));
  const middle = createElement('div', 'ring-middle', ...pictures);

  // Turning the ring anticlockwise brings the next entry to the panel, because it follows clockwise.
  const arrows = [[1, 'Next skill, turns the ring anticlockwise'], [-1, 'Previous skill, turns the ring clockwise']].map(([step, label]) => {
    const arrow = createElement('button', `ring-arrow${step < 0 ? ' is-clockwise' : ''}`);
    arrow.type = 'button';
    arrow.setAttribute('aria-label', label);
    arrow.append(createShape('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, createShape('path', { d: 'M4 9a9 9 0 1 1-.6 6M3 3.5v5.9h5.9' })));
    arrow.addEventListener('click', () => turnBy(step));
    arrow.hidden = count < 2;
    return arrow;
  });

  // The ground of the ring, its data squares and the bridge between the chosen circle and the panel
  const ground = createShape('circle', { fill: 'none', stroke: COLOURS.ring });
  const dimSquares = createShape('g', { fill: '#2A4378' });
  const litSquares = createShape('g', { fill: '#84AAFD' });
  const light = createShape('radialGradient', { id: 'ring-light', gradientUnits: 'userSpaceOnUse' },
    createShape('stop', { offset: 0, 'stop-color': '#FFFFFF' }), createShape('stop', { offset: 1, 'stop-color': '#000000' }));
  const lightArea = createShape('rect', { fill: 'url(#ring-light)' });
  const bridge = createShape('path');
  const drawing = createShape('svg', { class: 'ring-drawing', 'aria-hidden': 'true' },
    createShape('mask', { id: 'ring-mask', maskUnits: 'userSpaceOnUse' }, light, lightArea),
    ground, dimSquares, createShape('g', { mask: 'url(#ring-mask)' }, litSquares), bridge);
  const mask = drawing.querySelector('mask');
  ring.append(drawing, middle, list, ...arrows);

  let sizes = null;
  let edge = 0; // where the panel starts, measured from the middle of the ring
  let position = 0; // the entry at the panel. In between two entries it is a fraction.
  let goal = 0;
  let joined = 1; // how far the chosen circle has flowed into the panel
  let movement = null;
  let held = null;
  let frame = 0;
  let lastTime = 0;
  let shown = -1;

  /* Drawing */

  // The size and direction of every circle in sight. The chosen one pushes its neighbours aside.
  function getPlaces() {
    const { chosen, gap, circle, places } = sizes;
    let around = 0;
    const visible = entries.map((entry, index) => {
      let offset = wrap(index - position, count);
      if (offset > count / 2) offset -= count;
      const presence = count > places ? clamp(places / 2 + .5 - Math.abs(offset)) : 1;
      const growth = smooth(clamp(1 - Math.abs(offset)));
      return { index, offset, presence, growth, size: (circle + (chosen - circle) * growth) * presence };
    }).filter(({ presence }) => presence > 0).sort((a, b) => a.offset - b.offset);
    for (const place of visible) {
      const width = place.size + gap * place.presence;
      place.along = around + width / 2;
      around += width;
    }
    const next = visible.find(({ offset }) => offset > 0);
    const current = visible.findLast(({ offset }) => offset <= 0) ?? next;
    const start = next && next !== current ? current.along - current.offset * (next.along - current.along) : current.along;
    for (const place of visible) {
      place.angle = (below.matches ? Math.PI / 2 : Math.PI) + ((place.along - start) / around) * 2 * Math.PI;
    }
    return visible;
  }

  // The bridge widens towards the panel and meets the circle without a corner.
  function getBridge(amount) {
    const half = sizes.chosen / 2;
    const angle = (below.matches ? .87 : .8) * Math.min(1, .35 + amount * .65);
    const width = half * .95 * amount;
    const direction = below.matches ? 1 : -1;
    const from = sizes.radius + half * Math.cos(angle); // distances from the middle of the ring
    const side = half * Math.sin(angle);
    const bend = Math.abs(edge - from) * .62;
    const point = (along, across) => (below.matches ? `${across.toFixed(1)} ${along.toFixed(1)}` : `${(along * direction).toFixed(1)} ${across.toFixed(1)}`);
    const curve = (sign, isBack) => {
      const points = [
        point(edge + 1, sign * (width + bend * .55)),
        point(edge + 1, sign * width * .55),
        point(from + Math.sin(angle) * bend * .75, sign * (side - Math.cos(angle) * bend * .75)),
        point(from, sign * side),
      ];
      if (isBack) points.reverse();
      return `${points[0]}C${points.slice(1).join(' ')}`;
    };
    return `M${curve(-1)}L${curve(1, true)}Z`;
  }

  function draw() {
    const visible = getPlaces();
    const { radius, circle } = sizes;
    const chosenColour = below.matches ? COLOURS.chosenBelow : COLOURS.chosen;
    const inSight = new Map(visible.map((place) => [place.index, place]));
    circles.forEach((element, index) => {
      const place = inSight.get(index);
      element.classList.toggle('is-away', !place || place.presence < .5);
      if (!place) {
        element.style.opacity = 0;
        return;
      }
      const { angle, size, growth, presence } = place;
      element.style.transform = `translate(${(Math.cos(angle) * radius).toFixed(2)}px, ${(Math.sin(angle) * radius).toFixed(2)}px) scale(${(size / circle).toFixed(4)})`;
      element.style.opacity = presence;
      element.style.zIndex = growth > .5 ? 2 : 1;
      element.style.setProperty('--growth', growth.toFixed(3));
      element.style.backgroundColor = mixColours(entries[index].isLearning ? COLOURS.ring : COLOURS.circle, chosenColour, growth);
    });

    const turn = `rotate(${((-position / sizes.places) * 360).toFixed(3)})`;
    dimSquares.setAttribute('transform', turn);
    litSquares.setAttribute('transform', turn);

    const current = wrap(Math.round(position), count);
    const amount = joined * clamp(1 - Math.abs(position - Math.round(position)) * 8);
    bridge.setAttribute('fill', chosenColour);
    bridge.setAttribute('d', amount > .05 ? getBridge(amount) : '');
    if (current !== shown) {
      shown = current;
      pictures.forEach((picture, index) => picture.classList.toggle('is-shown', index === current));
    }
    onShow(current, amount);
  }

  /* Sizes */

  function drawSquares() {
    const { radius, circle, band, isSmall } = sizes;
    const distance = radius - circle / 2 - band / 2 - (isSmall ? 9 : 15);
    const width = isSmall ? 3.4 : 5;
    const number = Math.round((2 * Math.PI * distance) / (isSmall ? 13 : 19));
    const path = Array.from({ length: number }, (_, i) => {
      const angle = (i / number) * 2 * Math.PI;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
        const along = distance + (a * width) / 2;
        const across = (b * width) / 2;
        return `${(Math.cos(angle) * along - Math.sin(angle) * across).toFixed(2)} ${(Math.sin(angle) * along + Math.cos(angle) * across).toFixed(2)}`;
      });
      return `M${corners.join('L')}Z`;
    }).join('');
    dimSquares.replaceChildren(createShape('path', { d: path }));
    litSquares.replaceChildren(createShape('path', { d: path }));
    light.setAttribute(below.matches ? 'cy' : 'cx', below.matches ? distance : -distance);
    light.setAttribute(below.matches ? 'cx' : 'cy', 0);
    light.setAttribute('r', distance);
    return distance;
  }

  function resize() {
    const size = ring.clientWidth;
    if (size < 100) return; // the styles are not there yet
    const needs = names.map((lines) => measureName(lines, context));
    sizes = getSizes(size, count, Math.max(...needs));
    const { radius, circle, chosen, band, isSmall } = sizes;
    ring.classList.toggle('is-small', isSmall);
    ring.style.setProperty('--circle', `${circle}px`);
    circles.forEach((element, index) => {
      element.style.fontSize = `${Math.min(circle * (isSmall ? .165 : .15), circle / 2 / needs[index]).toFixed(2)}px`;
    });

    const half = size / 2;
    drawing.setAttribute('viewBox', `${-half} ${-half} ${size} ${size}`);
    for (const area of [mask, lightArea]) {
      for (const [name, value] of [['x', -half], ['y', -half], ['width', size], ['height', size]]) area.setAttribute(name, value);
    }
    ground.setAttribute('r', radius);
    ground.setAttribute('stroke-width', circle + band);
    const inside = drawSquares() - (isSmall ? 9 : 15);

    // Beside the panel the arrows are inside the ring. Above it they stand left and right of the bridge.
    const arrow = arrows[0].offsetWidth || 50;
    let pictureSize = inside * 1.72;
    let lift = 0;
    let places;
    if (below.matches) {
      const end = radius + chosen / 2 + (isSmall ? 34 : 44); // the top of the panel
      ring.style.marginBottom = `${end - half}px`;
      places = [-1, 1].map((side) => [side * (half - arrow / 2 - (isSmall ? 8 : 0)), end - arrow / 2 - (isSmall ? 26 : 32)]);
    } else {
      ring.style.marginBottom = '';
      // The picture makes room for the arrows, which stay clear of the data squares.
      const reach = Math.sqrt((inside - 2 - arrow / 2) ** 2 - (arrow / 2 + 7) ** 2) - arrow / 2 - 14;
      const pictureHalf = Math.min(size * .197, inside * .75, (inside + reach) / 2);
      pictureSize = pictureHalf * 2;
      lift = Math.max(Math.min(size * .045, inside - pictureHalf), pictureHalf - reach);
      places = [-1, 1].map((side) => [side * (arrow / 2 + 7), pictureSize / 2 - lift + arrow / 2 + 14]);
    }
    middle.style.setProperty('--size', `${pictureSize}px`);
    middle.style.top = `${half - lift}px`;
    arrows.forEach((element, i) => {
      element.style.left = `${half + places[i][0]}px`;
      element.style.top = `${half + places[i][1]}px`;
    });

    const box = ring.getBoundingClientRect();
    const panelBox = panel.getBoundingClientRect();
    edge = below.matches ? panelBox.top - box.top - half : box.left + half - panelBox.right;
    onFit(sizes.places);
    draw();
  }

  /* Movement */

  function run() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(step);
  }

  function step(now) {
    frame = 0;
    const time = Math.max(0, now - lastTime);
    lastTime = now;
    if (movement) {
      movement.done = Math.min(1, movement.done + time / movement.time);
      position = movement.from + (goal - movement.from) * movement.easing(movement.done);
      if (movement.done === 1) {
        movement = null;
        goal = wrap(goal, count);
        position = goal;
      }
    }
    const isResting = !movement && !held?.isTurning;
    joined = clamp(joined + (isResting ? time / JOIN_TIME : -time / PART_TIME));
    panel.setAttribute('aria-busy', String(!isResting));
    draw();
    if (movement || joined !== (isResting ? 1 : 0)) run();
  }

  // Turns to `target`, which can lie more than one round away from the entry's own number.
  function moveTo(target, isAfterDrag = false) {
    goal = target;
    const chosen = wrap(goal, count);
    circles.forEach((circle, index) => {
      circle.setAttribute('aria-checked', String(index === chosen));
      circle.tabIndex = index === chosen ? 0 : -1;
    });
    const distance = Math.abs(goal - position);
    if (reducedMotion.matches || !sizes) {
      movement = null;
      goal = chosen;
      position = chosen;
      joined = 1;
      panel.setAttribute('aria-busy', 'false');
      if (sizes) draw();
      return;
    }
    movement = distance < .001 && !isAfterDrag ? null : {
      from: position,
      done: 0,
      time: isAfterDrag ? 220 + 160 * distance : Math.min(1100, 420 + 130 * distance),
      easing: isAfterDrag ? (t) => 1 - (1 - t) ** 3 : (t) => (t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3),
    };
    run();
  }

  const turnBy = (steps) => moveTo(Math.round(goal) + steps);

  function turnTo(index) {
    let steps = wrap(index - Math.round(goal), count);
    if (steps > count / 2) steps -= count; // the short way round
    if (steps) turnBy(steps);
  }

  list.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const actions = {
      ArrowRight: () => turnBy(1), ArrowDown: () => turnBy(1), ArrowLeft: () => turnBy(-1), ArrowUp: () => turnBy(-1),
      Home: () => turnTo(0), End: () => turnTo(count - 1),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
    circles[wrap(goal, count)].focus({ preventScroll: true });
  });

  /* Dragging. A finger turns the ring with a sideways swipe, and up and down still scrolls the page. */

  function getAngle(event) {
    const box = ring.getBoundingClientRect();
    return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
  }

  ring.addEventListener('pointerdown', (event) => {
    if (held || !event.isPrimary || event.button || count < 2 || event.target.closest('.ring-arrow')) return;
    const box = ring.getBoundingClientRect();
    // The lower half goes left when the ring turns clockwise, and the upper half goes right.
    const side = event.clientY > box.top + box.height / 2 ? -1 : 1;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, angle: getAngle(event), side, start: Math.round(position), time: event.timeStamp, speed: 0, isTurning: false };
  });

  addEventListener('pointermove', (event) => {
    if (!held || event.pointerId !== held.id) return;
    if (!held.isTurning) {
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAG_START) return;
      held.isTurning = true;
      held.angle = getAngle(event);
      held.lastX = event.clientX;
      held.time = event.timeStamp;
      movement = null;
      ring.setPointerCapture(event.pointerId);
      ring.classList.add('is-turning');
    }
    const angle = getAngle(event);
    const turned = event.pointerType === 'touch'
      ? (held.side * (event.clientX - held.lastX)) / sizes.radius
      : wrap(angle - held.angle + Math.PI, 2 * Math.PI) - Math.PI;
    const steps = (-turned * sizes.places) / (2 * Math.PI);
    position += steps;
    held.speed = held.speed * .5 + (steps / Math.max(1, event.timeStamp - held.time)) * .5;
    held.angle = angle;
    held.lastX = event.clientX;
    held.time = event.timeStamp;
    run();
  });

  function letGo(event) {
    if (!held || event.pointerId !== held.id) return;
    const { isTurning, speed, time, start } = held;
    held = null;
    if (!isTurning) return; // a tap, which arrives as a click
    ring.classList.remove('is-turning');
    ring.dataset.wasTurned = '';
    setTimeout(() => { delete ring.dataset.wasTurned; }, 60); // the click that follows a drag is not a tap
    const isQuick = event.type === 'pointerup' && event.timeStamp - time < 60;
    let target = Math.round(position + (isQuick ? clamp(speed * FLING, -2, 2) : 0));
    if (isQuick && target === start && Math.abs(speed) > QUICK) target += Math.sign(speed);
    moveTo(target, true);
  }
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  ring.addEventListener('click', (event) => {
    if ('wasTurned' in ring.dataset) event.stopPropagation();
  }, true);
  ring.addEventListener('dragstart', (event) => event.preventDefault());

  moveTo(0);
  const observer = new ResizeObserver(resize);
  observer.observe(ring);
  observer.observe(panel);
  below.addEventListener('change', resize);
  resize();
  document.fonts.load('600 20px "Hanken Grotesk"').then(resize, () => {});
}
