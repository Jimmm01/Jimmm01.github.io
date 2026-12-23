// The floating glass panel. It grows out of the label that opened it, its title bar
// fills with the menu's liquid, and it shrinks back into the label when it closes.

import { getWrapPath } from './navigation.js';

const FILL_TIME = 720;
const FILL_DELAY = 140;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Holds the page still behind the panel. Where the scrollbar takes up space, that space is
// kept, so nothing on the page moves.
function holdPage(isHeld) {
  const page = document.documentElement;
  page.classList.toggle('has-scrollbar', isHeld && innerWidth > page.clientWidth);
  page.classList.toggle('has-panel', isHeld);
}

export function createInfoPanel(panel, onClose) {
  const bar = panel.querySelector('.panel-bar');
  const title = panel.querySelector('.panel-title');
  const content = panel.querySelector('.panel-content');
  const liquid = document.createElement('span');
  liquid.className = 'panel-liquid';
  liquid.setAttribute('aria-hidden', 'true');
  bar.prepend(liquid);

  let getLabel = null;
  let frame = 0;
  let movement = null;

  function fill() {
    const start = performance.now() + FILL_DELAY;
    const { offsetWidth: width, offsetHeight: height } = bar;
    cancelAnimationFrame(frame);
    const draw = (now) => {
      const amount = Math.max(0, (now - start) / FILL_TIME);
      if (amount >= 1) {
        liquid.style.clipPath = '';
        return;
      }
      liquid.style.clipPath = amount ? `path(evenodd, "${getWrapPath(width, height, amount, 0, now)}")` : 'inset(100%)';
      frame = requestAnimationFrame(draw);
    };
    liquid.style.clipPath = 'inset(100%)';
    frame = requestAnimationFrame(draw);
  }

  // The size and place of the label, as a transform of the panel.
  function getLabelShape() {
    const from = getLabel().getBoundingClientRect();
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = panel;
    const x = from.left + from.width / 2 - offsetLeft - offsetWidth / 2;
    const y = from.top + from.height / 2 - offsetTop - offsetHeight / 2;
    return { transform: `translate(${x}px, ${y}px) scale(${from.width / offsetWidth}, ${from.height / offsetHeight})`, opacity: 0 };
  }

  const move = (keyframes, options) => {
    movement?.cancel();
    movement = panel.animate(keyframes, { fill: 'both', ...options });
    return movement.finished;
  };

  function open({ heading, parts, getLabelElement }) {
    getLabel = getLabelElement;
    title.textContent = heading;
    liquid.dataset.label = heading;
    content.replaceChildren(...parts);
    panel.classList.remove('is-closing');
    holdPage(true);
    panel.showModal();
    content.scrollTop = 0;
    // A long panel can be scrolled with the keyboard as well.
    content.toggleAttribute('tabindex', false);
    if (content.scrollHeight > content.clientHeight) content.tabIndex = 0;
    if (reducedMotion.matches) return;

    fill();
    move([getLabelShape(), { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], {
      duration: 520, easing: 'cubic-bezier(.2, 1.1, .3, 1)',
    }).then(() => movement.cancel(), () => {});
    content.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], 520);
  }

  async function close() {
    if (!panel.open || panel.classList.contains('is-closing')) return;
    panel.classList.add('is-closing');
    onClose();
    if (!reducedMotion.matches) {
      await move([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .5 }, getLabelShape()], {
        duration: 300, easing: 'cubic-bezier(.5, 0, .8, .4)',
      }).catch(() => {});
    }
    cancelAnimationFrame(frame);
    panel.close();
    movement?.cancel();
    holdPage(false);
  }

  panel.querySelector('.panel-close').addEventListener('click', close);
  panel.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  // Browsers may close the panel themselves when Escape is pressed twice.
  panel.addEventListener('close', () => {
    holdPage(false);
    if (!panel.classList.contains('is-closing')) onClose();
  });
  panel.addEventListener('click', (event) => {
    const { left, right, top, bottom } = panel.getBoundingClientRect();
    const isInside = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    if (event.target === panel && !isInside) close();
  });

  return { open, close };
}
