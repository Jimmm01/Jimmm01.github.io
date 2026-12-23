// About me: loads the 3D desk when visitors come near it, keeps a label on each object
// and opens the matching panel. Without 3D graphics the labels become a simple list of buttons.

import { awards } from '../data/awards.js';
import { desk } from '../data/desk.js';
import { education } from '../data/education.js';
import { leadership } from '../data/leadership.js';
import { profile } from '../data/profile.js';
import { projects } from '../data/projects.js';
import { softSkills, toolkit } from '../data/skills.js';
import { createInfoPanel } from './info-panel.js';
import { createToolkitPicture } from './skills.js';

const FINGER = 16; // how far beside an object a tap still counts, in pixels
const LEAVE_TIME = 620; // milliseconds the camera has to reach the board
const PATIENCE = 2500; // milliseconds a link waits for the 3D desk before its panel opens without it
const JUMP_TIME = 3000; // milliseconds after a link in which the page may still be on its way
const STEM = 14; // the shortest line between a label and its object
// `below` hangs the label under its object and `on` puts it right on it, without a line.
// `align` is where the line meets the label, from 0 (left) to 1 (right).
// Labels are placed in this order. On phones they lean to the side, so they fit in rows
// without covering each other's lines.
const PLACES = {
  desk: {
    board: { align: .5, on: true },
    laptop: { align: .5 }, notebook: { align: .5, below: true }, clipboard: { align: .5, below: true }, phone: { align: .3, below: true },
    frame: { align: .6 }, organiser: { align: .5 }, files: { align: .4 }, books: { align: .3 },
  },
  short: {
    board: { align: .5, on: true },
    laptop: { align: .8 }, frame: { align: .95 }, organiser: { align: .5 }, files: { align: -.05 },
    notebook: { align: .9, below: true }, clipboard: { align: .75, below: true }, phone: { align: .5, below: true }, books: { align: .3, below: true },
  },
  compact: {
    board: { align: 1.2, on: true },
    laptop: { align: 1.14 }, frame: { align: 1.06 }, organiser: { align: .72 }, files: { align: .15 },
    notebook: { align: .95, below: true }, phone: { align: .52, below: true }, clipboard: { align: .75, below: true }, books: { align: .6, below: true },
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

// A button at the end of a panel that leads to the full section.
function createSectionLink(id, text) {
  const link = createElement('a', 'button panel-more', text);
  link.href = `#${id}`;
  return link;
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
  books: () => [createElement('ul', 'panel-tags', ...profile.interests.map(({ title }) => createElement('li', '', title)))],
  frame: () => [createEntries(awards.map(({ title, place, year }) => ({ heading: title, lines: [place], date: year })))],
  organiser: () => [
    createElement('h4', 'panel-heading', 'Technical Toolkit'),
    createElement('ul', 'panel-skills', ...toolkit.map((entry) => createElement('li', '',
      createToolkitPicture(entry, 'panel-picture'),
      createElement('div', '', createText('panel-strong', entry.name), createText('panel-line', entry.category)),
    ))),
    createElement('h4', 'panel-heading panel-next', 'Soft Skills'),
    createElement('ul', 'panel-tags', ...softSkills.map(({ name }) => createElement('li', '', name))),
    createSectionLink('skills', 'See the Skills section'),
  ],
  clipboard: () => [createEntries(leadership.map(({ role, group, place }) => ({ heading: role, lines: [group, place] })))],
  files: () => [createEntries(projects.map(({ title, description }) => ({ heading: title, lines: [description || 'Details to be added'] })))],
  phone: () => [createElement('ul', 'panel-contacts', ...profile.contacts.map(createContact))],
};

// The photo for the frame on the wall. Without it, the rest of the room still works.
async function loadPortrait() {
  if (!profile.portrait) return null;
  const image = new Image();
  image.src = profile.portrait;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/* ---------- Labels ---------- */

function createLabels(list) {
  const labels = {};
  for (const [name, { label, page }] of Object.entries(desk.objects)) {
    const element = createElement(page ? 'a' : 'button', 'desk-label', label);
    if (page) {
      element.href = page;
    } else {
      element.type = 'button';
      element.setAttribute('aria-haspopup', 'dialog');
    }
    labels[name] = element;
    list.append(createElement('li', '', element));
  }
  return labels;
}

// Puts each label by its object. Where two would touch, the later one slides aside while its
// line still reaches the object, and otherwise moves further away.
function placeLabels(labels, scene, width) {
  const margin = 10;
  const space = 6;
  const placed = [];
  const findOverlap = ({ left, top, width: w, height: h }) => placed.find((box) => (
    left < box.left + box.width + space && box.left < left + w + space && top < box.top + box.height + space && box.top < top + h + space
  ));
  const places = PLACES[scene.getLayout()];
  const items = Object.entries(places).map(([name, { align, below: isBelow = false, on: isOn = false }]) => {
    const button = labels[name];
    const { x, y } = scene.getAnchor(name, isBelow);
    return { button, x, y, align, isBelow, isOn, width: button.offsetWidth, height: button.offsetHeight };
  });

  for (const item of items) {
    const { width: w, height: h } = item;
    let left = clamp(item.x - item.width * item.align, margin, width - margin - item.width);
    const gap = item.isOn ? -item.height / 2 : STEM;
    let top = item.isBelow ? item.y + gap : item.y - gap - item.height;
    for (let tries = 0; tries < placed.length; tries++) {
      const other = findOverlap({ left, top, width: w, height: h });
      if (!other) break;
      const aside = [other.left - w - space, other.left + other.width + space].find((x) => (
        x >= margin && x + w <= width - margin && item.x >= x + margin && item.x <= x + w - margin
        && !findOverlap({ left: x, top, width: w, height: h })
      ));
      if (aside !== undefined) left = aside;
      else top = item.isBelow ? other.top + other.height + space : other.top - h - space;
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

// The Experience page leaves a note, so the entrance does not play again on the way back.
function takeReturn() {
  try {
    const isReturning = sessionStorage.getItem('was-at-experience') !== null;
    sessionStorage.removeItem('was-at-experience');
    return isReturning;
  } catch {
    return false; // storage can be switched off
  }
}

// "Back to Digital Desk" also works for a visitor who opened Experience from another section.
function takeRequest() {
  try {
    const isAsked = sessionStorage.getItem('show-desk') !== null;
    sessionStorage.removeItem('show-desk');
    return isAsked;
  } catch {
    return false; // storage can be switched off
  }
}

function showDesk(section) {
  const { top, bottom } = section.getBoundingClientRect();
  if (top < innerHeight / 2 && bottom > innerHeight / 2) return; // already in view
  section.scrollIntoView({ behavior: 'instant' });
}

// The object that stands in for a section that is not on the page yet, for a link such as '#skills'.
function findStandIn(hash) {
  const id = hash.slice(1);
  if (!id || document.getElementById(id)) return null;
  return Object.keys(desk.objects).find((name) => desk.objects[name].section === id) ?? null;
}

const waitForFrame = () => new Promise(requestAnimationFrame);

// `navigation` is the menu, which shows the section whose panel a link has opened.
export function startAboutDesk(section, navigation) {
  const canvas = section.querySelector('.desk-scene');
  const intro = section.querySelector('.desk-intro');
  const skip = section.querySelector('.desk-skip');
  const dialog = section.querySelector('.panel');
  const labels = createLabels(section.querySelector('.desk-labels'));
  const names = Object.keys(labels);
  let scene = null;
  let hasStarted = false;
  let returnTimer = 0;
  let opened = null; // the object whose panel is open
  let requested = null; // the object that a link has asked for
  let lastJump = location.hash ? 0 : -Infinity; // when a link last sent the page to a section
  const isReturning = takeReturn();
  let isAskedFor = takeRequest();
  if (isAskedFor) history.scrollRestoration = 'manual'; // the browser would go back to the other section

  const panel = createInfoPanel(dialog, () => {
    opened = null;
    scene?.setOpened(null);
    navigation.showCurrent();
  });

  // The camera moves in to the board, then its page opens.
  function openPage(name) {
    const { page } = desk.objects[name];
    if (!scene || reducedMotion.matches) {
      location.href = page;
      return;
    }
    if (section.classList.contains('is-leaving')) return;
    section.classList.add('is-leaving');
    scene.setHovered(null);
    scene.setOpened(name);
    setTimeout(() => { location.href = page; }, LEAVE_TIME);
    returnTimer = setTimeout(comeBack, 8000); // in case the page could not be opened
  }

  function comeBack() {
    clearTimeout(returnTimer);
    if (!section.classList.contains('is-leaving')) return;
    section.classList.remove('is-leaving');
    scene?.reset();
  }

  function openObject(name) {
    if (desk.objects[name].page) {
      openPage(name);
      return;
    }
    opened = name;
    scene?.setHovered(null);
    labels[name].focus({ preventScroll: true }); // the panel gives the focus back to this label
    panel.open({ heading: desk.objects[name].title, parts: createPanelParts[name](), getLabelElement: () => labels[name] });
    if (scene) lookAt(name);
  }

  // Brings the object to the middle of the space that the panel leaves free.
  function lookAt(name) {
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

  /* Links to sections that are not built yet */

  // Goes to the desk and opens the object there. At the start of a visit the page jumps to the
  // desk, and otherwise it scrolls.
  async function openFromLink(name, isJump = false) {
    requested = name;
    if (!isJump) section.scrollIntoView();
    if (hasStarted) scene?.skip();

    const start = performance.now();
    let top = null;
    let stillFrames = 0;
    let isReady = false;
    while (stillFrames < 5 || !isReady) {
      if (isJump) section.scrollIntoView({ behavior: 'instant' });
      await waitForFrame();
      if (requested !== name || dialog.open) return; // another link or object was faster
      const box = section.getBoundingClientRect();
      const isInView = box.top < innerHeight / 2 && box.bottom > 0; // the list without 3D graphics is short
      stillFrames = isInView && Math.abs(box.top - top) < 1 ? stillFrames + 1 : 0;
      top = box.top;
      const waited = performance.now() - start;
      isReady = section.classList.contains('is-ready') || waited > PATIENCE;
      if (!isInView && waited > PATIENCE) { // the visitor has scrolled somewhere else
        requested = null;
        return;
      }
    }
    requested = null;
    openObject(name);
    navigation.showLink(`#${desk.objects[name].section}`);
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    lastJump = performance.now();
    const name = findStandIn(link.hash);
    if (!name) return;
    event.preventDefault();
    openFromLink(name);
  });

  // A link inside the panel closes the panel first, because the page cannot scroll behind it.
  dialog.addEventListener('click', async (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    await panel.close();
    const heading = target.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    target.scrollIntoView();
  });

  // A link from another page, or an address that was typed in. The address then becomes the desk's,
  // so that a reload does not open the panel again.
  function followAddress() {
    const name = findStandIn(location.hash);
    if (!name) return;
    history.replaceState(history.state, '', '#about');
    openFromLink(name, true);
  }
  addEventListener('hashchange', followAddress);
  followAddress();

  names.forEach((name) => {
    labels[name].addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // a link can open in a new tab
      event.preventDefault();
      openObject(name);
    });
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
    // The list is shorter than the desk, so a link that is still scrolling has to aim again.
    if (performance.now() - lastJump < JUMP_TIME) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  function startEntrance() {
    if (!scene || hasStarted) return;
    hasStarted = true;
    skip.hidden = reducedMotion.matches;
    canvas.classList.add('is-shown');
    if (isReturning || requested || opened) scene.finish();
    else scene.play();
    if (opened) lookAt(opened);
  }

  async function load() {
    try {
      const fonts = ['400 20px Newsreader', '600 20px "Hanken Grotesk"'].map((font) => document.fonts.load(font));
      const [{ createDeskScene }, portrait] = await Promise.all([
        import('./desk/scene.js'),
        loadPortrait(),
        Promise.race([Promise.allSettled(fonts), new Promise((resolve) => setTimeout(resolve, 2500))]),
      ]);
      const newScene = createDeskScene(canvas, {
        message: desk.message,
        portrait,
        reducedMotion,
        getHeadingBottom: () => intro.offsetTop + intro.offsetHeight,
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
  // Browsers can keep this page in memory while the visitor is on the Experience page.
  addEventListener('pageshow', (event) => {
    if (event.persisted) isAskedFor = takeRequest();
    if (isAskedFor) showDesk(section);
    isAskedFor = false;
    setTimeout(() => { history.scrollRestoration = 'auto'; }, 500); // sooner, and the browser moves the page back
    if (!event.persisted) return;
    takeReturn();
    comeBack();
  });

  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    load();
  }, { rootMargin: '100% 0px' });
  nearby.observe(section);
}
