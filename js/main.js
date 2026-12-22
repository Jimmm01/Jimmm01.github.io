// Starts the page and fills each section from the files in data/.

import { profile } from '../data/profile.js';
import { startNavigation } from './navigation.js';
import { startHeroSquares } from './scroll-animations.js';

function fillText(attribute, content) {
  for (const element of document.querySelectorAll(`[${attribute}]`)) {
    element.textContent = content[element.getAttribute(attribute)];
  }
}

fillText('data-profile', profile);
startHeroSquares(document.querySelector('.hero'));
startNavigation(document.querySelector('.menu'));
