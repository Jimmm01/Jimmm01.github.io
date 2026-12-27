// Shared by the photo wall and the awards hall: small helpers, and the view that fills the screen
// when a visitor steps closer to a photo or an exhibit.

import { holdPage } from './info-panel.js';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter(Boolean));
  return element;
}

export function createIcon(path) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 16 16');
  icon.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', path);
  icon.append(line);
  return icon;
}

export function createButton(className, onClick, ...children) {
  const button = createElement('button', className, ...children);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

// `piece` is the selector of what moves between the page and the view, and `name` is its name in the
// style sheet. `getPlace` finds the place on the page that the shown item came from.
export function createViewer(dialog, { piece, name, getPlace }) {
  let place = null;
  let movement = null;

  const setName = (element, value) => { if (element) element.style.viewTransitionName = value; };

  // Changes the screen while the piece travels from where it is to where it will be.
  function move(change) {
    const find = () => {
      if (!dialog.open && place?.matches(piece)) return place;
      return (dialog.open ? dialog : place)?.querySelector(piece) ?? null;
    };
    movement?.skipTransition();
    if (!document.startViewTransition || reducedMotion.matches) {
      change();
      return;
    }
    const from = find();
    let to = null;
    setName(from, name);
    const current = document.startViewTransition(() => {
      setName(from, '');
      change();
      to = find();
      setName(to, name);
    });
    movement = current;
    current.ready.catch(() => {}); // skipped, because another one started
    current.finished.catch(() => {}).then(() => {
      setName(to, '');
      if (movement === current) movement = null;
    });
  }

  function hide() {
    dialog.close();
    dialog.replaceChildren();
    holdPage(false);
    place?.focus({ preventScroll: true });
  }

  const close = () => move(hide);

  // `parts` is what the view shows, and `className` its extra classes.
  function open(index, parts, className = '') {
    if (!dialog.open) place = getPlace(index);
    move(() => {
      place = getPlace(index);
      dialog.className = `${dialog.dataset.view} ${className}`.trim();
      const button = createButton('viewer-close', close, createIcon('M3 3l10 10M13 3L3 13'), 'Close');
      dialog.replaceChildren(button, ...parts.filter(Boolean));
      if (!dialog.open) {
        holdPage(true);
        dialog.showModal();
      }
      dialog.scrollTop = 0;
      button.focus({ preventScroll: true, focusVisible: false });
    });
  }

  // At once, for a link in the view or the browser's Back button. The page then scrolls by itself.
  function leave() {
    if (!dialog.open) return;
    movement?.skipTransition();
    dialog.close();
    dialog.replaceChildren();
    holdPage(false);
  }

  dialog.dataset.view = dialog.className;
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  // Browsers may close the view themselves when Escape is pressed twice.
  dialog.addEventListener('close', () => {
    if (dialog.childElementCount) hide();
  });
  addEventListener('popstate', leave);

  return { open, leave };
}
