// Draws a small picture from rows of squares, such as ['NN..', 'AAMM'].
export function createSquarePicture(rows, className) {
  const colours = { N: '#0B1B3A', A: '#2C66F5', M: '#84AAFD', '.': '#D8E5FD' };
  const namespace = 'http://www.w3.org/2000/svg';
  const picture = document.createElementNS(namespace, 'svg');
  picture.setAttribute('class', className);
  picture.setAttribute('viewBox', `0 0 ${rows[0].length * 14 - 3} ${rows.length * 14 - 3}`);
  picture.setAttribute('aria-hidden', 'true');

  for (const [colour, fill] of Object.entries(colours)) {
    const path = document.createElementNS(namespace, 'path');
    path.setAttribute('fill', fill);
    path.setAttribute('d', rows.flatMap((row, y) => (
      [...row].map((square, x) => (square === colour ? `M${x * 14} ${y * 14}h11v11h-11z` : ''))
    )).join(''));
    picture.append(path);
  }
  return picture;
}
