// Education: a curved line drawn by the scroll. When it reaches a milestone, data squares
// leave the node, build a short result, and the details appear one after another.
// Everything depends only on the scroll position, so scrolling up plays it all backwards.

import { education } from '../data/education.js';

const READING_LINE = .64; // height on the screen that the tip of the line stays close to
const REACH = .24; // share of the screen that is scrolled while a milestone builds itself
const MAX_REACH = 280;
const EDGE_ROWS = 5; // rows of loose squares where the page changes colour
const PICTURE_COLUMNS = { '9A': 38, '4.00': 52, UTM: 69 };
const SMALLEST_CELL = 6.6;
const FLIGHT_ROOM = 80; // space kept around a picture for squares on their way

const NAVY = '#0B1B3A';
const ON_LIGHT = [NAVY, '#2C66F5', '#5486FA', '#84AAFD'];
const ON_DARK = ['#F6F8FC', '#D8E5FD', '#84AAFD', '#5486FA', '#2C66F5'];
const SHARES = { light: [.16, .72, .9, 1], dark: [.16, .62, .72, .9, 1] }; // how often each colour appears

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const ease = (t) => t * t * (3 - 2 * t);

// The same seed always gives the same pattern.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/* ---------- Content ---------- */

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function createMilestone({ name, shortName, showShortName, study, dates, datesLabel, results, status, picture }) {
  const heading = createElement('h3', 'milestone-name', name);
  if (showShortName) heading.append(' ', createElement('span', 'milestone-short', `(${shortName})`));

  const details = createElement('div', 'milestone-details',
    createElement('p', 'milestone-dates', [datesLabel, dates].filter(Boolean).join(' ')),
    heading,
    createElement('p', 'milestone-study', study));
  if (status) details.append(createElement('p', 'milestone-status', status));
  if (results.length) {
    details.append(createElement('ul', 'milestone-results', ...results.map((result) => createElement('li', '', result))));
  }

  const space = createElement('div', 'milestone-picture');
  space.dataset.text = picture;
  const canvas = createElement('canvas', 'milestone-squares');
  canvas.setAttribute('aria-hidden', 'true');
  return createElement('li', 'milestone', canvas, createElement('span', 'milestone-node'), space, details);
}

/* ---------- Shapes ---------- */

function createSvg(className) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

// The navy desk breaks into the light page, and the light page breaks into navy again at `destination`.
// The squares around the last node are always navy, so the node stands out.
function createGround(width, height, destination, cell, node) {
  const random = createRandom(9);
  const square = (x, y) => `M${x} ${y}h${cell}v${cell}h${-cell}z`;
  let path = `M0 ${destination + cell * EDGE_ROWS}H${width}V${height}H0z`;
  for (let x = 0; x < width; x += cell) {
    for (let row = 0; row < EDGE_ROWS; row++) {
      const depth = row / EDGE_ROWS;
      if (random() > depth * 1.12 + .05) path += square(x, row * cell);
      const y = destination + row * cell;
      const isAtNode = Math.abs(x + cell / 2 - node.x) < cell * 1.1 && Math.abs(y + cell / 2 - node.y) < cell * 1.1;
      if (1 - random() < depth * 1.1 + .02 || isAtNode) path += square(x, y);
    }
  }
  return path;
}

// Points along the line. It is vertical at every stop, so it swings gently from one to the next.
function createCurve(stops) {
  const steps = 60;
  const points = [stops[0]];
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      points.push({
        x: from.x + (to.x - from.x) * ease(t),
        y: from.y + (to.y - from.y) * (1.5 * t * (1 - t) + t ** 3),
      });
    }
  }
  return points;
}

// The outline of the line, which grows thicker on its way to the destination.
function createOutline(points, start, end) {
  const left = [];
  const right = [];
  points.forEach(({ x, y }, i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const half = (start + (end - start) * i / (points.length - 1)) / 2;
    const acrossX = (after.y - before.y) / length * half;
    const acrossY = (before.x - after.x) / length * half;
    left.push(`${(x - acrossX).toFixed(2)} ${(y - acrossY).toFixed(2)}`);
    right.unshift(`${(x + acrossX).toFixed(2)} ${(y + acrossY).toFixed(2)}`);
  });
  return `M${[...left, ...right].join('L')}z`;
}

function getXAt(points, y) {
  const next = points.findIndex((point) => point.y >= y);
  if (next === -1) return points[points.length - 1].x;
  if (next === 0) return points[0].x;
  const from = points[next - 1];
  const to = points[next];
  return from.x + (to.x - from.x) * (y - from.y) / (to.y - from.y || 1);
}

/* ---------- Pictures made of data squares ---------- */

// Writes the text on a small hidden canvas, then keeps one square wherever there is ink.
function readSquares(text, columns, rows, alignRight) {
  if (columns < 1 || rows < 1) return [];
  const detail = 4;
  const canvas = document.createElement('canvas');
  canvas.width = columns * detail;
  canvas.height = rows * detail;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const setFont = (size) => { context.font = `400 ${size}px Newsreader, Georgia, serif`; };

  let size = canvas.height * 1.35;
  setFont(size);
  size *= Math.min(1, canvas.width * .975 / context.measureText(text).width);
  setFont(size);
  const { width, actualBoundingBoxAscent } = context.measureText(text);
  const x = alignRight ? canvas.width - width : 0;
  const y = (canvas.height + actualBoundingBoxAscent) / 2;
  context.lineWidth = size * .033; // keeps thin strokes at least one square wide
  context.fillText(text, x, y);
  context.strokeText(text, x, y);

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const squares = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      let ink = 0;
      for (let i = 0; i < detail * detail; i++) {
        const pixelX = column * detail + i % detail;
        const pixelY = row * detail + Math.floor(i / detail);
        ink += data[(pixelY * canvas.width + pixelX) * 4 + 3];
      }
      if (ink / (detail * detail * 255) > .42) squares.push({ column, row });
    }
  }
  return squares;
}

// One milestone's canvas. It covers the picture, the node and the space between them.
function createPicture(milestone, node, isDestination, seed) {
  const canvas = milestone.querySelector('.milestone-squares');
  const context = canvas.getContext('2d');
  const space = milestone.querySelector('.milestone-picture');
  const { text } = space.dataset;
  const box = { x: space.offsetLeft, y: space.offsetTop, width: space.offsetWidth, height: space.offsetHeight };
  const ratio = Math.min(2, devicePixelRatio || 1);
  const cell = Math.floor(Math.max(SMALLEST_CELL, box.width / PICTURE_COLUMNS[text]) * ratio) / ratio;
  const columns = Math.floor(box.width / cell);
  const isBeforePicture = node.x < box.x;
  const size = cell - (cell < 9 ? 1.5 : 2.5);

  const left = Math.max(0, Math.min(box.x, node.x) - FLIGHT_ROOM);
  const top = Math.max(0, Math.min(box.y, node.y) - FLIGHT_ROOM);
  const right = Math.min(milestone.offsetWidth, Math.max(box.x + box.width, node.x) + FLIGHT_ROOM);
  const bottom = Math.min(milestone.offsetHeight, Math.max(box.y + box.height, node.y) + FLIGHT_ROOM);
  canvas.width = Math.round((right - left) * ratio);
  canvas.height = Math.round((bottom - top) * ratio);
  canvas.style.cssText = `left:${left}px;top:${top}px;width:${canvas.width / ratio}px;height:${canvas.height / ratio}px`;

  const random = createRandom(seed);
  const colours = isDestination ? ON_DARK : ON_LIGHT;
  const shares = isDestination ? SHARES.dark : SHARES.light;
  const alignRight = isBeforePicture && !isDestination && box.width > 330;
  const squares = readSquares(text, columns, Math.floor(box.height / cell), alignRight).map(({ column, row }) => {
    const x = Math.round((box.x - left + column * cell) * ratio) / ratio;
    const y = Math.round((box.y - top + row * cell) * ratio) / ratio;
    const pick = random();
    return { x, y, colour: colours[shares.findIndex((share) => pick < share)], delay: random() * .12, bend: (random() - .5) * 150 };
  });

  const start = { x: node.x - left, y: node.y - top };
  const farthest = Math.max(1, ...squares.map(({ x, y }) => Math.hypot(x - start.x, y - start.y)));
  for (const square of squares) {
    square.delay += .46 * Math.hypot(square.x - start.x, square.y - start.y) / farthest; // the nearest arrive first
  }

  return (progress) => {
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const { x, y, colour, delay, bend } of squares) {
      const t = clamp((progress - delay) / .42);
      if (!t) continue;
      const way = ease(t);
      const side = size * (.45 + .55 * way);
      context.globalAlpha = Math.min(1, t * 4);
      context.fillStyle = colour;
      context.fillRect(
        start.x + (x - start.x) * way,
        start.y + (y - start.y) * way + Math.sin(way * Math.PI) * bend,
        side,
        side,
      );
    }
  };
}

/* ---------- Scrolling ---------- */

// Turns the scroll position into the height the line has reached. Between these points it moves evenly:
// a menu click on Education shows the first milestone complete, and the end of the section the last one.
function createProgressMap(milestones, landing, sectionEnd) {
  const first = milestones[0];
  const middle = milestones.slice(1, -1);
  const last = milestones[milestones.length - 1];
  const points = [{ scroll: 0, line: 0 }];
  const add = (scroll, line) => {
    const previous = points[points.length - 1];
    if (scroll > previous.scroll + 40 && line > previous.line) points.push({ scroll, line });
  };
  if (landing < sectionEnd - 200) add(landing, Math.max(landing, first.y + first.reach));
  for (const { y } of middle) if (y < sectionEnd - 200) add(y, y);
  const end = last.y + last.reach;
  if (sectionEnd <= 40) return () => end;
  add(Math.max(sectionEnd, points[points.length - 1].scroll + 41), Math.max(sectionEnd, end));

  return (scroll) => {
    const next = points.findIndex((point) => point.scroll >= scroll);
    if (next === -1) return end;
    if (next === 0) return 0;
    const from = points[next - 1];
    const to = points[next];
    return Math.min(end, from.line + (to.line - from.line) * (scroll - from.scroll) / (to.scroll - from.scroll));
  };
}

const getScreenHeight = () => document.documentElement.clientHeight;

// How far the section moves above the top of the screen when the menu leads to it.
function getLandingOffset(section) {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return -(padding + (parseFloat(getComputedStyle(section).scrollMarginTop) || 0));
}

export function startEducationTimeline(section) {
  const list = section.querySelector('.milestones');
  list.append(...education.map(createMilestone));
  const items = [...list.children];

  const ground = createSvg('education-ground');
  const line = createSvg('education-line');
  const tip = createElement('span', 'education-tip');
  section.prepend(ground, line, tip);

  let milestones = [];
  let points = [];
  let getLine = null;
  let destination = 0; // where the page turns navy
  let reached = null; // height the line has reached, following the scroll with a little smoothing
  let size = '';
  let frame = 0;
  let lastTime = 0;

  const getGoal = () => {
    if (reducedMotion.matches) return Infinity;
    return getLine(getScreenHeight() * READING_LINE - section.getBoundingClientRect().top);
  };

  function build() {
    const width = section.clientWidth;
    const height = section.clientHeight;
    const screen = getScreenHeight();
    if (!width || !screen) return; // not laid out yet: onResize builds it once it has a size
    const reach = Math.min(MAX_REACH, screen * REACH);
    const cell = width < 700 ? 26 : 40;
    size = `${width} ${height} ${screen}`;

    milestones = items.map((item, i) => {
      const element = item.querySelector('.milestone-node');
      const node = { x: element.offsetLeft, y: element.offsetTop };
      const isDestination = i === items.length - 1;
      return {
        x: list.offsetLeft + item.offsetLeft + node.x,
        y: list.offsetTop + item.offsetTop + node.y,
        reach: isDestination ? reach * 1.4 : reach,
        element,
        details: [...item.querySelector('.milestone-details').children],
        draw: createPicture(item, node, isDestination, 17 + i),
        progress: null,
      };
    });

    const last = milestones[milestones.length - 1];
    destination = last.y - cell * (width < 700 ? 6.5 : 3.5);
    const gutter = parseFloat(getComputedStyle(list.previousElementSibling).paddingLeft);
    const startX = width < 700 ? width * .88 : gutter + (width - 2 * gutter) * .84;
    const stops = [{ x: startX, y: 0 }, ...milestones.map(({ x, y }) => ({ x, y }))];
    // On phones the line stays beside the introduction, then turns towards the first node.
    if (width < 700) stops.splice(1, 0, { x: startX, y: milestones[0].y - 190 });
    points = createCurve(stops);

    for (const svg of [ground, line]) svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    ground.innerHTML = `<path fill="${NAVY}" shape-rendering="crispEdges" d="${createGround(width, height, destination, cell, last)}"/>`;
    const [thin, thick] = width < 700 ? [2, 4.5] : [2.5, 7];
    line.innerHTML = `<linearGradient id="education-line-colour" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${destination + cell}" y2="${last.y}">
      <stop stop-color="#2C66F5"/><stop offset="1" stop-color="#84AAFD"/></linearGradient>
      <path fill="url(#education-line-colour)" d="${createOutline(points, thin, thick)}"/>`;

    getLine = createProgressMap(milestones, screen * READING_LINE + getLandingOffset(section), height - screen * (1 - READING_LINE));
    reached = getGoal();
    show();
  }

  function show() {
    const last = milestones[milestones.length - 1];
    const tipY = Math.min(reached, last.y);
    line.style.clipPath = `inset(0 0 ${Math.max(0, section.clientHeight - tipY)}px)`;
    tip.style.transform = `translate(${getXAt(points, tipY)}px, ${tipY}px)`;
    tip.classList.toggle('is-on-dark', tipY > destination + 100);
    tip.classList.toggle('is-resting', tipY <= 0 || tipY >= last.y);

    for (const milestone of milestones) {
      const progress = clamp((reached - milestone.y) / milestone.reach);
      if (progress === milestone.progress) continue;
      milestone.progress = progress;
      milestone.element.style.setProperty('--lit', clamp((reached - milestone.y) / 50));
      milestone.draw(progress);
      const step = .52 / (milestone.details.length - 1);
      milestone.details.forEach((detail, i) => {
        detail.style.setProperty('--shown', ease(clamp((progress - .14 - i * step) / .34)));
      });
    }
  }

  function follow(now) {
    const goal = getGoal();
    const elapsed = clamp(now - lastTime, 0, 50);
    lastTime = now;
    reached += (goal - reached) * (1 - .7 ** (elapsed / 16.7));
    if (Math.abs(goal - reached) < .4) reached = goal;
    show();
    frame = reached === goal ? 0 : requestAnimationFrame(follow);
  }

  // Nothing is drawn while the section is far away, because the goal does not change there.
  function onScroll() {
    if (frame || !getLine || reached === getGoal()) return;
    lastTime = performance.now() - 16.7;
    frame = requestAnimationFrame(follow);
  }

  function rebuild() {
    cancelAnimationFrame(frame);
    frame = 0;
    build();
  }

  const onResize = () => {
    if (size !== `${section.clientWidth} ${section.clientHeight} ${getScreenHeight()}`) rebuild();
  };

  addEventListener('scroll', onScroll, { passive: true });
  reducedMotion.addEventListener('change', rebuild);
  // The pictures are drawn with the heading font, so they wait for it.
  document.fonts.load('400 40px Newsreader', '9A 4.00 UTM').catch(() => {}).then(() => {
    build();
    new ResizeObserver(onResize).observe(section);
    addEventListener('resize', onResize);
  });
}
