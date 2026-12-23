// The Activities page: one paper card for each activity, joined by the blue thread.

import { activities } from '../data/activities.js';
import { startNavigation } from './navigation.js';
import { drawCork, pictures } from './pictures.js';

const MISSING = 'To be added';
const PIN_COLOURS = ['red', 'brass', 'amber'];
const TIE_TIME = 420; // milliseconds for the thread to reach the next pin
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

/* ---------- Pictures ---------- */

// Draws a canvas at the size it has on the page, and again when that size changes.
const drawings = new Map();
const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(target.clientWidth * ratio);
    const height = Math.round(target.clientHeight * ratio);
    if (!width || !height || (target.width === width && target.height === height)) continue;
    target.width = width;
    target.height = height;
    drawings.get(target)(target.getContext('2d'), width, height);
  }
});

function drawOn(canvas, draw) {
  drawings.set(canvas, draw);
  sizes.observe(canvas);
}

/* ---------- Cards ---------- */

function createPicture({ photo, photoText = '', picture }) {
  if (photo) {
    const image = createElement('img', 'activity-picture');
    image.src = photo;
    image.alt = photoText;
    return image;
  }
  const canvas = createElement('canvas', 'activity-picture');
  canvas.setAttribute('aria-hidden', 'true');
  drawOn(canvas, pictures[picture]);
  return canvas;
}

function createCard(activity) {
  const { title, role, group, organisation, date, description, paper } = activity;
  const facts = createElement('dl', 'activity-facts');
  const addFact = (term, value) => {
    facts.append(createElement('dt', '', term), createElement('dd', value ? '' : 'is-missing', value || MISSING));
  };
  addFact('Role', role);
  if (group) addFact('Group', group);
  addFact('Organisation', organisation);
  addFact('Date', date);

  const text = createElement(
    'div',
    'activity-text',
    createElement('h2', 'activity-title', title),
    facts,
    createElement('p', description ? '' : 'is-missing', description || 'Description to be added'),
  );
  const sheet = createElement('article', 'activity-sheet', createPicture(activity), text);
  return createElement('li', `activity is-${paper}`, sheet);
}

/* ---------- Thread ---------- */

function createShape(tag, attributes) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
  return shape;
}

// Runs from the title through every pin. It hangs in front of the cards along a row, and
// passes behind them on its way down to the next row.
function startThread(page, title, cards) {
  const [behind, front] = page.querySelectorAll('.thread');
  let segments = [];
  let tied = 0; // how many segments have been drawn
  let isTying = false;
  const reached = new Set();

  // The order of the thread: each row starts at the end closest to the row above.
  function getRoute() {
    const rows = [];
    cards.forEach((card, i) => {
      if (!i || card.offsetLeft <= cards[i - 1].offsetLeft) rows.push([]);
      rows.at(-1).push(card);
    });
    const getMiddle = (card) => card.offsetLeft + card.offsetWidth / 2;
    let x = Infinity; // the first row runs from right to left
    return rows.flatMap((row) => {
      const isReversed = Math.abs(getMiddle(row.at(-1)) - x) < Math.abs(getMiddle(row[0]) - x) || (x === Infinity && row.length > 1);
      const ordered = isReversed ? [...row].reverse() : row;
      x = getMiddle(ordered.at(-1));
      return ordered;
    });
  }

  function draw() {
    const route = getRoute();
    const { offsetWidth: width, offsetHeight: height } = page;
    const corner = { x: title.offsetLeft + title.offsetWidth - 25, y: title.offsetTop + 21 };
    const pins = [corner, ...route.map((card) => ({
      x: card.offsetLeft + card.offsetWidth / 2,
      y: card.offsetTop + 3,
    }))];

    for (const layer of [behind, front]) {
      layer.setAttribute('viewBox', `0 0 ${width} ${height}`);
      layer.replaceChildren();
    }
    segments = route.map((card, i) => {
      const [from, to] = [pins[i], pins[i + 1]];
      const isAlongRow = i > 0 && Math.abs(from.y - to.y) < 120;
      const halfway = (from.y + to.y) / 2;
      const path = createShape('path', {
        pathLength: 1,
        d: isAlongRow
          ? `M${from.x} ${from.y}Q${(from.x + to.x) / 2} ${Math.max(from.y, to.y) + 26} ${to.x} ${to.y}`
          : `M${from.x} ${from.y}C${from.x} ${halfway} ${to.x} ${halfway} ${to.x} ${to.y}`,
      });
      path.style.strokeDashoffset = i < tied ? 0 : 1;
      (isAlongRow ? front : behind).append(path);
      return { card, path };
    });

    const addPin = ({ x, y }, colour) => front.append(createShape('circle', { class: `pin is-${colour}`, cx: x, cy: y, r: 9 }));
    addPin({ x: title.offsetLeft + 25, y: corner.y }, 'red');
    addPin(corner, 'red');
    route.forEach((card, i) => addPin(pins[i + 1], PIN_COLOURS[cards.indexOf(card) % PIN_COLOURS.length]));
  }

  // Draws the thread from pin to pin, as far as the visitor has scrolled.
  async function tie() {
    if (isTying) return;
    isTying = true;
    while (tied < segments.length && reached.has(segments[tied].card)) {
      const { card, path } = segments[tied];
      const animation = path.animate({ strokeDashoffset: [1, 0] }, { duration: TIE_TIME, easing: 'ease-in-out' });
      tied += 1;
      path.style.strokeDashoffset = 0;
      await animation.finished.catch(() => {});
      card.classList.add('is-tied'); // the card sways a little as the thread catches it
    }
    isTying = false;
  }

  if (reducedMotion.matches) {
    tied = cards.length;
  } else {
    const arrivals = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting && boundingClientRect.top > 0) continue;
        reached.add(target);
        arrivals.unobserve(target);
      }
      tie();
    }, { rootMargin: '0px 0px -12% 0px' });
    cards.forEach((card) => arrivals.observe(card));
  }
  new ResizeObserver(draw).observe(page);
}

/* ---------- Going back ---------- */

// The desk skips its entrance for a visitor who has just been here.
function leaveNote() {
  try {
    sessionStorage.setItem('was-at-activities', 'yes');
  } catch {
    // Storage can be switched off. The entrance then plays again.
  }
}

// Returns to the main page that is still in the browser's memory, exactly as it was. A second note
// asks it to show the desk, because the visitor may have come from another section through the
// menu. The link itself is used when the visitor came from somewhere else.
function goBack(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const isDesk = document.referrer.split('#')[0] === new URL('index.html', location.href).href
    || document.referrer.split('#')[0] === new URL('./', location.href).href;
  if (!isDesk || history.length < 2) return;
  event.preventDefault();
  try {
    sessionStorage.setItem('show-desk', 'yes');
  } catch {
    // Storage can be switched off. The page then opens where the visitor left it.
  }
  const { href } = event.currentTarget;
  const fallback = setTimeout(() => { location.href = href; }, 1200);
  addEventListener('pagehide', () => clearTimeout(fallback), { once: true });
  history.back();
}

/* ---------- Start ---------- */

const page = document.querySelector('.activities');
const cards = activities.map(createCard);
page.querySelector('.wall').append(...cards);

drawOn(page.querySelector('.cork-grain'), (context, width, height) => drawCork(context, width, height, (width * height) / 90));
page.querySelectorAll('[data-picture]').forEach((canvas) => drawOn(canvas, pictures[canvas.dataset.picture]));

startThread(page, page.querySelector('.cork-title'), cards);
startNavigation(document.querySelector('.menu'), { current: 6 });
leaveNote();
addEventListener('pageshow', (event) => { if (event.persisted) leaveNote(); });
document.querySelectorAll('[data-back]').forEach((link) => link.addEventListener('click', goBack));
