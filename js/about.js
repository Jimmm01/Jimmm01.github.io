// About me: hangs the photos of data/about.js on the wall, opens one close up, and tells the story
// as questions and answers.

import { intro, photos, story } from '../data/about.js';
import { profile } from '../data/profile.js';
import { pictures } from './pictures.js';
import { createButton, createElement, createIcon, createViewer } from './viewer.js';

const FRAMES = ['walnut', 'brass', 'white', 'walnut', 'white', 'brass'];
const SNAPSHOT = { width: 390, height: 330 };
const phone = matchMedia('(max-width: 699px)');
const tablet = matchMedia('(max-width: 1099px)');

const createText = (className, text) => createElement('p', className, text);

function createImage(src, alt, { width, height }) {
  const image = createElement('img');
  image.width = width;
  image.height = height;
  image.alt = alt;
  image.src = src;
  return image;
}

/* ---------- The wall ---------- */

function createFrame({ src, alt, shape }, index, onClick) {
  const image = createImage(src, alt, { width: 1000, height: Math.round(1000 / shape) });
  const frame = createButton(`photo-frame is-${FRAMES[index % FRAMES.length]}`, onClick, createElement('span', 'photo-mat', image));
  frame.style.setProperty('--shape', shape);
  return frame;
}

// How many photos hang in each row below the first one. Rows of two lengths take turns, and no
// photo is left alone in the last row.
function getRows(count) {
  const lengths = phone.matches ? [2, 1] : tablet.matches ? [2, 3] : [3, 2];
  const rows = [];
  for (let left = count; left > 0; left -= rows.at(-1)) {
    let length = lengths[rows.length % 2];
    if (left - length === 1 && !phone.matches) length = left <= 4 && length === 2 ? 3 : length;
    rows.push(Math.min(length, left));
  }
  return rows;
}

function startWall(wall, dialog) {
  const viewer = createViewer(dialog, { piece: '.photo-frame', name: 'photo', getPlace: (index) => wall.querySelectorAll('.photo-item')[index] });
  const items = photos.map((photo, index) => {
    const frame = createFrame(photo, index, () => show(index));
    frame.classList.add('photo-item');
    frame.setAttribute('aria-label', `Open photo: ${photo.alt}`);
    return frame;
  });

  function show(index) {
    const photo = photos[index];
    const frame = createFrame(photo, index, () => {});
    frame.disabled = true;
    const caption = createText('photo-caption', photo.caption);
    const parts = [caption];
    if (photos.length > 1) {
      caption.append(createElement('span', 'photo-count', `${index + 1} of ${photos.length}`));
      const createStep = (label, path, step) => {
        const button = createButton('photo-step', () => show((index + step + photos.length) % photos.length), createIcon(path));
        button.setAttribute('aria-label', label);
        return button;
      };
      parts.unshift(createStep('Previous photo', 'M10 3L5 8l5 5', -1));
      parts.push(createStep('Next photo', 'M6 3l5 5-5 5', 1));
    }
    viewer.open(index, [createElement('div', 'photo-stage', frame), createElement('div', 'photo-foot', ...parts)]);
  }

  const title = createElement('h2', 'about-title', 'About me');
  title.id = 'about-title';
  const introduction = createElement('div', 'photo-intro', title, createText('about-lead', intro.lead), createText('about-text', intro.text));

  function arrange() {
    const [first, ...others] = items;
    const rows = [createElement('div', 'photo-row is-first', introduction, first)];
    for (const length of getRows(others.length)) {
      const kind = length === 1 ? ' is-single' : length === 2 ? ' is-pair' : '';
      rows.push(createElement('div', `photo-row${kind}`, ...others.splice(0, length)));
    }
    wall.replaceChildren(...rows);
  }

  arrange();
  phone.addEventListener('change', arrange);
  tablet.addEventListener('change', arrange);
}

/* ---------- The story ---------- */

const createStops = (stops) => createElement('ol', 'stops', ...stops.map(({ title, text }) => (
  createElement('li', '', createElement('h4', '', title), createText('', text))
)));

const createSculptures = () => createElement('ul', 'sculptures', ...profile.interests.filter(({ picture }) => picture).map(({ title, picture }) => (
  createElement('li', '', createImage(picture, '', { width: 560, height: 560 }), title.replace(/ \(.*/, '')) // without the short name
)));

function createSnapshot({ picture, text }) {
  const canvas = createElement('canvas');
  Object.assign(canvas, SNAPSHOT);
  canvas.setAttribute('aria-hidden', 'true');
  pictures[picture](canvas.getContext('2d'), SNAPSHOT.width, SNAPSHOT.height);
  return createElement('li', '', canvas, createText('', text));
}

function createLink({ text, to }) {
  const link = createElement('a', 'chapter-link', text);
  link.href = to;
  return link;
}

// The link alone does not answer the question.
const hasAnswer = ({ quote, stops, pictures: drawings, hasInterests, text }) => (
  Boolean(quote || stops?.length || drawings?.length || hasInterests || text?.length)
);

function createChapter({ question, colour, quote, stops, pictures: drawings, hasInterests, text = [], link }) {
  return createElement('div', `chapter is-${colour}${quote ? ' has-quote' : ''}`,
    createElement('h3', 'chapter-question', question),
    createElement('div', 'chapter-answer',
      quote && createText('chapter-quote', quote),
      stops?.length && createStops(stops),
      hasInterests && createSculptures(),
      drawings?.length && createElement('ul', 'snapshots', ...drawings.map(createSnapshot)),
      ...text.map((paragraph) => createText('', paragraph)),
      link && createLink(link)));
}

export function startAbout(section) {
  startWall(section.querySelector('.photo-rows'), section.querySelector('.photo-view'));
  section.querySelector('.story').append(...story.filter(hasAnswer).map(createChapter));
}
