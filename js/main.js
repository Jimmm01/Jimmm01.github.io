// Starts the page and fills each section from the files in data/.

import { profile } from '../data/profile.js';
import { startAboutDesk } from './about-desk.js';
import { startEducationTimeline } from './education-timeline.js';
import { startNavigation } from './navigation.js';
import { startHeroSquares } from './scroll-animations.js';

function fillText(attribute, content) {
  for (const element of document.querySelectorAll(`[${attribute}]`)) {
    element.textContent = content[element.getAttribute(attribute)];
  }
}

function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Builds one list item for each entry and adds them to the list with that name.
function fillList(name, entries, createItem) {
  document.querySelector(`[data-list="${name}"]`).append(...entries.map(createItem));
}

// Draws a small picture from rows of squares, such as ['NN..', 'AAMM'].
function createSquarePicture(rows) {
  const colours = { N: '#0B1B3A', A: '#2C66F5', M: '#84AAFD', '.': '#D8E5FD' };
  const namespace = 'http://www.w3.org/2000/svg';
  const picture = document.createElementNS(namespace, 'svg');
  picture.setAttribute('class', 'learning-picture');
  picture.setAttribute('viewBox', `0 0 ${rows[0].length * 14 - 3} ${rows.length * 14 - 3}`);
  picture.setAttribute('aria-hidden', 'true');

  for (const [colour, fill] of Object.entries(colours)) {
    const path = document.createElementNS(namespace, 'path');
    path.setAttribute('fill', fill);
    path.setAttribute('d', rows.flatMap((row, y) => (
      [...row].map((square, x) => (square === colour ? `M${x * 14} ${y * 14}h11v11h-11z` : ''))
    )).join(''));
    picture.append(path);
  }
  return picture;
}

function createInterest({ title, description }) {
  const item = createElement('li', 'interest');
  item.append(createElement('h3', 'interest-title', title), createElement('p', 'interest-description', description));
  return item;
}

function createLearningTile({ title, description, picture }) {
  const item = createElement('li', 'learning-tile');
  item.append(
    createSquarePicture(picture),
    createElement('h3', 'learning-title', title),
    createElement('p', 'learning-description', description),
  );
  return item;
}

fillText('data-profile', profile);
fillList('interests', profile.interests, createInterest);
fillList('learning', profile.learning, createLearningTile);
startHeroSquares(document.querySelector('.hero'));
startNavigation(document.querySelector('.menu'));
startAboutDesk(document.querySelector('.desk'));
startEducationTimeline(document.querySelector('.education'));
