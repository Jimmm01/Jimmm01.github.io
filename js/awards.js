// Awards & Certifications: gives every award of data/awards.js its place in the hall, turns on the
// lamps as visitors walk past, and shows one exhibit close up.

import { awards, certificates } from '../data/awards.js';
import { createButton, createElement, createIcon, createViewer, reducedMotion } from './viewer.js';

const LAMP_DELAY = 260; // milliseconds between two lamps
const PICTURES = 'assets/images/awards/';
const FRAMED = 'bronze-medal'; // hangs in a frame, without a plinth
const FRAMED_SIZE = { width: 1000, height: 1240 };
const PLINTH_SIZE = { width: 1200, height: 1000 };

const isFramed = ({ exhibit }) => exhibit === FRAMED;
const joinWords = (...words) => words.filter(Boolean).join(', ');
const createLight = (className) => createElement('i', className);

function createImage(className, src, alt, size) {
  const image = createElement('img', className);
  Object.assign(image, size, { alt, src });
  return image;
}

/* ---------- Exhibits ---------- */

// An illustration: the title next to it says what the award is.
const createExhibit = (award) => (
  createImage('exhibit', `${PICTURES}${award.exhibit ?? 'star'}.webp`, '', isFramed(award) ? FRAMED_SIZE : PLINTH_SIZE)
);

// Without a picture of the certificate, its title is on the paper.
function createCertificate({ title, image, alt = '' }) {
  if (!image) return createElement('span', 'certificate', createElement('span', '', title));
  return createElement('span', 'certificate has-image', createImage('', image, alt, {}));
}

const createStand = (certificate) => createElement('span', 'stand',
  createElement('span', 'stand-glass', certificate),
  createLight('stand-foot'),
  createLight('stand-plinth'));

const createWords = (title, details) => createElement('span', 'bay-words',
  createElement('span', 'bay-title', title),
  details && createElement('span', 'bay-place', details));

function createBay(className, words, exhibit, onClick) {
  const bay = createButton(`bay ${className}`.trim(), onClick,
    createLight('beam'), createLight('lamp'), words, createElement('span', 'bay-stage', createLight('pool'), exhibit));
  bay.setAttribute('aria-haspopup', 'dialog');
  return bay;
}

const createEmptyBay = () => createElement('div', 'bay is-empty',
  createWords('To be added'), createElement('span', 'bay-stage', createStand()));

/* ---------- Rows ---------- */

// Rows of three, and rows of two where one place would be left alone.
function getRows(count) {
  const rows = [];
  for (let left = count; left > 0; left -= rows.at(-1)) rows.push(left === 4 || left === 2 ? 2 : Math.min(3, left));
  return rows;
}

const createRow = (className, bays) => createElement('ul', `bays ${className}`, ...bays.map((bay) => createElement('li', '', bay)));

const createRows = (bays) => {
  const left = [...bays];
  return getRows(bays.length).map((count) => createRow(`is-${count}`, left.splice(0, count)));
};

/* ---------- Lamps ---------- */

// They come on one after another, when their place is well in view.
function startLamps(bays) {
  if (reducedMotion.matches) {
    bays.forEach((bay) => bay.classList.add('is-lit'));
    return;
  }
  let last = 0;
  const arrivals = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting && boundingClientRect.top > 0) continue;
      const now = performance.now();
      last = Math.max(now, last + LAMP_DELAY);
      setTimeout(() => target.classList.add('is-lit'), last - now);
      arrivals.unobserve(target);
    }
  }, { rootMargin: '0px 0px -22% 0px' });
  bays.forEach((bay) => arrivals.observe(bay));
}

/* ---------- One exhibit close up ---------- */

function createFacts(facts) {
  const known = Object.entries(facts).filter(([, value]) => value);
  return known.length > 0 && createElement('dl', 'view-facts', ...known.map(([name, value]) => (
    createElement('div', '', createElement('dt', '', name), createElement('dd', '', value)))));
}

function createTitle(text) {
  const title = createElement('h2', 'view-title', text);
  title.id = 'exhibit-title';
  return title;
}

const createNext = (title, onClick) => createButton('view-next', onClick,
  createElement('span', 'view-next-hint', 'Next'), createElement('span', 'view-next-name', title), createIcon('M6 3l5 5-5 5'));

export function startAwards(section) {
  const hall = section.querySelector('.hall');
  const room = section.querySelector('.certificates');
  const dialog = section.querySelector('.exhibit-view');
  // The award with the large place comes first
  const ordered = [...awards].sort((a, b) => Boolean(b.isLead) - Boolean(a.isLead));
  const hasLead = Boolean(ordered[0]?.isLead);

  const viewer = createViewer(dialog, { piece: '.exhibit, .certificate', name: 'exhibit', getPlace: (bay) => bay });

  function createViewLink({ text, to, isOutside }) {
    const link = createElement('a', 'view-link', text);
    link.href = to;
    if (isOutside) {
      link.target = '_blank';
      link.rel = 'noopener';
    } else {
      link.addEventListener('click', viewer.leave);
    }
    return link;
  }

  function showAward(index) {
    const award = ordered[index];
    const next = (index + 1) % ordered.length;
    viewer.open(awardBays[index], [
      createLight('beam'),
      createElement('div', 'view-stage', createLight('pool'), createExhibit(award)),
      createElement('div', 'view-words',
        createTitle(award.title),
        award.description && createElement('p', 'view-description', award.description),
        createFacts({ Organisation: award.place, Year: award.year, Type: award.kind }),
        award.link && createViewLink(award.link)),
      next !== index && createNext(ordered[next].title, () => showAward(next)),
    ], isFramed(award) ? 'is-framed' : '');
  }

  function showCertificate(index) {
    const certificate = certificates[index];
    const next = (index + 1) % certificates.length;
    viewer.open(certificateBays[index], [
      createLight('beam'),
      createElement('div', 'view-stage', createCertificate(certificate)),
      createElement('div', 'view-words',
        createTitle(certificate.title),
        createFacts({ 'Issued by': certificate.issuer, Date: certificate.date, 'Credential ID': certificate.id }),
        certificate.link && createViewLink({ text: 'View the credential', to: certificate.link, isOutside: true })),
      next !== index && createNext(certificates[next].title, () => showCertificate(next)),
    ], 'is-certificate');
  }

  const awardBays = ordered.map((award, index) => createBay(isFramed(award) ? 'is-framed' : '',
    createWords(award.title, joinWords(award.place, award.year)), createExhibit(award), () => showAward(index)));
  const certificateBays = certificates.map((certificate, index) => createBay('is-certificate',
    createWords(certificate.title, joinWords(certificate.issuer, certificate.date)), createStand(createCertificate(certificate)), () => showCertificate(index)));

  if (hasLead) hall.append(createRow('is-1 is-lead', awardBays.slice(0, 1)));
  hall.append(...createRows(awardBays.slice(hasLead ? 1 : 0)));
  room.append(...(certificates.length ? createRows(certificateBays) : [createRow('is-1', [createEmptyBay()])]));
  section.querySelector('.awards-hint').textContent = `Choose an award${certificates.length ? ' or a certificate' : ''} to step closer.`;
  startLamps([...awardBays, ...certificateBays]);
}
