// Boxed menu: travelling squares, hover squares, liquid selection and the floating version.

const CELL = 8; // spacing of the hover squares, in pixels
const LIGHT_BOX_COLOURS = ['#D8E5FD', '#B2CBFE', '#84AAFD', '#5486FA', '#2C66F5'];
const DARK_BOX_COLOURS = ['#F6F8FC', '#D8E5FD', '#B2CBFE', '#84AAFD', '#5486FA'];

const FIRST_TRIP_DELAY = 2900; // the hero squares have settled by then
const REPEAT_DELAY = 13000;
const TRIPS = 2;
const TRAVELLER_SIZES = [10, 7, 5]; // the square and its short trail

const FILL_TIME = 720;
const DRAIN_TIME = 480;
const STREAM_TIME = 260;
const STREAM_STEP = 55; // delay between one box and the next when the liquid passes through

const MOVE_TIME = 720; // between the original and floating menus
const MOVE_EASING = 'cubic-bezier(.45, .05, .15, 1)';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 699px)');

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const easeOut = (t) => 1 - (1 - t) ** 4;
const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/* ---------- Hover: squares fall in and settle, like a small hero grid ---------- */

function createBoxSquares(width, height, boxIndex) {
  // The same seed always gives a box the same pattern.
  let state = 11 + boxIndex * 97;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  const squares = [];
  const columns = Math.floor(width / CELL);
  for (let column = 0; column < columns; column++) {
    const t = clamp((column / (columns - 1) - .5) / .5);
    const rows = 1 + Math.round(5 * t * t * (3 - 2 * t) * Math.min(1, height / 64)); // taller on the right

    for (let row = 0; row < rows; row++) {
      const level = rows < 2 ? 0 : row / (rows - 1);
      if (row && random() < level * .45) continue;

      const shade = boxIndex ? random() : ((column * 7 + row * 3) % 10) / 10;
      squares.push({
        x: width - (columns - column) * CELL + 1,
        y: height - (row + 1) * CELL + 1,
        size: 6.5 - level * 2.5,
        light: LIGHT_BOX_COLOURS[Math.min(4, Math.round(level * 3 + shade))],
        dark: DARK_BOX_COLOURS[Math.round(level * 4)],
        delay: random() * .45,
        fromX: (random() - .3) * 46,
        fromY: -(20 + random() * 50),
      });
    }
  }
  return squares;
}

function addHoverSquares(box, index, onUse) {
  const canvas = document.createElement('canvas');
  canvas.className = 'menu-squares';
  canvas.setAttribute('aria-hidden', 'true');
  box.prepend(canvas);

  const context = canvas.getContext('2d');
  let squares = [];
  let progress = 0;
  let target = 0;
  let lastTime = 0;
  let frame = 0;
  let isHovered = false;
  let isFocused = false;

  function draw(now) {
    const elapsed = Math.min(50, now - lastTime);
    lastTime = now;
    frame = 0;
    progress = reducedMotion.matches ? target : clamp(progress + (target ? elapsed / 560 : -elapsed / 320));

    const isDark = box.classList.contains('is-selected');
    context.clearRect(0, 0, box.clientWidth, box.clientHeight);
    for (const square of squares) {
      const settled = easeOut(clamp((progress - square.delay) / .55));
      if (!settled) continue;
      context.globalAlpha = settled;
      context.fillStyle = isDark ? square.dark : square.light;
      context.fillRect(square.x + square.fromX * (1 - settled), square.y + square.fromY * (1 - settled), square.size, square.size);
    }
    if (progress !== target) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function update() {
    target = isHovered || isFocused ? 1 : 0;
    if (target) onUse();
    lastTime = performance.now();
    requestDraw();
  }

  box.addEventListener('pointerenter', () => { isHovered = true; update(); });
  box.addEventListener('pointerleave', () => { isHovered = false; update(); });
  box.addEventListener('focus', () => { isFocused = box.matches(':focus-visible'); update(); });
  box.addEventListener('blur', () => { isFocused = false; update(); });

  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = box.clientWidth * ratio;
    canvas.height = box.clientHeight * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    squares = createBoxSquares(box.clientWidth, box.clientHeight, index);
    requestDraw();
  }).observe(box);

  // After the liquid has washed over the squares, a hovered box lets them settle again.
  return function restart() {
    progress = 0;
    lastTime = performance.now();
    requestDraw();
  };
}

/* ---------- One blue square visits each box in turn ---------- */

function createTraveller(area, boxes, isReady) {
  const slots = boxes.map((box) => {
    const slot = document.createElement('span');
    slot.className = 'menu-slot';
    box.append(slot);
    return slot;
  });

  const travellers = TRAVELLER_SIZES.map((size) => {
    const square = document.createElement('span');
    square.className = 'menu-traveller';
    square.setAttribute('aria-hidden', 'true');
    square.style.cssText = `width: ${size}px; height: ${size}px; margin: ${-size / 2}px`;
    area.append(square);
    return square;
  });

  let trip = 0; // changes whenever a trip starts or stops, so an older trip knows to end
  let timer = 0;

  function getPosition(slot) {
    const slotBox = slot.getBoundingClientRect();
    const areaBox = area.getBoundingClientRect();
    return { x: slotBox.left - areaBox.left + 4, y: slotBox.top - areaBox.top + 4 };
  }

  function hop(from, to, isFirst) {
    const arc = !isFirst && Math.abs(from.y - to.y) < 4 ? 24 : 0;
    const keyframes = Array.from({ length: 13 }, (_, step) => {
      const t = step / 12;
      const moved = isFirst ? t * t : easeInOut(t);
      const x = from.x + (to.x - from.x) * moved;
      const y = from.y + (to.y - from.y) * moved - arc * 4 * t * (1 - t);
      return {
        transform: `translate(${x}px, ${y}px) rotate(${moved * 90}deg)`,
        opacity: isFirst ? Math.min(1, t * 3) : 1,
      };
    });
    const animations = travellers.map((square, i) => (
      square.animate(keyframes, { duration: isFirst ? 620 : 380, delay: i * 45, fill: 'both' })
    ));
    return animations[0].finished;
  }

  async function travel() {
    const thisTrip = ++trip;
    let from = null;

    for (const [i, slot] of slots.entries()) {
      const to = getPosition(slot);
      try {
        await hop(from ?? { x: to.x - 60, y: to.y - 150 }, to, !from); // the first hop falls from the hero
      } catch {
        return; // cancelled by stop()
      }
      if (thisTrip !== trip) return;

      slot.classList.add('is-filled');
      boxes[i].classList.remove('is-arriving');
      void boxes[i].offsetWidth; // lets the glow play again on the second trip
      boxes[i].classList.add('is-arriving');
      setTimeout(() => boxes[i].classList.remove('is-arriving'), 700);

      await pause(70);
      if (thisTrip !== trip) return;
      from = to;
    }
    travellers.forEach((square) => square.animate({ opacity: [1, 0] }, { duration: 250, fill: 'both' }));
  }

  // Ends the current trip. A later one can still start.
  function interrupt() {
    trip++;
    travellers.forEach((square) => square.getAnimations().forEach((animation) => animation.cancel()));
    slots.forEach((slot) => slot.classList.add('is-filled'));
  }

  function stop() {
    clearTimeout(timer);
    interrupt();
  }

  function start() {
    stop();
    if (reducedMotion.matches) return;
    slots.forEach((slot) => slot.classList.remove('is-filled'));

    let tripsLeft = TRIPS;
    const next = () => {
      const position = area.getBoundingClientRect();
      const isOnScreen = position.bottom > 0 && position.top < innerHeight;
      if (document.hidden || !isOnScreen || !isReady()) {
        timer = setTimeout(next, 600);
        return;
      }
      tripsLeft--;
      travel();
      if (tripsLeft) timer = setTimeout(next, REPEAT_DELAY);
    };
    timer = setTimeout(next, FIRST_TRIP_DELAY);
  }

  return { start, stop, interrupt };
}

/* ---------- Liquid selection ---------- */

// A point on the edge of a rounded box centred on 0, 0. `half` is half its width, half its
// height and its corner radius. `position` runs clockwise from 0 to 1, from the middle of the top.
function getEdgePoint(position, [halfWidth, halfHeight, radius]) {
  const x = halfWidth - radius;
  const y = halfHeight - radius;
  const corner = (Math.PI / 2) * radius;
  // Straight pieces have a length and a direction, corners also have a centre and a start angle.
  const pieces = [
    { length: x, from: [0, -halfHeight], step: [1, 0] },
    { length: corner, centre: [x, -y], angle: -Math.PI / 2 },
    { length: 2 * y, from: [halfWidth, -y], step: [0, 1] },
    { length: corner, centre: [x, y], angle: 0 },
    { length: 2 * x, from: [x, halfHeight], step: [-1, 0] },
    { length: corner, centre: [-x, y], angle: Math.PI / 2 },
    { length: 2 * y, from: [-halfWidth, y], step: [0, -1] },
    { length: corner, centre: [-x, -y], angle: Math.PI },
    { length: x, from: [-x, -halfHeight], step: [1, 0] },
  ];
  let distance = position * (4 * x + 4 * y + 4 * corner);
  let piece = pieces[0];
  for (piece of pieces) {
    if (distance <= piece.length) break;
    distance -= piece.length;
  }
  if (piece.from) return [piece.from[0] + piece.step[0] * distance, piece.from[1] + piece.step[1] * distance];
  const angle = piece.angle + distance / (radius || 1);
  return [piece.centre[0] + Math.cos(angle) * radius, piece.centre[1] + Math.sin(angle) * radius];
}

// The edge position of `box` that faces `other`, where the liquid enters or leaves.
function getGate(box, other) {
  const { left, top, width, height } = box;
  const x = other.left + other.width / 2 - (left + width / 2);
  const y = other.top + other.height / 2 - (top + height / 2);
  if (Math.abs(x) * height < Math.abs(y) * width) return y > 0 ? .5 : 0;
  // Through a side, a little below the middle, as if the liquid runs along the bottom.
  const side = (width / 2 + height * .68) / (2 * (width + height));
  return x > 0 ? side : 1 - side;
}

// Joins points with one smooth, closed curve.
function getSmoothPath(points) {
  const middle = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  const last = points.at(-1);
  let path = `M${middle(last, points[0])}`;
  points.forEach((point, i) => {
    path += `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${middle(point, points[(i + 1) % points.length])}`;
  });
  return `${path}Z`;
}

// The liquid fills everything except a bubble of air around the label.
// It first runs around the edge from the gate, so the bubble becomes a rounded pill.
// The bubble then drifts away from the gate, gets rounder and closes.
export function getWrapPath(width, height, amount, gate, time) {
  const POINTS = 72;
  const close = clamp((amount - .5) / .5);
  const drift = [-Math.sin(gate * Math.PI * 2), Math.cos(gate * Math.PI * 2)];
  const middleX = width / 2 + drift[0] * width * .16 * smoothstep(0, 1, close);
  const middleY = height / 2 + drift[1] * height * .06 * smoothstep(0, 1, close);

  const box = [width / 2 + 4, height / 2 + 4, 12]; // just outside, so an empty box is completely clear
  const pillHeight = height * .36 * (1 - close ** 2.4);
  const pillLength = (width / 2 - height * .5) * (1 - smoothstep(0, .92, close));
  const pill = [pillHeight + Math.max(0, pillLength), pillHeight, pillHeight];

  const bubble = Array.from({ length: POINTS }, (_, i) => {
    const position = i / POINTS;
    const gap = Math.abs(position - gate);
    const distance = Math.min(gap, 1 - gap) * 2; // 0 at the gate, 1 on the far side
    const wrapped = smoothstep(0, .3, amount - .32 * distance);
    const wobble = 1 + .07 * Math.sin(position * Math.PI * 4 + time / 120) * wrapped;
    const outer = getEdgePoint(position, box);
    const inner = getEdgePoint(position, pill);
    return [
      width / 2 + outer[0] + (middleX - width / 2 + inner[0] - outer[0]) * wrapped,
      height / 2 + outer[1] + (middleY - height / 2 + inner[1] * wobble - outer[1]) * wrapped,
    ];
  });
  return `M-9 -9H${width + 9}V${height + 9}H-9Z${getSmoothPath(bubble)}`;
}

// A low wave that runs along the bottom of a box the liquid only passes through.
function getStreamPath(width, height, progress, direction) {
  const centre = width * (direction > 0 ? -.6 + 2.2 * progress : 1.6 - 2.2 * progress);
  let path = `M-9 ${height + 9}`;
  for (let i = 0; i <= 20; i++) {
    const x = (width * i) / 20;
    const wave = Math.exp(-(((x - centre) / (width * .34)) ** 2));
    path += `L${x.toFixed(1)} ${(height + 2 - height * .26 * wave).toFixed(1)}`;
  }
  return `${path}L${width + 9} ${height + 9}Z`;
}

function createLiquid(boxes, onFilled) {
  const items = boxes.map((box) => {
    const layer = document.createElement('span');
    layer.className = 'menu-liquid';
    layer.dataset.label = box.textContent;
    layer.setAttribute('aria-hidden', 'true');
    box.append(layer);
    const isSelected = box.classList.contains('is-selected');
    // amount: 0 is empty and 1 is full. stream: a wave passing through, or null.
    return { box, layer, amount: isSelected ? 1 : 0, target: isSelected ? 1 : 0, gate: 0, startsAt: 0, stream: null };
  });
  let selected = items.findIndex((item) => item.target === 1);
  let frame = 0;
  let lastTime = 0;

  function show(item, path) {
    const isFull = item.amount === 1;
    item.box.classList.toggle('is-selected', isFull);
    item.box.classList.toggle('is-flowing', Boolean(path));
    item.layer.style.clipPath = path ? `path(evenodd, "${path}")` : '';
  }

  function draw(now) {
    frame = 0;
    const elapsed = clamp(now - lastTime, 0, 50);
    lastTime = now;
    let isMoving = false;

    items.forEach((item, index) => {
      const { box } = item;
      const isChanging = item.amount !== item.target;
      if (!isChanging && !item.stream) return;

      const { clientWidth: width, clientHeight: height } = box;
      let path = '';

      if (isChanging) {
        if (now >= item.startsAt) {
          item.amount = clamp(item.amount + (item.target ? elapsed / FILL_TIME : -elapsed / DRAIN_TIME));
        }
        if (item.amount > 0 && item.amount < 1) path = getWrapPath(width, height, item.amount, item.gate, now);
        if (item.amount === 1 && item.target) onFilled(index);
      } else {
        const progress = (now - item.stream.startsAt) / STREAM_TIME;
        if (progress >= 1) item.stream = null;
        else if (progress > 0) path = getStreamPath(width, height, progress, item.stream.direction);
      }

      show(item, path);
      if (item.amount !== item.target || item.stream) isMoving = true;
    });

    if (isMoving) frame = requestAnimationFrame(draw);
  }

  function select(index, { animate = true } = {}) {
    if (index === selected) return;
    const previous = selected;
    selected = index;
    boxes.forEach((box, i) => {
      if (i === index) box.setAttribute('aria-current', box.hash ? 'true' : 'page');
      else box.removeAttribute('aria-current');
    });

    if (!animate || reducedMotion.matches) {
      items.forEach((item, i) => {
        item.target = i === index ? 1 : 0;
        item.amount = item.target;
        item.stream = null;
        show(item, '');
      });
      onFilled(index);
      return;
    }

    const now = performance.now();
    const from = boxes[previous].getBoundingClientRect();
    const to = boxes[index].getBoundingClientRect();
    const direction = Math.sign(index - previous);
    const isSameRow = Math.abs(from.top - to.top) < 4;
    const boxesBetween = isSameRow ? Math.abs(index - previous) - 1 : 0;

    items.forEach((item, i) => {
      item.target = i === index ? 1 : 0;

      // A box that is part way keeps its gate, so its liquid turns back without a jump.
      const isAtRest = item.amount === 0 || item.amount === 1;
      if (i === index) {
        if (isAtRest) item.gate = getGate(to, from);
        item.startsAt = item.amount ? 0 : now + 120 + boxesBetween * STREAM_STEP;
      } else {
        if (isAtRest && i === previous) item.gate = getGate(from, to);
        item.startsAt = 0;
      }

      const step = (i - previous) * direction;
      if (isSameRow && item.amount === 0 && step > 0 && step <= boxesBetween) {
        item.stream = { startsAt: now + 90 + (step - 1) * STREAM_STEP, direction };
      }
    });

    if (!frame) {
      lastTime = now;
      frame = requestAnimationFrame(draw);
    }
  }

  return { select, getSelected: () => selected };
}

/* ---------- Floating menu ---------- */

function createFloatingMenu(menu, area, boxes, onChange, isAlwaysFloating) {
  const bar = menu.querySelector('.menu-bar');
  area.id = 'menu-area';

  const glass = document.createElement('div');
  glass.className = 'menu-glass';

  const toggle = document.createElement('button');
  toggle.className = 'menu-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', area.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span class="menu-toggle-label"></span><span class="menu-toggle-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  bar.prepend(glass, toggle);

  let isFloating = isAlwaysFloating;
  let isOpen = false;
  let move = 0; // counts changes, so an older one does not tidy up after a newer one
  let isMoving = false;

  const getLook = (element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const { opacity, fontSize, paddingLeft, borderRadius } = getComputedStyle(element);
    return { left, top, width, height, opacity, fontSize, paddingLeft, borderRadius };
  };
  const isHidden = () => phone.matches && isFloating && !isOpen;

  // Moves an element between two places without affecting the layout around it.
  function animate(element, from, to, home) {
    const getKeyframe = (look) => ({
      transform: `translate(${look.left - home.left}px, ${look.top - home.top}px)`,
      width: `${look.width}px`,
      height: `${look.height}px`,
      fontSize: look.fontSize,
      paddingInline: look.paddingLeft,
      borderRadius: look.borderRadius,
      visibility: 'visible',
    });
    return element.animate([getKeyframe(from), getKeyframe(to)], { duration: MOVE_TIME, easing: MOVE_EASING });
  }

  // Fades an element during a move. Each step is [opacity, share of the time].
  function fade(element, steps, pseudoElement) {
    return element.animate(steps.map(([opacity, offset]) => ({ opacity, offset })), { duration: MOVE_TIME, pseudoElement });
  }

  // Applies a change, then carries every box smoothly from where it was to where it is now.
  function transform(change) {
    const wasHidden = isHidden();
    const wasFloating = isFloating;
    const before = { boxes: boxes.map(getLook), glass: getLook(wasFloating ? glass : area), frost: getComputedStyle(glass, '::before').opacity, toggle: toggle.getBoundingClientRect() };
    const running = [...boxes, glass, toggle].flatMap((element) => element.getAnimations({ subtree: element === glass }).filter((animation) => !(animation instanceof CSSTransition) && !(animation instanceof CSSAnimation)));
    const wasMoving = running.length > 0;
    running.forEach((animation) => animation.cancel());
    boxes.forEach((box) => { box.parentElement.style.cssText = ''; });

    change();
    menu.classList.toggle('is-floating', isFloating);
    menu.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    onChange(isFloating);

    const thisMove = ++move;
    isMoving = false;
    if (reducedMotion.matches) return;
    isMoving = true;

    const hidden = isHidden();
    const pill = hidden ? toggle.getBoundingClientRect() : before.toggle;
    const inPill = (look, index) => ({
      ...look,
      left: pill.left + (index % 3) * pill.width * .2,
      top: pill.top + 6,
      width: pill.width * .6,
      height: pill.height - 12,
      opacity: 0,
    });

    const homes = boxes.map(getLook);
    const isUpperRow = (looks, i) => Math.abs(looks[i].top - looks[0].top) < 8;
    const animations = boxes.flatMap((box, i) => {
      const item = box.parentElement;
      item.style.cssText = `width: ${homes[i].width}px; height: ${homes[i].height}px`;
      const from = wasHidden && !wasMoving ? inPill(homes[i], i) : before.boxes[i];
      const to = hidden ? inPill(homes[i], i) : homes[i];
      const changes = [animate(box, from, to, homes[i])];

      // Labels fade before they reach the button of the phone menu, and while they change row.
      if (hidden) changes.push(fade(box, [[from.opacity, 0], [0, .3], [0, 1]]));
      else if (from.opacity < 1) changes.push(fade(box, [[from.opacity, 0], [from.opacity, .3], [1, .75], [1, 1]]));
      else if (isUpperRow(before.boxes, i) !== isUpperRow(homes, i)) changes.push(fade(box, [[1, 0], [0, .25], [0, .68], [1, 1]]));
      return changes;
    });
    if (phone.matches && isFloating && !wasFloating) animations.push(fade(toggle, [[0, 0], [0, .4], [1, .8], [1, 1]]));

    const glassHome = getLook(glass);
    const glassFrom = wasFloating ? before.glass : { ...before.glass, borderRadius: '6px' };
    const glassTo = isFloating ? glassHome : { ...getLook(area), borderRadius: '6px' };
    // The glass has no text, so it must not take the font or padding of the area.
    const plain = { fontSize: glassHome.fontSize, paddingLeft: '0px' };
    animations.push(animate(glass, { ...glassFrom, ...plain }, { ...glassTo, ...plain }, glassHome));
    // Only the frosted layer fades. Fading the whole glass would switch its blur off.
    if (wasFloating !== isFloating) {
      const goal = isFloating ? 1 : 0;
      animations.push(fade(glass, [[wasFloating || wasMoving ? before.frost : 0, 0], [goal, .6], [goal, 1]], '::before'));
    }

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (thisMove !== move) return;
      isMoving = false;
      boxes.forEach((box) => { box.parentElement.style.cssText = ''; });
    });
  }

  function setFloating(value) {
    if (value === isFloating) return;
    const hadFocus = area.contains(document.activeElement);
    transform(() => {
      isFloating = value;
      isOpen = false;
    });
    if (hadFocus && isHidden()) toggle.focus({ preventScroll: true });
  }

  function setOpen(value) {
    if (value === isOpen) return;
    const hadFocus = area.contains(document.activeElement);
    if (!value && hadFocus) toggle.focus({ preventScroll: true });
    transform(() => { isOpen = value; });
  }

  menu.classList.toggle('is-floating', isFloating);
  toggle.addEventListener('click', () => setOpen(!isOpen));
  addEventListener('keydown', (event) => { if (event.key === 'Escape') setOpen(false); });
  addEventListener('pointerdown', (event) => { if (isOpen && !bar.contains(event.target)) setOpen(false); });
  phone.addEventListener('change', () => setOpen(false));

  return {
    setOpen,
    setLabel(text) {
      toggle.querySelector('.menu-toggle-label').textContent = text;
      toggle.setAttribute('aria-label', `Menu, current section: ${text}`);
    },
    // The menu floats once the middle of the original one reaches the height of the floating one.
    update() {
      if (isAlwaysFloating) return;
      const { top, height } = menu.getBoundingClientRect();
      const middle = top + height * .46;
      if (isFloating ? middle > 48 : middle < 36) setFloating(!isFloating);
    },
    isSettled: () => !isFloating && !isMoving,
    isHidden,
    isOpen: () => isOpen,
  };
}

/* ---------- Start ---------- */

// On a page of its own, the menu always floats and `current` is the number of the selected item.
export function startNavigation(menu, { current = null } = {}) {
  const isOwnPage = current !== null;
  const area = menu.querySelector('.menu-area');
  const boxes = [...menu.querySelectorAll('.menu-box')];
  const labels = boxes.map((box) => box.textContent);

  const liquid = createLiquid(boxes, (index) => restartHover[index]?.());
  const floating = createFloatingMenu(menu, area, boxes, () => traveller.interrupt(), isOwnPage);
  const traveller = createTraveller(area, boxes, floating.isSettled);
  const restartHover = boxes.map((box, index) => addHoverSquares(box, index, traveller.stop));

  function select(index) {
    liquid.select(index, { animate: !floating.isHidden() });
    floating.setLabel(labels[index]);
  }

  // The current section is the last one whose top has passed 40% of the screen.
  function getCurrentSection() {
    if (isOwnPage) return current;
    let index = 0;
    boxes.forEach((box, i) => {
      const link = box.getAttribute('href');
      const section = link.startsWith('#') && document.querySelector(link); // Activities is a page, not a section
      if (i && section && section.getBoundingClientRect().top < innerHeight * .4) index = i;
    });
    return index;
  }

  // While a click scrolls the page, the sections passing by do not change the selection.
  let section = getCurrentSection();
  let isFollowingClick = false;
  let clickTimer = 0;

  function waitForScrollEnd() {
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => {
      isFollowingClick = false;
      section = getCurrentSection();
    }, 200);
  }

  boxes.forEach((box, index) => {
    const isLinkToPage = !box.getAttribute('href').startsWith('#');
    box.addEventListener('click', (event) => {
      if (index === current && !event.ctrlKey && !event.metaKey && !event.shiftKey) { // already on this page
        event.preventDefault();
        floating.setOpen(false);
        scrollTo({ top: 0 });
        return;
      }
      if (isLinkToPage) return; // the browser opens the other page
      isFollowingClick = true;
      waitForScrollEnd();
      select(index);
      if (floating.isOpen()) {
        setTimeout(() => floating.setOpen(false), reducedMotion.matches ? 0 : FILL_TIME + 260); // let the liquid finish
      }
    });
  });

  function onScroll() {
    floating.update();
    if (isFollowingClick) {
      waitForScrollEnd();
      return;
    }
    const newSection = getCurrentSection();
    if (newSection === section) return;
    section = newSection;
    select(newSection);
  }

  // Moving boxes would leave a travelling square behind, so a width change ends the trip.
  let pageWidth = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== pageWidth) traveller.stop();
    pageWidth = innerWidth;
    onScroll();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pagehide', () => floating.setOpen(false)); // so it is closed after a return
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) traveller.stop(); });

  floating.setLabel(labels[section]);
  liquid.select(section, { animate: false });
  onScroll();
  traveller.start();
}
