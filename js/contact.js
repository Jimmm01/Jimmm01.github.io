// Contact: a large link for each contact of data/profile.js that has one.

import { profile } from '../data/profile.js';

function createContact({ name, text, link }) {
  const item = document.createElement('li');
  const anchor = document.createElement('a');
  const label = document.createElement('span');
  anchor.className = 'contact-link';
  anchor.href = link;
  if (!link.startsWith('mailto:')) {
    anchor.target = '_blank';
    anchor.rel = 'noopener';
  }
  label.className = 'contact-name';
  label.textContent = name;
  anchor.append(label, text);
  item.append(anchor);
  return item;
}

export function startContact(list) {
  list.append(...profile.contacts.filter(({ link }) => link).map(createContact));
}
