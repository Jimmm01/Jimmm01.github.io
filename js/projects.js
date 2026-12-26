// The Projects section: a gallery of folders, and the view of one project that opens from its folder.
// Everything is built from data/projects.js, for any number of projects.
//
// Every open project has an address of its own, such as #project-code-rush. The address decides what
// is open, so links, the buttons on the page and the browser's Back and Forward buttons all agree.

import { projects } from '../data/projects.js';
import { toolkit } from '../data/skills.js';
import { holdPage } from './info-panel.js';
import { createToolkitPicture } from './skills.js';

const COLOURS = ['amber', 'blue', 'navy', 'teal'];
const ADDRESS = '#project-';
const RESTORE_DELAY = 500; // milliseconds after closing a project until the browser may restore scroll places again
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter(Boolean));
  return element;
}

const createText = (tag, className, text) => (text ? createElement(tag, className, text) : null);

function createIcon(path) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  icon.setAttribute('viewBox', '0 0 16 16');
  icon.setAttribute('aria-hidden', 'true');
  line.setAttribute('d', path);
  icon.append(line);
  return icon;
}

const getName = ({ name, title }) => name ?? title;
const getColour = (project) => project.colour ?? COLOURS[projects.indexOf(project) % COLOURS.length];
const getAddress = (project) => ADDRESS + getName(project).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

// The sculpture is decorative, because the name is always next to it.
function createPicture({ picture, isWide }, isLazy) {
  if (!picture) return createElement('div', 'folder-sheets', createElement('span'), createElement('span'));
  const image = createElement('img', `folder-picture${isWide ? ' is-wide' : ''}`);
  if (isLazy) image.loading = 'lazy';
  image.alt = '';
  image.src = picture;
  return image;
}

/* ---------- Inside a folder ---------- */

const createPart = (title, ...content) => createElement('section', 'project-part',
  createElement('h3', 'project-part-title', title), createElement('div', 'project-part-content', ...content));

const createList = (className, items) => createElement('ul', className, ...items);

function createTechnology(name) {
  const entry = toolkit.find((skill) => skill.name === name);
  const item = createElement('li', entry ? 'has-picture' : '', name);
  if (entry) item.prepend(createToolkitPicture(entry, 'project-tool-picture'));
  return item;
}

function createPhoto({ src, alt = '', caption }) {
  const image = createElement('img');
  image.loading = 'lazy';
  image.alt = alt;
  image.src = src;
  return createElement('li', '', createElement('figure', '', image, createText('figcaption', '', caption)));
}

function createLink({ text, url }) {
  const link = createElement('a', 'button', text);
  link.href = url;
  if (/^https?:/.test(url)) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return createElement('li', '', link);
}

// Only the parts that are filled in.
function createParts({ overview, role, contributions, dataset, process, technologies, outcome, images, links }) {
  const has = (list) => list?.length > 0;
  return [
    overview && createPart('Overview', createElement('p', 'project-lead', overview)),
    (role || has(contributions)) && createPart(has(contributions) ? 'My role and contributions' : 'My role',
      createText('p', 'project-role', role),
      has(contributions) && createList('project-bands', contributions.map((text) => createElement('li', '', text)))),
    dataset && createPart('Dataset', createElement('p', 'project-lead', dataset)),
    process && createPart('Process and challenges', createElement('p', 'project-text', process)),
    has(technologies) && createPart('Technologies and tools', createList('project-tools', technologies.map(createTechnology))),
    outcome && createPart('Outcome', createElement('p', 'project-text', outcome)),
    has(images) && createPart('Images', createList('project-photos', images.map(createPhoto))),
    has(links) && createPart(links.length > 1 ? 'Links' : 'Link', createList('project-links', links.map(createLink))),
  ].filter(Boolean);
}

/* ---------- The gallery ---------- */

// A project with nothing inside yet is a closed folder that only shows its name.
function createFolder(project, index) {
  const { kind, subtitle, role, description } = project;
  const canOpen = createParts(project).length > 0;
  const name = createElement('h3', 'folder-name', getName(project));
  name.id = `folder-name-${index}`;
  const text = createElement('div', 'folder-text',
    createText('p', 'folder-role', role),
    createText('p', 'folder-description', description),
    canOpen && createElement('p', 'folder-open', createElement('span', 'folder-sign', createIcon('M8 2v12M2 8h12')), 'Open project'));
  text.id = `folder-text-${index}`;

  const folder = createElement(canOpen ? 'a' : 'div', 'folder',
    createElement('div', 'folder-back', createText('p', 'folder-tab', kind)),
    createElement('div', 'folder-stage', createPicture(project, true)),
    createElement('div', 'folder-low',
      createElement('div', 'folder-paper'),
      createElement('div', 'folder-front', createElement('div', '', name, createText('p', 'folder-subtitle', subtitle)), text)));
  if (canOpen) {
    folder.href = getAddress(project);
    folder.setAttribute('aria-labelledby', name.id);
    folder.setAttribute('aria-describedby', text.id);
  }
  return createElement('li', `is-${getColour(project)}`, folder);
}

/* ---------- One project ---------- */

function createView(project, next) {
  const back = createElement('a', 'project-back', createIcon('M10 3L5 8l5 5'), 'All projects');
  back.href = '#projects';
  const title = createElement('h2', 'project-title', getName(project));
  title.id = 'project-title';
  title.tabIndex = -1;
  title.autofocus = true;

  const view = [
    createElement('div', 'project-stage',
      back,
      createElement('div', 'project-names', title, createText('p', 'project-subtitle', project.subtitle)),
      createElement('div', 'project-picture', createPicture(project))),
    createElement('div', 'project-paper', ...createParts(project)),
  ];
  if (next) {
    const link = createElement('a', `project-next is-${getColour(next)}`,
      createText('span', 'project-next-tab', next.kind),
      createElement('span', 'project-next-body', createElement('span', 'project-next-hint', 'Next project'), createElement('span', 'project-next-name', getName(next))));
    link.href = getAddress(next);
    view.push(link);
  }
  return view;
}

const isModified = (event) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey; // opens a new tab

export function startProjects(section) {
  const page = document.documentElement;
  const list = section.querySelector('.folders');
  const dialog = section.querySelector('.project');
  list.append(...projects.map(createFolder));
  const folders = [...list.querySelectorAll('.folder')];
  const openable = projects.filter((_, index) => folders[index].href);
  const getFolder = (project) => folders[projects.indexOf(project)];

  let wanted = null; // the project that the address asks for
  let shown = null; // the project that is on the screen
  let movement = null;
  let isLeaving = false;
  let origin = null; // the link that opened the project, when it is in another section

  function draw(project) {
    if (project === shown) return;
    const previous = shown;
    shown = project;
    if (project) {
      const next = openable[(openable.indexOf(project) + 1) % openable.length];
      dialog.className = `project is-${getColour(project)}${project.isWide && project.picture ? ' is-wide' : ''}`;
      dialog.replaceChildren(...createView(project, next === project ? null : next));
      if (!dialog.open) {
        holdPage(true);
        dialog.showModal();
      }
      if (origin?.closest('.is-leadership')) dialog.querySelector('.project-back').lastChild.textContent = 'Back to Leadership';
      dialog.scrollTop = 0;
      dialog.querySelector('.project-title').focus({ preventScroll: true });
    } else {
      dialog.close();
      dialog.replaceChildren();
      holdPage(false);
      const start = origin ?? getFolder(previous);
      const edge = origin ? 0 : .3; // a folder also needs room to shrink into
      origin = null;
      const { top, bottom } = start.getBoundingClientRect();
      if (bottom < innerHeight * edge || top > innerHeight * (1 - edge)) start.scrollIntoView({ block: 'center', behavior: 'instant' });
      start.focus({ preventScroll: true });
      setTimeout(() => { if (!wanted) history.scrollRestoration = 'auto'; }, RESTORE_DELAY);
    }
  }

  // Marks what moves, for css/projects.css.
  function mark(folder, isOpening, isClosing) {
    folders.forEach((other) => other.classList.toggle('is-moving', other === folder));
    page.classList.toggle('is-opening-project', isOpening);
    page.classList.toggle('is-closing-project', isClosing);
  }

  // The folder grows into the view, or the view shrinks back into the folder. From one project to the
  // next, and from a link in another section, the view fades. When another movement starts before this one, only the last one counts.
  function show(project, isInstant = false) {
    if (project === wanted) return;
    wanted = project;
    movement?.skipTransition();
    movement = null;
    mark(null, false, false);
    if (project === shown) return;
    if (!document.startViewTransition || reducedMotion.matches || isInstant) {
      draw(project);
      return;
    }

    const isOpening = !shown;
    const isClosing = !project;
    const hasFolder = !origin && (isOpening || isClosing);
    const folder = hasFolder ? getFolder(project ?? shown) : null;
    mark(isOpening ? folder : null, hasFolder && isOpening, hasFolder && isClosing);
    const current = document.startViewTransition(() => {
      if (movement !== current) return;
      draw(project);
      mark(isClosing ? folder : null, hasFolder && isOpening, hasFolder && isClosing);
    });
    movement = current;
    current.ready.catch(() => {}); // skipped, because another one started
    current.finished.catch(() => {}).then(() => {
      if (movement !== current) return;
      movement = null;
      mark(null, false, false);
    });
  }

  const getProject = () => openable.find((project) => getAddress(project) === location.hash) ?? null;

  function followAddress(event) {
    isLeaving = false;
    show(getProject(), event?.hasUAVisualTransition); // some browsers move the page themselves
  }

  // `from` is the link in another section, and stays empty for a folder in the gallery.
  function openAddress(hash, from = null) {
    if (wanted) return; // pressed twice
    origin = from;
    history.scrollRestoration = 'manual'; // the browser would move the page behind the view
    history.pushState({ isFromGallery: true }, '', hash);
    followAddress();
  }

  // One step back when the visitor came from the gallery or a link on the page, and otherwise the gallery takes this place
  // in the history.
  function leave() {
    if (isLeaving || !wanted) return; // pressed twice
    if (history.state?.isFromGallery) {
      isLeaving = true;
      history.back();
      return;
    }
    history.replaceState(null, '', '#projects');
    followAddress();
  }

  list.addEventListener('click', (event) => {
    const folder = event.target.closest('a.folder');
    if (!folder || isModified(event)) return;
    event.preventDefault();
    openAddress(folder.hash);
  });

  // Links to a project in other sections, such as the hackathon in Leadership
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#project-"]');
    if (!link || section.contains(link) || isModified(event)) return;
    event.preventDefault();
    openAddress(link.hash, link);
  });

  dialog.addEventListener('click', (event) => {
    const link = event.target.closest('.project-back, .project-next');
    if (!link || isModified(event)) return;
    event.preventDefault();
    if (link.matches('.project-back')) {
      leave();
      return;
    }
    history.replaceState(history.state, '', link.hash); // so the Back button still leads to the gallery
    followAddress();
  });

  dialog.addEventListener('cancel', (event) => {
    if (event.target !== dialog) return;
    event.preventDefault();
    leave();
  });
  // Browsers may close the view themselves when Escape is pressed twice.
  dialog.addEventListener('close', () => {
    if (shown && !dialog.open) leave();
  });

  addEventListener('popstate', followAddress);
  addEventListener('hashchange', followAddress);
  show(getProject(), true);
}
