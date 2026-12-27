// Starts the page and fills each section from the files in data/.

import { profile } from '../data/profile.js';
import { startAbout } from './about.js';
import { startAwards } from './awards.js';
import { startContact } from './contact.js';
import { startBackLink, startDigitalDesk } from './digital-desk.js';
import { startEducationTimeline } from './education-timeline.js';
import { startExperience } from './experience.js';
import { startFallingSquares } from './falling-squares.js';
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

/* The place on the page. The browser would look for it before the sections have been filled, when the
   page is still short, so this file does it afterwards. */

const PLACE = 'place-on-page';

function rememberPlace() {
  try {
    sessionStorage.setItem(PLACE, scrollY);
    history.scrollRestoration = 'manual';
  } catch {
    // Storage can be switched off. The browser then finds the place by itself.
  }
}

function takePlace() {
  try {
    const place = sessionStorage.getItem(PLACE);
    sessionStorage.removeItem(PLACE);
    return place;
  } catch {
    return null;
  }
}

// A direct link, such as '#awards', leads to its section. A reload, or the Back button on another
// website, leads to the place where the visitor was.
function goToPlace() {
  const [visit] = performance.getEntriesByType('navigation');
  const place = takePlace();
  const section = document.getElementById(location.hash.slice(1));
  if (visit?.type !== 'navigate' && place !== null) scrollTo({ top: Number(place), behavior: 'instant' });
  else if (visit?.type === 'navigate' && section) requestAnimationFrame(() => section.scrollIntoView({ behavior: 'instant' }));
  history.scrollRestoration = 'auto';
}

fillText('data-profile', profile);
startHeroSquares(document.querySelector('.hero'));
const navigation = startNavigation(document.querySelector('.menu'));
startAbout(document.querySelector('.about'));
startExperience(document.querySelector('.experience'));
startAwards(document.querySelector('.awards'));
startInterests(document.querySelector('.interest-list'), profile.interests);
startContact(document.querySelector('.contact-links'));
startDigitalDesk(document.querySelector('.desk'), navigation);
startBackLink(document.querySelector('.back-link'), document.querySelector('.about'));
document.querySelectorAll('.falling-squares').forEach(startFallingSquares);
startEducationTimeline(document.querySelector('.education'));
startSkills(document.querySelector('.skills'));
startProjects(document.querySelector('.projects'));
goToPlace();
addEventListener('pagehide', rememberPlace);
addEventListener('pageshow', (event) => { // the browser kept the whole page, with its place
  if (event.persisted) history.scrollRestoration = 'auto';
});
