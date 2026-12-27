// About me: hangs the photos of data/about.js in the gallery on the wall, opens one close up, and
// tells the story as questions and answers.

import { intro, photoPlaces, photos, story } from '../data/about.js';
import { pictures } from './pictures.js';
import { createButton, createElement, createIcon, createViewer } from './viewer.js';

const FRAMES = ['brass', 'walnut', 'white']; // the middle one is the largest on wide screens
const SNAPSHOT = { width: 390, height: 330 };
const phone = matchMedia('(max-width: 699px)');

const createText = (className, text) => createElement('p', className, text);

/* ---------- The gallery ---------- */

const getFrameClass = (index) => `photo-frame is-${FRAMES[index % FRAMES.length]}`;

function createFrame({ src, alt, shape }, index, onClick) {
  const image = createElement('img');
  image.width = 1000;
  image.height = Math.round(1000 / shape);
  image.alt = alt;
  image.src = src;
  const frame = createButton(getFrameClass(index), onClick, createElement('span', 'photo-mat', createElement('span', 'photo-print', image)));
  frame.style.setProperty('--shape', shape);
  return frame;
}

// Shows a part of the photo in its frame on the wall
function cropPhoto(frame, { shape, zoom, focus }) {
  frame.style.setProperty('--shape', shape);
  frame.style.setProperty('--zoom', zoom);
  frame.style.setProperty('--focus', focus);
}

const createEmptyFrame = (index) => createElement('div', `${getFrameClass(index)} is-empty`,
  createElement('span', 'photo-mat', createElement('span', 'photo-empty', 'To be added')));

function startGallery(gallery, dialog) {
  const frames = photos.map((photo, index) => {
    const frame = createFrame(photo, index, () => show(index));
    frame.setAttribute('aria-label', `Open photo: ${photo.alt}`);
    if (photo.crop) cropPhoto(frame, photo.crop);
    return frame;
  });
  const viewer = createViewer(dialog, { piece: '.photo-frame', name: 'photo', getPlace: (index) => frames[index] });

  function show(index) {
    const photo = photos[index];
    const frame = createFrame(photo, index, () => {});
    frame.disabled = true;
    if (photo.crop?.stays && phone.matches) cropPhoto(frame, photo.crop);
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

  for (let index = frames.length; index < photoPlaces; index++) frames.push(createEmptyFrame(index));
  gallery.append(...frames.map((frame) => createElement('li', '', frame)));
}

/* ---------- The story ---------- */

const createStops = (stops) => createElement('ol', 'stops', ...stops.map(({ title, text }) => (
  createElement('li', '', createElement('h4', '', title), createText('', text))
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
const hasAnswer = ({ quote, stops, pictures: drawings, text }) => (
  Boolean(quote || stops?.length || drawings?.length || text?.length)
);

function createChapter({ question, colour, quote, stops, pictures: drawings, text = [], link }) {
  return createElement('div', `chapter is-${colour}${quote ? ' has-quote' : ''}`,
    createElement('h3', 'chapter-question', question),
    createElement('div', 'chapter-answer',
      quote && createText('chapter-quote', quote),
      stops?.length && createStops(stops),
      drawings?.length && createElement('ul', 'snapshots', ...drawings.map(createSnapshot)),
      ...text.map((paragraph) => createText('', paragraph)),
      link && createLink(link)));
}

export function startAbout(section) {
  section.querySelector('.photo-words').append(createText('about-lead', intro.lead), createText('about-text', intro.text));
  startGallery(section.querySelector('.photo-gallery'), section.querySelector('.photo-view'));
  section.querySelector('.story').append(...story.filter(hasAnswer).map(createChapter));
}
