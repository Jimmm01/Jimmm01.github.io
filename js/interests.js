// Areas of Interest: one plinth for each entry of `interests` in data/profile.js. The plinths rise
// out of the navy section below. This file decides which row and column each of them stands in,
// so that any number of interests fits.

const TINTS = ['#0B1B3A', '#1A3264', '#24427F']; // from the front row to the back row
const phone = matchMedia('(max-width: 599px)');
const tablet = matchMedia('(max-width: 999px)');

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function createPlinth({ title, description, picture }) {
  const plinth = createElement('li', 'interest');
  if (picture) {
    const image = createElement('img', 'interest-picture');
    image.width = 560;
    image.height = 560;
    image.alt = '';
    image.src = picture;
    plinth.append(image);
  }
  plinth.append(createElement('div', 'interest-front',
    createElement('h3', 'interest-title', title),
    createElement('p', 'interest-description', description)));
  return plinth;
}

export function startInterests(list, interests) {
  const plinths = interests.map(createPlinth);
  list.append(...plinths);

  function arrange() {
    const count = plinths.length;
    const columns = phone.matches ? 2 : tablet.matches ? 3 : Math.min(5, count);
    const lastRow = Math.floor((count - 1) / columns);
    list.style.setProperty('--columns', columns * 2);
    plinths.forEach((plinth, i) => {
      const row = Math.floor(i / columns);
      const column = i % columns;
      const inRow = row === lastRow ? count - row * columns : columns;
      const tint = lastRow ? Math.round(((lastRow - row) / lastRow) * 2) : 0;
      plinth.style.setProperty('--step', column);
      plinth.style.setProperty('--tint', TINTS[tint]);
      plinth.style.zIndex = i + 1;
      // On phones two columns are half a plinth apart, starting on the right beside the heading.
      // Elsewhere a row that is not full stands in the middle.
      plinth.style.gridArea = phone.matches
        ? `${i + 1} / ${i % 2 ? 1 : 3} / span 2 / span 2`
        : `${row + 1} / ${1 + columns - inRow + column * 2} / auto / span 2`;
    });
  }

  arrange();
  phone.addEventListener('change', arrange);
  tablet.addEventListener('change', arrange);
}
