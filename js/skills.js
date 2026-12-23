// The Skills section: the Technical Toolkit ring with its details panel, and the Soft Skills
// gallery. Everything is built from data/skills.js, for any number of entries.

import { softSkills, toolkit } from '../data/skills.js';
import { createSkillRing } from './skill-ring.js';

const LEARNING = 'Currently Learning';
const FIGURE = 'assets/images/skills/figure.webp'; // for a soft skill without a picture of its own
const CIRCLES = [ // behind the pictures: the wall and the table
  ['#F6EAD2', '#E8D5B0'], ['#2C66F5', '#1F52D2'], ['#EBA23A', '#D68D25'],
  ['#8FD0C0', '#74BBAA'], ['#B2CBFE', '#93B3F5'], ['#C9512A', '#AE421F'],
];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const oneColumn = matchMedia('(max-width: 599px)');

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

// Every picture is decorative, because the name is always next to it.
function createImage(className, src, size) {
  const image = createElement('img', className);
  image.loading = 'lazy';
  image.width = size;
  image.height = size;
  image.alt = '';
  image.src = src;
  return image;
}

function createLink(className, href, ...children) {
  const link = createElement('a', className, ...children);
  link.href = href;
  if (/^https?:/.test(href)) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return link;
}

/* ---------- Technical Toolkit ---------- */

// The sculpture in its circle, or the first letter for an entry without a picture.
// The Skills object on the desk uses these as well.
export function createToolkitPicture(entry, className) {
  const [wall, table] = CIRCLES[toolkit.indexOf(entry) % CIRCLES.length];
  const picture = createElement('div', className, entry.picture
    ? createImage('', entry.picture, 460)
    : createElement('span', 'toolkit-letter', [...entry.name][0].toUpperCase()));
  picture.setAttribute('aria-hidden', 'true');
  picture.style.background = `linear-gradient(${wall} 60%, ${table} 60%)`;
  return picture;
}

// The same for a soft skill, with its wooden figures. Only the desk uses this one.
export function createSoftSkillPicture(entry, className) {
  const [wall, table] = CIRCLES[(softSkills.indexOf(entry) + 3) % 5];
  const picture = createElement('div', className, createImage('', entry.picture || FIGURE, 820));
  picture.setAttribute('aria-hidden', 'true');
  picture.style.background = `linear-gradient(${wall} 60%, ${table} 60%)`;
  return picture;
}

function createUse({ title, role, text, link, linkText = 'Find out more' }) {
  const use = createElement('li', '', createElement('p', 'toolkit-use', title));
  use.append(...[role, text].filter(Boolean).map((line) => createElement('p', 'toolkit-line', line)));
  if (link) use.append(createLink('toolkit-link', link, linkText));
  return use;
}

function createDetails(entry, index) {
  const isLearning = entry.category === LEARNING;
  const { uses = [] } = entry;
  return createElement('div', 'toolkit-detail',
    createElement('h4', 'toolkit-skill', entry.name),
    createElement('div', 'toolkit-facts',
      createElement('p', `toolkit-category${isLearning ? ' is-learning' : ''}`, entry.category),
      createElement('p', 'toolkit-count', `${index + 1} of ${toolkit.length}`)),
    createElement('p', 'toolkit-description', entry.description ?? ''),
    createElement('h5', 'toolkit-heading', isLearning ? 'Where I’m learning it' : 'Where I learned and used it'),
    uses.length
      ? createElement('ul', 'toolkit-uses', ...uses.map(createUse))
      : createElement('p', 'toolkit-line', 'Details to be added'));
}

// All details lie on top of each other and one is visible, so the panel is always as tall as the
// longest one and the page does not move.
function startToolkit(section) {
  if (!toolkit.length) return;
  const panel = section.querySelector('.toolkit-details');
  const hint = section.querySelector('.toolkit-hint');
  const details = toolkit.map(createDetails);
  panel.append(...details);
  const entries = toolkit.map(({ name, category }) => ({ name, isLearning: category === LEARNING }));

  createSkillRing(section.querySelector('.ring'), panel, entries, {
    createPicture: (index) => createToolkitPicture(toolkit[index], 'ring-picture'),
    onShow: (current, amount) => details.forEach((detail, index) => {
      detail.classList.toggle('is-shown', index === current);
      detail.style.opacity = Math.max(.32, amount * 2 - 1);
    }),
    onFit: (places) => {
      hint.textContent = places < toolkit.length ? `Turn the ring to see all ${toolkit.length}, or choose a name.` : 'Turn the ring, or choose a name.';
    },
  });
}

/* ---------- Soft Skills ---------- */

function createExperience({ title, role, place, link }) {
  return createElement('li', '',
    link ? createLink('soft-experience', link, title) : createElement('span', 'soft-experience', title),
    createElement('p', 'soft-role', [role || 'Role to be added', place].filter(Boolean).join(', ')));
}

function createSoftDetails({ name, experiences = [] }) {
  return [
    createElement('p', 'soft-chosen', name),
    createElement('p', 'soft-heading', 'Where I’ve used it'),
    experiences.length
      ? createElement('ul', 'soft-experiences', ...experiences.map(createExperience))
      : createElement('p', 'soft-role', 'To be added'),
  ];
}

// The details stand beside the scenes, and on phones they open under the chosen scene.
function startSoftSkills(section) {
  const aside = section.querySelector('.soft-aside');
  const list = section.querySelector('.scenes');
  const details = createElement('div', 'soft-details');
  details.id = 'soft-details';
  const live = createElement('div', 'soft-live', details);
  live.setAttribute('aria-live', 'polite');
  aside.append(live);
  let chosen = 0;

  const scenes = softSkills.map(({ name, picture }, index) => {
    const button = createElement('button', 'scene-button', name);
    button.type = 'button';
    button.setAttribute('aria-controls', details.id);
    button.addEventListener('click', () => choose(index === chosen ? null : index));
    return {
      button,
      item: createElement('li', 'scene',
        createElement('div', 'scene-disc', createImage('scene-picture', picture || FIGURE, 820), createElement('span', 'scene-sign')),
        createElement('h4', 'scene-name', button)),
    };
  });

  function placeDetails() {
    details.hidden = chosen === null;
    if (oneColumn.matches && chosen !== null) scenes[chosen].item.append(details);
    else live.append(details);
  }

  function choose(index) {
    chosen = index;
    scenes.forEach(({ button, item }, i) => {
      item.classList.toggle('is-chosen', i === chosen);
      button.setAttribute('aria-expanded', String(i === chosen));
    });
    if (chosen !== null) details.replaceChildren(...createSoftDetails(softSkills[chosen]));
    placeDetails();
    if (chosen !== null && !reducedMotion.matches) details.animate([{ opacity: 0 }, { opacity: 1 }], 260);
  }

  list.append(...scenes.map(({ item }) => item));
  choose(softSkills.length ? 0 : null);
  oneColumn.addEventListener('change', placeDetails);

  // On a low screen the column scrolls until its end can be read, and then stays.
  const fitAside = () => aside.style.setProperty('--top', `${Math.min(0, innerHeight - aside.offsetHeight)}px`);
  new ResizeObserver(fitAside).observe(aside);
  addEventListener('resize', fitAside);
}

export function startSkills(section) {
  startToolkit(section.querySelector('.toolkit'));
  startSoftSkills(section.querySelector('.soft'));
}
