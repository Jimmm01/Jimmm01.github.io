// Starts the page and fills each section from the files in data/.

import { profile } from '../data/profile.js';
import { startAboutDesk } from './about-desk.js';
import { startEducationTimeline } from './education-timeline.js';
import { startInterests } from './interests.js';
import { startNavigation } from './navigation.js';
import { startProjects } from './projects.js';
import { startHeroSquares } from './scroll-animations.js';
import { startSkills } from './skills.js';

function fillText(attribute, content) {
  for (const element of document.querySelectorAll(`[${attribute}]`)) {
    element.textContent = content[element.getAttribute(attribute)];
  }
}

fillText('data-profile', profile);
startInterests(document.querySelector('.interest-list'), profile.interests);
startHeroSquares(document.querySelector('.hero'));
const navigation = startNavigation(document.querySelector('.menu'));
startAboutDesk(document.querySelector('.desk'), navigation);
startEducationTimeline(document.querySelector('.education'));
startSkills(document.querySelector('.skills'));
startProjects(document.querySelector('.projects'));
