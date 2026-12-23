// What the panel of each object on the desk says: a short overview, taken from the files in data/.
// The complete content is in the section or page that the panel's button leads to.

import { awards } from '../data/awards.js';
import { education } from '../data/education.js';
import { experience } from '../data/experience.js';
import { leadership } from '../data/leadership.js';
import { profile } from '../data/profile.js';
import { projects } from '../data/projects.js';
import { softSkills, toolkit } from '../data/skills.js';
import { pictures } from './pictures.js';
import { createSoftSkillPicture, createToolkitPicture } from './skills.js';

const MOST = 3; // entries in an overview

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

const createText = (className, text) => createElement('p', className, text);
const createList = (className, items) => createElement('ul', className, ...items);

function createImage(className, src, alt = '') {
  const image = createElement('img', className);
  image.alt = alt;
  image.src = src;
  return image;
}

function createShape(tag, attributes, ...children) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
  shape.append(...children);
  return shape;
}

// The entries marked with `featured: true`, or the first ones if there are none.
function getSelected(entries, most = MOST) {
  const featured = entries.filter((entry) => entry.featured);
  return (featured.length ? featured : entries).slice(0, most);
}

/* ---------- About me ---------- */

function createPortrait() {
  if (!profile.portrait) return createElement('div', 'panel-portrait is-empty', createText('', 'Portrait coming soon'));
  return createImage('panel-portrait', profile.portrait, `Portrait of ${profile.name}`);
}

function createIntroduction() {
  const [first, ...rest] = profile.introduction;
  return [
    createElement('div', 'panel-about',
      createPortrait(),
      createElement('div', '', createText('panel-lead', first), createText('panel-line', profile.role))),
    ...rest.map((text) => createText('panel-text', text)),
  ];
}

/* ---------- Education ---------- */

// A line that climbs from the first school to the current one, with a square above each name.
function createPath() {
  const width = 464;
  const last = education.length - 1;
  const points = education.map((entry, i) => [((i + .5) / education.length) * width, last ? 76 - (i / last) * 48 : 28]);
  const [startX, startY] = points[0];
  const [endX, endY] = points[last];
  let line = `M-10 ${startY + 14}C${startX * .5} ${startY + 14} ${startX * .6} ${startY} ${startX} ${startY}`;
  points.slice(1).forEach(([x, y], i) => {
    const [fromX, fromY] = points[i];
    line += `C${(fromX + x) / 2} ${fromY} ${(fromX + x) / 2} ${y} ${x} ${y}`;
  });
  return createShape('svg', { class: 'panel-path', viewBox: `0 0 ${width} 100`, 'aria-hidden': 'true' },
    createShape('path', { d: line }),
    createShape('path', { class: 'panel-path-ahead', d: `M${endX + 26} ${endY - 2}Q${endX + 50} ${endY - 6} ${width + 10} ${endY - 16}` }),
    ...points.map(([x, y], i) => {
      const size = i === last ? 32 : 18;
      return createShape('rect', { class: i === last ? 'is-now' : '', x: x - size / 2, y: y - size / 2, width: size, height: size, rx: i === last ? 4 : 2 });
    }));
}

function createEducation() {
  const now = education.at(-1);
  const stops = education.map((entry) => createElement('li', entry === now ? 'is-now' : '',
    createText('panel-strong', entry.shortName), createText('panel-line', entry.dates)));
  const current = createElement('div', 'panel-part', createElement('h4', 'panel-heading', now.name), createText('panel-line', now.study));
  if (now.status) current.append(createText('panel-status', now.status));
  return [createPath(), createElement('ol', 'panel-stops', ...stops), current];
}

/* ---------- Experience ---------- */

function createSnapshot({ title, role, organisation, photo, photoText, picture }) {
  let image;
  if (photo) {
    image = createImage('', photo, photoText);
  } else {
    image = createElement('canvas', '');
    image.width = 260;
    image.height = 220;
    image.setAttribute('aria-hidden', 'true');
    pictures[picture](image.getContext('2d'), image.width, image.height);
  }
  const text = organisation || role;
  return createElement('li', '',
    createElement('div', 'panel-photo', image),
    createText('panel-strong', title),
    ...(text ? [createText('panel-line', text)] : []));
}

/* ---------- Skills ---------- */

function createSkillGroup(title, entries, createPicture) {
  const shown = getSelected(entries);
  const head = createElement('div', 'panel-head', createElement('h4', 'panel-heading', title));
  if (shown.length < entries.length) head.append(createText('panel-line', `${shown.length} of ${entries.length}`));
  return [head, createList('panel-discs', shown.map((entry) => (
    createElement('li', '', createPicture(entry, 'panel-picture'), createText('panel-strong', entry.name))
  )))];
}

/* ---------- Projects ---------- */

// One project with its details, and the names of all the others.
function createProjects() {
  const [first] = getSelected(projects, 1);
  const others = projects.filter((project) => project !== first);
  const parts = [];
  const picture = first.deskPicture ?? first.picture;
  if (picture) parts.push(createElement('div', 'panel-feature', createImage('', picture)));
  parts.push(createElement('h4', 'panel-heading', first.title));
  if (first.role) parts.push(createText('panel-strong panel-role', first.role));
  if (first.description) parts.push(createText('panel-line', first.description));
  if (others.length) {
    parts.push(createElement('div', 'panel-part',
      createElement('h4', 'panel-label', 'More Projects'),
      createList('panel-names', others.map(({ title }) => createElement('li', '', title)))));
  }
  return parts;
}

/* ---------- Contact ---------- */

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

/* ---------- All overviews ---------- */

const createParts = {
  laptop: createIntroduction,
  notebook: createEducation,
  books: () => [
    createElement('div', 'panel-plinths', ...profile.interests.filter(({ picture }) => picture).map(({ picture }) => (
      createElement('div', '', createImage('', picture))
    ))),
    createText('panel-lead', profile.interestsSummary),
  ],
  frame: () => [
    createElement('h4', 'panel-label', 'Selected Achievements'),
    createList('panel-entries', getSelected(awards).map(({ title, place, year }) => createElement('li', '',
      createText('panel-award', title), createText('panel-line', [place, year].filter(Boolean).join(', '))))),
  ],
  organiser: () => [
    ...createSkillGroup('Technical Toolkit', toolkit, createToolkitPicture),
    ...createSkillGroup('Soft Skills', softSkills, createSoftSkillPicture),
  ],
  clipboard: () => [
    createElement('h4', 'panel-label', 'Selected Roles'),
    createList('panel-entries', getSelected(leadership, 2).map(({ role, group, place }) => createElement('li', '',
      createText('panel-heading', role), ...[group, place].filter(Boolean).map((line) => createText('panel-line', line))))),
  ],
  files: createProjects,
  phone: () => [createList('panel-contacts', profile.contacts.map(createContact))],
  board: () => [
    createElement('h4', 'panel-label', 'Selected Experiences'),
    createList('panel-photos', getSelected(experience).map(createSnapshot)),
  ],
};

// The overview of the object with this name on the desk.
export const createOverview = (name) => createParts[name]();
