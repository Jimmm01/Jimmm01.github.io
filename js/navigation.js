// Boxed menu: travelling squares, hover squares and the current section.

const CELL = 8; // spacing of the hover squares, in pixels
const LIGHT_BOX_COLOURS = ['#D8E5FD', '#B2CBFE', '#84AAFD', '#5486FA', '#2C66F5'];
const DARK_BOX_COLOURS = ['#F6F8FC', '#D8E5FD', '#B2CBFE', '#84AAFD', '#5486FA'];

const FIRST_TRIP_DELAY = 2900; // the hero squares have settled by then
const REPEAT_DELAY = 13000;
const TRIPS = 2;
const TRAVELLER_SIZES = [10, 7, 5]; // the square and its short trail

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 1100px)');

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const easeOut = (t) => 1 - (1 - t) ** 4;
const easeInOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function setCurrent(links, index) {
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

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

    const isDark = box.hasAttribute('aria-current');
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
}

/* ---------- One blue square visits each box in turn ---------- */

function createTraveller(area, boxes) {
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

  function stop() {
    trip++;
    clearTimeout(timer);
    travellers.forEach((square) => square.getAnimations().forEach((animation) => animation.cancel()));
    slots.forEach((slot) => slot.classList.add('is-filled'));
  }

  function start() {
    stop();
    if (reducedMotion.matches) return;
    slots.forEach((slot) => slot.classList.remove('is-filled'));

    let tripsLeft = TRIPS;
    const next = () => {
      const position = area.getBoundingClientRect();
      const isOnScreen = position.bottom > 0 && position.top < innerHeight;
      if (document.hidden || !isOnScreen) {
        timer = setTimeout(next, 600);
        return;
      }
      tripsLeft--;
      travel();
      if (tripsLeft) timer = setTimeout(next, REPEAT_DELAY);
    };
    timer = setTimeout(next, FIRST_TRIP_DELAY);
  }

  return { start, stop };
}

/* ---------- Phones and tablets: a compact copy that appears after the menu scrolls away ---------- */

function createCompactMenu(menu, boxes) {
  const compact = document.createElement('nav');
  compact.className = 'compact-menu';
  compact.setAttribute('aria-label', 'Main, compact');
  compact.inert = true;

  const links = boxes.map((box) => {
    const link = document.createElement('a');
    link.href = box.getAttribute('href');
    link.textContent = box.textContent;
    return link;
  });
  compact.append(...links);
  menu.after(compact);

  return {
    setVisible(isVisible) {
      compact.classList.toggle('is-visible', isVisible);
      compact.inert = !isVisible;
    },
    setCurrent(index) {
      setCurrent(links, index);
      const link = links[index];
      compact.scrollTo({
        left: link.offsetLeft - (compact.clientWidth - link.offsetWidth) / 2,
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
    },
  };
}

/* ---------- Start ---------- */

export function startNavigation(menu) {
  const area = menu.querySelector('.menu-area');
  const boxes = [...menu.querySelectorAll('.menu-box')];
  const compact = createCompactMenu(menu, boxes);
  const traveller = createTraveller(area, boxes);
  boxes.forEach((box, index) => addHoverSquares(box, index, traveller.stop));

  let current = -1;

  // The current section is the last one whose top has passed 40% of the screen.
  function updateCurrent() {
    let index = 0;
    boxes.forEach((box, i) => {
      const section = document.querySelector(box.getAttribute('href'));
      if (i && section && section.getBoundingClientRect().top < innerHeight * .4) index = i;
    });
    if (index === current) return;
    current = index;
    setCurrent(boxes, index);
    compact.setCurrent(index);
  }

  function onScroll() {
    const position = menu.getBoundingClientRect();
    menu.classList.toggle('is-stuck', desktop.matches && scrollY > 0 && position.top <= 0);
    compact.setVisible(!desktop.matches && position.bottom < 0);
    updateCurrent();
  }

  // Moving boxes would leave a travelling square behind, so a width change ends the trip.
  let areaWidth = area.clientWidth;
  new ResizeObserver(() => {
    if (area.clientWidth !== areaWidth) traveller.stop();
    areaWidth = area.clientWidth;
    onScroll();
  }).observe(area);

  addEventListener('scroll', onScroll, { passive: true });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) traveller.stop(); });

  onScroll();
  traveller.start();
}
