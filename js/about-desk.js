// About me: loads the 3D desk when visitors come near it, keeps a label on each object
// and opens the matching panel. Without 3D graphics the labels become a simple list of buttons.

import { awards } from '../data/awards.js';
import { desk } from '../data/desk.js';
import { education } from '../data/education.js';
import { leadership } from '../data/leadership.js';
import { profile } from '../data/profile.js';
import { createInfoPanel } from './info-panel.js';

const FINGER = 16; // how far beside an object a tap still counts, in pixels
const STEM = 14; // the shortest line between a label and its object
// `below` hangs the label under its object. `align` is where the line meets the label, from 0 (left) to 1.
// Labels are placed in this order. On phones they lean to the side, so they fit in rows
// without covering each other's lines.
const PLACES = {
  desk: {
    laptop: { align: .5 }, notebook: { align: .5, below: true }, books: { align: .5 },
    frame: { align: .6 }, organiser: { align: .3 }, phone: { align: .5, below: true },
  },
  short: {
    laptop: { align: .8 }, frame: { align: .95 }, organiser: { align: 0 },
    notebook: { align: .7, below: true }, phone: { align: .5, below: true }, books: { align: .3, below: true },
  },
  compact: {
    organiser: { align: .2 }, frame: { align: .7 }, laptop: { align: .75 },
    books: { align: .5, below: true }, notebook: { align: .82, below: true }, phone: { align: .5, below: true },
  },
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/* ---------- What each panel says ---------- */

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

const createText = (className, text) => createElement('p', className, text);

// One entry: a heading, supporting lines and a date. Empty parts are left out.
function createEntry({ heading, lines = [], results = [], date = '' }) {
  const entry = createElement('li', 'panel-entry', createElement('h4', 'panel-heading', heading));
  entry.append(...lines.filter(Boolean).map((line) => createText('panel-line', line)));
  if (results.length) entry.append(createElement('ul', 'panel-results', ...results.map((result) => createElement('li', '', result))));
  if (date) entry.append(createText('panel-date', date));
  return entry;
}

const createEntries = (entries) => createElement('ul', 'panel-entries', ...entries.map(createEntry));

function createPortrait() {
  if (!profile.portrait) return createElement('div', 'panel-portrait is-empty', createText('', 'Portrait coming soon'));
  const portrait = createElement('img', 'panel-portrait');
  portrait.src = profile.portrait;
  portrait.alt = `Portrait of ${profile.name}`;
  return portrait;
}

function createContact({ name, text, link }) {
  const row = createElement(link ? 'a' : 'div', 'panel-contact', createElement('span', 'panel-heading', name), createElement('span', 'panel-line', text));
  if (link) {
    row.href = link;
    if (!link.startsWith('mailto:')) {
      row.target = '_blank';
      row.rel = 'noopener';
    }
  }
  return createElement('li', '', row);
}

const createPanelParts = {
  laptop: () => {
    const [first, ...rest] = profile.introduction;
    return [createElement('div', 'panel-about',
      createPortrait(),
      createElement('div', '', createText('panel-lead', first), createText('panel-line', profile.role)),
    ), ...rest.map((text) => createText('panel-text', text))];
  },
  notebook: () => [createEntries([...education].reverse().map(({ name, shortName, study, results, dates }) => (
    { heading: name, lines: [shortName, study], results, date: dates }
  )))],
  books: () => [
    createElement('h4', 'panel-heading', 'Interested in'),
    createElement('ul', 'panel-tags', ...profile.interests.map(({ title }) => createElement('li', '', title))),
    createElement('h4', 'panel-heading', 'Learning now'),
    createElement('ul', 'panel-books', ...profile.learning.map(({ title, description }) => (
      createElement('li', '', createText('panel-strong', title), createText('panel-line', description))
    ))),
  ],
  frame: () => [createEntries(awards.map(({ title, place, year }) => ({ heading: title, lines: [place], date: year })))],
  organiser: () => [createEntries(leadership.map(({ role, group, place }) => ({ heading: role, lines: [group, place] })))],
  phone: () => [createElement('ul', 'panel-contacts', ...profile.contacts.map(createContact))],
};

/* ---------- Labels ---------- */

function createLabels(list) {
  const labels = {};
  for (const [name, { label }] of Object.entries(desk.objects)) {
    const button = createElement('button', 'desk-label', label);
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    labels[name] = button;
    list.append(createElement('li', '', button));
  }
  return labels;
}

// Puts each label by its object. Where two would touch, the later one moves further away.
function placeLabels(labels, scene, width) {
  const placed = [];
  const places = PLACES[scene.getView()];
  const items = Object.entries(places).map(([name, { align, below: isBelow = false }]) => {
    const button = labels[name];
    const { x, y } = scene.getAnchor(name, isBelow);
    return { button, x, y, align, isBelow, width: button.offsetWidth, height: button.offsetHeight };
  });

  for (const item of items) {
    const margin = 10;
    const direction = item.isBelow ? 1 : -1;
    const left = clamp(item.x - item.width * item.align, margin, width - margin - item.width);
    let top = item.isBelow ? item.y + STEM : item.y - STEM - item.height;
    for (let tries = 0; tries < placed.length; tries++) {
      const other = placed.find((box) => (
        left < box.left + box.width + 6 && box.left < left + item.width + 6 && top < box.top + box.height + 6 && box.top < top + item.height + 6
      ));
      if (!other) break;
      top = direction > 0 ? other.top + other.height + 6 : other.top - item.height - 6;
    }
    placed.push({ left, top, width: item.width, height: item.height });
    const stem = item.isBelow ? top - item.y : item.y - top - item.height;
    item.button.classList.toggle('is-below', item.isBelow);
    item.button.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    item.button.style.setProperty('--stem', `${Math.max(0, stem - 2).toFixed(1)}px`);
    item.button.style.setProperty('--stem-x', `${clamp(item.x - left, 10, item.width - 10).toFixed(1)}px`);
  }
}

/* ---------- Start ---------- */

export function startAboutDesk(section) {
  const canvas = section.querySelector('.desk-scene');
  const skip = section.querySelector('.desk-skip');
  const dialog = section.querySelector('.panel');
  const labels = createLabels(section.querySelector('.desk-labels'));
  const names = Object.keys(labels);
  let scene = null;
  let hasStarted = false;

  const panel = createInfoPanel(dialog, () => scene?.setOpened(null));

  function openObject(name) {
    scene?.setHovered(null);
    labels[name].focus({ preventScroll: true }); // the panel gives the focus back to this label
    panel.open({ heading: desk.objects[name].title, parts: createPanelParts[name](), getLabelElement: () => labels[name] });
    if (!scene) return;

    // Brings the object to the middle of the space that the panel leaves free.
    const stage = section.getBoundingClientRect();
    const { offsetLeft, offsetTop, offsetWidth } = dialog;
    const isSheet = offsetWidth > innerWidth * .7;
    const freeX = isSheet ? innerWidth / 2 : offsetLeft / 2;
    const freeY = isSheet ? offsetTop / 2 : innerHeight / 2;
    scene.setOpened(
      name,
      clamp((stage.left + stage.width / 2 - freeX) / stage.width, -.4, .4),
      clamp((stage.top + stage.height / 2 - freeY) / stage.height, -.4, .4),
    );
  }

  names.forEach((name) => {
    labels[name].addEventListener('click', () => openObject(name));
    labels[name].addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') scene?.setHovered(name); });
    labels[name].addEventListener('pointerleave', () => scene?.setHovered(null));
    labels[name].addEventListener('focus', () => { if (labels[name].matches(':focus-visible')) scene?.setHovered(name); });
    labels[name].addEventListener('blur', () => scene?.setHovered(null));
  });

  /* The objects themselves */

  function findObject(event) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const around = event.pointerType === 'mouse' ? [[0, 0]] : [[0, 0], [FINGER, 0], [-FINGER, 0], [0, FINGER], [0, -FINGER]];
    for (const [dx, dy] of around) {
      const name = scene.find(x + dx, y + dy);
      if (name) return name;
    }
    return null;
  }

  function showHover(name) {
    scene.setHovered(name);
    names.forEach((other) => labels[other].classList.toggle('is-hovered', other === name));
    canvas.classList.toggle('is-over-object', Boolean(name));
  }

  function addPointer() {
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      scene.setPointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
      if (!scene.isPlaying()) showHover(findObject(event));
    });
    canvas.addEventListener('pointerleave', () => showHover(null));
    canvas.addEventListener('click', (event) => {
      if (scene.isPlaying()) return;
      const name = findObject(event);
      showHover(null);
      if (name) openObject(name);
    });
  }

  /* Loading and starting */

  function showList() {
    section.classList.add('is-list', 'is-ready');
    skip.hidden = true;
  }

  function startEntrance() {
    if (!scene || hasStarted) return;
    hasStarted = true;
    skip.hidden = reducedMotion.matches;
    canvas.classList.add('is-shown');
    scene.play();
  }

  async function load() {
    try {
      const fonts = ['400 20px Newsreader', '600 20px "Hanken Grotesk"'].map((font) => document.fonts.load(font));
      const [{ createDeskScene }] = await Promise.all([
        import('./desk/scene.js'),
        Promise.race([Promise.allSettled(fonts), new Promise((resolve) => setTimeout(resolve, 2500))]),
      ]);
      const newScene = createDeskScene(canvas, {
        message: desk.message,
        reducedMotion,
        onFrame: () => { if (!newScene.isPlaying() && !dialog.open) placeLabels(labels, newScene, canvas.clientWidth); },
        onReady: () => {
          skip.hidden = true;
          section.classList.add('is-ready');
        },
      });
      await newScene.prepare();
      scene = newScene;
    } catch (error) {
      console.warn('The 3D desk could not start, so the labels are shown as a list.', error);
      showList();
      return;
    }
    addPointer();
    canvas.addEventListener('webglcontextlost', () => {
      scene = null;
      showList();
    });
    document.fonts.ready.then(() => scene?.redrawText());
    new ResizeObserver(() => scene?.resize()).observe(canvas);
    new IntersectionObserver(([entry]) => scene?.setVisible(entry.isIntersecting)).observe(section);
    new IntersectionObserver(([entry]) => { if (entry.isIntersecting) startEntrance(); }, { threshold: .45 }).observe(section);
  }

  skip.addEventListener('click', () => scene?.skip());

  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    load();
  }, { rootMargin: '100% 0px' });
  nearby.observe(section);
}
