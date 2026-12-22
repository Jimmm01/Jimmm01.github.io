// Hero squares, the scroll dissolve and the squares around the profile photo.
// So far this file contains the hero squares and their scroll dissolve.

// Lightest squares sit at the bottom, where the hero meets the page.
const SQUARE_COLOURS = ['#2C66F5', '#5486FA', '#84AAFD', '#B2CBFE', '#D8E5FD', '#F6F8FC'];
const SETTLE_SECONDS = 3.4;
const DISSOLVE_DISTANCE = .88; // share of the hero's height that is scrolled before every square has gone

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const easeOut = (t) => 1 - (1 - t) ** 4;

// The same seed always gives the same pattern, so the grid looks identical on every visit.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// Areas around the text that loose squares must stay out of.
function getTextAreas(hero) {
  const top = hero.getBoundingClientRect().top;
  return [...hero.querySelectorAll('.hero-intro > :not(noscript)')].map((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect();
    return { left: box.left - 24, right: box.right + 28, top: box.top - top - 16, bottom: box.bottom - top + 20 };
  });
}

// Works out where every square ends up, and where it falls from.
function createSquares(hero, width, height) {
  const isPhone = width < 700;
  const isCompact = width < 1100;
  const cell = isPhone ? 15 : 20;
  const baseHeight = isPhone ? 140 : isCompact ? 170 : 205;
  const rise = isCompact ? 120 : Math.min(400, height * .52); // extra height on the right
  const looseSpread = isCompact ? 40 : 90;
  const textAreas = getTextAreas(hero);
  const random = createRandom(7);
  const squares = [];

  for (let y = height - cell / 2; y > 0; y -= cell) {
    for (let x = cell / 2; x < width + cell / 2; x += cell) {
      const [keep, shiftX, shiftY, turn, shade, side, delay] = Array.from({ length: 7 }, random);
      const across = x / width;
      const gridTop = height - baseHeight - rise * smoothstep(.42, 1.02, across) - 20 * Math.sin(across * 9 + 1);
      const depth = (y - gridTop) / (height - cell / 2 - gridTop); // 0 at the top of the grid, 1 at the bottom

      let chance;
      let size;
      let disorder;
      if (depth < 0) {
        chance = .34 * Math.exp(depth * (height - gridTop) / looseSpread) * smoothstep(.1, .75, across + .12);
        size = cell * (.12 + .2 * shiftY);
        disorder = 1;
      } else {
        chance = .34 + .9 * smoothstep(0, .34, depth);
        size = cell * (.2 + .8 * Math.min(1, depth / .9) ** 1.3);
        disorder = 1 - smoothstep(0, .45, depth);
      }

      if (keep > chance) continue;
      if (depth < .3 && textAreas.some((area) => x > area.left && x < area.right && y > area.top && y < area.bottom)) continue;
      if (depth > .88) size = cell + .6; // close the gaps along the bottom edge

      const colour = depth > .8
        ? 5
        : clamp(Math.round(depth * 6 + (shade - .5) * 2.2 * (1 - smoothstep(.5, .8, depth))), 0, 5);

      squares.push({
        x: x + (shiftX - .5) * cell * 2.2 * disorder,
        y: y + (shiftY - .5) * cell * 2.2 * disorder,
        size,
        angle: (turn - .5) * 1.5 * disorder,
        colour: SQUARE_COLOURS[colour],
        isBase: depth > .72, // already in place when the page opens
        delay: .1 + (1 - clamp(depth)) * 1.3 + delay * .35,
        duration: 1 + side * .35,
        fromX: (side - .5) * 90,
        fromY: -(110 + 150 * clamp(depth) + 60 * delay),

        // Scroll dissolve: upper squares leave first, and larger ones split into four.
        splits: size > cell * .62,
        leavesAt: .34 * (y / height) + .12 * delay,
        driftX: Math.cos(side * Math.PI * 2) * (50 + 90 * turn),
        driftY: -(30 + 150 * shade),
        spin: (shiftX - .5) * 3.4,
      });
    }
  }
  return squares;
}

// The four corners of a square, used when it splits.
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

// Scattered squares fall and settle into an organised grid, once, when the page opens.
// Scrolling down then breaks the grid apart, and scrolling up puts it back together.
export function startHeroSquares(hero) {
  const canvas = hero.querySelector('.hero-squares');
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const startTime = performance.now();
  let squares = [];
  let ratio = 1;
  let frame = 0;
  let lastTime = startTime;

  const getScrollProgress = () => (
    reducedMotion.matches ? 0 : clamp(scrollY / (hero.clientHeight * DISSOLVE_DISTANCE))
  );
  let dissolve = getScrollProgress(); // follows the scroll position with a little smoothing

  function build() {
    const width = hero.clientWidth;
    const height = hero.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    squares = createSquares(hero, width, height);
    draw(performance.now());
  }

  function draw(now) {
    cancelAnimationFrame(frame);
    const seconds = reducedMotion.matches ? Infinity : (now - startTime) / 1000;

    const goal = getScrollProgress();
    const elapsed = clamp(now - lastTime, 0, 50);
    lastTime = now;
    dissolve += (goal - dissolve) * (1 - .72 ** (elapsed / 16.7));
    if (Math.abs(goal - dissolve) < .001 || reducedMotion.matches) dissolve = goal;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    for (const square of squares) {
      const progress = square.isBase ? 1 : easeOut(clamp((seconds - square.delay) / square.duration));
      if (!progress) continue;

      const gone = clamp((dissolve - square.leavesAt) / .5);
      if (gone === 1) continue;
      const drift = smoothstep(0, 1, gone);

      const x = square.x + square.fromX * (1 - progress) + square.driftX * drift;
      const y = square.y + square.fromY * (1 - progress) + square.driftY * drift;
      const angle = square.angle + square.spin * drift;
      const cos = Math.cos(angle) * ratio;
      const sin = Math.sin(angle) * ratio;

      context.globalAlpha = progress * (1 - gone ** 1.6);
      context.fillStyle = square.colour;
      context.setTransform(cos, sin, -sin, cos, x * ratio, y * ratio);

      if (square.splits && gone) {
        const spread = square.size / 4 * (1 + drift * 2.6);
        const size = square.size / 2 * (1 - .45 * drift);
        for (const [cornerX, cornerY] of CORNERS) {
          context.fillRect(cornerX * spread - size / 2, cornerY * spread - size / 2, size, size);
        }
      } else {
        const size = square.size * (1 - .5 * drift);
        context.fillRect(-size / 2, -size / 2, size, size);
      }
    }

    // Drawing stops completely once the grid has settled and the page is not being scrolled.
    if (seconds < SETTLE_SECONDS || dissolve !== goal) frame = requestAnimationFrame(draw);
  }

  function onScroll() {
    if (dissolve === getScrollProgress()) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }

  new ResizeObserver(build).observe(hero);
  addEventListener('scroll', onScroll, { passive: true });
  reducedMotion.addEventListener('change', () => draw(performance.now()));
  document.fonts.ready.then(build); // text areas change size when the fonts arrive
}
