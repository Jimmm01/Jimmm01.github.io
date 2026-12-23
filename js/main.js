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

function createInterest({ title, description }) {
  const item = createElement('li', 'interest');
  item.append(createElement('h3', 'interest-title', title), createElement('p', 'interest-description', description));
  return item;
}

fillText('data-profile', profile);
fillList('interests', profile.interests, createInterest);
startHeroSquares(document.querySelector('.hero'));
const navigation = startNavigation(document.querySelector('.menu'));
startAboutDesk(document.querySelector('.desk'), navigation);
startEducationTimeline(document.querySelector('.education'));
