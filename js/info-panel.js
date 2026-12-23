// The floating glass panel. It grows out of the label that opened it, its title bar
// fills with the menu's liquid, and it shrinks back into the label when it closes.

const FILL_TIME = 720;
const FILL_DELAY = 140;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/* ---------- The liquid of the title bar ---------- */

// A point on the edge of a rounded box centred on 0, 0. `half` is half its width, half its
// height and its corner radius. `position` runs clockwise from 0 to 1, from the middle of the top.
function getEdgePoint(position, [halfWidth, halfHeight, radius]) {
  const x = halfWidth - radius;
  const y = halfHeight - radius;
  const corner = (Math.PI / 2) * radius;
  // Straight pieces have a length and a direction, corners also have a centre and a start angle.
  const pieces = [
    { length: x, from: [0, -halfHeight], step: [1, 0] },
    { length: corner, centre: [x, -y], angle: -Math.PI / 2 },
    { length: 2 * y, from: [halfWidth, -y], step: [0, 1] },
    { length: corner, centre: [x, y], angle: 0 },
    { length: 2 * x, from: [x, halfHeight], step: [-1, 0] },
    { length: corner, centre: [-x, y], angle: Math.PI / 2 },
    { length: 2 * y, from: [-halfWidth, y], step: [0, -1] },
    { length: corner, centre: [-x, -y], angle: Math.PI },
    { length: x, from: [-x, -halfHeight], step: [1, 0] },
  ];
  let distance = position * (4 * x + 4 * y + 4 * corner);
  let piece = pieces[0];
  for (piece of pieces) {
    if (distance <= piece.length) break;
    distance -= piece.length;
  }
  if (piece.from) return [piece.from[0] + piece.step[0] * distance, piece.from[1] + piece.step[1] * distance];
  const angle = piece.angle + distance / (radius || 1);
  return [piece.centre[0] + Math.cos(angle) * radius, piece.centre[1] + Math.sin(angle) * radius];
}

// Joins points with one smooth, closed curve.
function getSmoothPath(points) {
  const middle = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  const last = points.at(-1);
  let path = `M${middle(last, points[0])}`;
  points.forEach((point, i) => {
    path += `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${middle(point, points[(i + 1) % points.length])}`;
  });
  return `${path}Z`;
}

// The liquid fills everything except a bubble of air around the label.
// It first runs around the edge from the gate, so the bubble becomes a rounded pill.
// The bubble then drifts away from the gate, gets rounder and closes.
function getWrapPath(width, height, amount, gate, time) {
  const POINTS = 72;
  const close = clamp((amount - .5) / .5);
  const drift = [-Math.sin(gate * Math.PI * 2), Math.cos(gate * Math.PI * 2)];
  const middleX = width / 2 + drift[0] * width * .16 * smoothstep(0, 1, close);
  const middleY = height / 2 + drift[1] * height * .06 * smoothstep(0, 1, close);

  const box = [width / 2 + 4, height / 2 + 4, 12]; // just outside, so an empty box is completely clear
  const pillHeight = height * .36 * (1 - close ** 2.4);
  const pillLength = (width / 2 - height * .5) * (1 - smoothstep(0, .92, close));
  const pill = [pillHeight + Math.max(0, pillLength), pillHeight, pillHeight];

  const bubble = Array.from({ length: POINTS }, (_, i) => {
    const position = i / POINTS;
    const gap = Math.abs(position - gate);
    const distance = Math.min(gap, 1 - gap) * 2; // 0 at the gate, 1 on the far side
    const wrapped = smoothstep(0, .3, amount - .32 * distance);
    const wobble = 1 + .07 * Math.sin(position * Math.PI * 4 + time / 120) * wrapped;
    const outer = getEdgePoint(position, box);
    const inner = getEdgePoint(position, pill);
    return [
      width / 2 + outer[0] + (middleX - width / 2 + inner[0] - outer[0]) * wrapped,
      height / 2 + outer[1] + (middleY - height / 2 + inner[1] * wobble - outer[1]) * wrapped,
    ];
  });
  return `M-9 -9H${width + 9}V${height + 9}H-9Z${getSmoothPath(bubble)}`;
}

/* ---------- The panel ---------- */

// Holds the page still behind the panel, or behind an open project. Where the scrollbar takes up space, that space is
// kept, so nothing on the page moves.
export function holdPage(isHeld) {
  const page = document.documentElement;
  page.classList.toggle('has-scrollbar', isHeld && innerWidth > page.clientWidth);
  page.classList.toggle('has-panel', isHeld);
}

export function createInfoPanel(panel, onClose) {
  const bar = panel.querySelector('.panel-bar');
  const title = panel.querySelector('.panel-title');
  const content = panel.querySelector('.panel-content');
  const foot = panel.querySelector('.panel-foot');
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

  // `more` is the button below the content, which stays in sight while the content scrolls.
  function open({ heading, parts, more = null, getLabelElement }) {
    getLabel = getLabelElement;
    title.textContent = heading;
    liquid.dataset.label = heading;
    content.replaceChildren(...parts);
    foot.replaceChildren(...(more ? [more] : []));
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
    for (const part of [content, foot]) part.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], 520);
  }

  // At once, for example when the browser's Back button leads to another section.
  async function close({ isInstant = false } = {}) {
    const isClosing = panel.classList.contains('is-closing');
    if (!panel.open || (isClosing && !isInstant)) return;
    panel.classList.add('is-closing');
    if (!isClosing) onClose();
    if (!reducedMotion.matches && !isInstant) {
      await move([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .5 }, getLabelShape()], {
        duration: 300, easing: 'cubic-bezier(.5, 0, .8, .4)',
      }).catch(() => {});
      if (!panel.open) return;
    }
    cancelAnimationFrame(frame);
    panel.close();
    movement?.cancel();
    holdPage(false);
  }

  panel.querySelector('.panel-close').addEventListener('click', () => close());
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
