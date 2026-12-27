// Contact: writes the envelope, puts a stamp on it for each contact that has a logo, and draws its
// striped border once when a visitor arrives.

import { contact } from '../data/contact.js';
import { profile } from '../data/profile.js';
import { createElement } from './viewer.js';

const RING_SQUARES = 40;

// Each line stays together on wide screens. The space keeps the words apart for screen readers.
const createLines = (lines) => lines.flatMap((line) => [createElement('span', '', line), ' ']);

// Email opens in the visitor's own program, and everything else in a new tab.
function createLink(className, { name, text, link }, ...children) {
  const anchor = createElement('a', className, ...children);
  const opensTab = !link.startsWith('mailto:');
  anchor.href = link;
  anchor.setAttribute('aria-label', `${name}: ${text}${opensTab ? ' (opens in a new tab)' : ''}`);
  if (opensTab) {
    anchor.target = '_blank';
    anchor.rel = 'noopener';
  }
  return anchor;
}

/* ---------- Stamps ---------- */

// The ink mark that says where a stamp leads.
function createPostmark(name) {
  const squares = Array.from({ length: RING_SQUARES }, (_, index) => (
    `<rect x="-3" y="-60" width="6" height="6" transform="rotate(${(index * 360) / RING_SQUARES})"/>`
  ));
  const waves = [-24, -8, 8, 24].map((y) => `<path d="M66 ${y}q9-8 18 0t18 0 18 0 18 0"/>`);
  const mark = createElement('span', 'postmark');
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = `<svg viewBox="-66 -66 210 132">
    <g class="postmark-ring">${squares.join('')}</g>
    <g class="postmark-lines"><circle r="49"/>${waves.join('')}</g>
    <text y="-5">Opens</text>
    <text class="postmark-name" y="17"></text>
  </svg>`;
  mark.querySelector('.postmark-name').textContent = name;
  return mark;
}

function createStamp(entry) {
  const logo = createElement('img', 'stamp-logo');
  Object.assign(logo, { src: entry.logo, alt: '' });
  const paper = createElement('span', 'stamp-paper', logo,
    createElement('span', 'stamp-name', entry.name), createElement('span', 'stamp-text', entry.text));
  const stamp = createLink('stamp', entry, createElement('span', 'stamp-lift', paper), createPostmark(entry.name));
  stamp.style.setProperty('--brand', entry.colour);
  stamp.style.setProperty('--symbol-width', entry.symbolWidth ?? 1);
  return createElement('li', '', stamp);
}

/* ---------- Envelope ---------- */

// Starts when the top of the envelope comes past the middle of the screen, or is already above it.
function drawBorder(envelope) {
  const observer = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    envelope.classList.add('is-drawn');
    observer.disconnect();
  }, { rootMargin: '0px 0px -45%' });
  observer.observe(envelope);
}

export function startContact(section) {
  const find = (selector) => section.querySelector(selector);
  const linked = profile.contacts.filter(({ link }) => link);
  const lines = linked.filter(({ logo }) => !logo).map((entry) => createLink('address-link', entry, entry.text));

  find('.contact-title').append(...createLines(contact.title));
  find('.contact-invitation').append(contact.invitation);
  find('.stamps').append(...linked.filter(({ logo }) => logo).map(createStamp));
  find('.address').append(...[...contact.address, ...lines].map((line) => createElement('li', '', line)));
  find('.contact-closing').append(...createLines(contact.closing));
  drawBorder(find('.envelope'));
}
