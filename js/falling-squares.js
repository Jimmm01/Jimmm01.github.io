// The data squares of the section above, fallen into the room below. Each canvas shows one still
// picture: a solid edge at the top that breaks up into smaller, loose squares.

const COLOURS = {
  desk: ['#F6F8FC', '#F6F8FC', '#D8E5FD', '#B2CBFE', '#5486FA'], // from the light page
  about: ['#0B1B3A', '#0B1B3A', '#1A3264'], // from the navy desk
};

// The same seed always gives the same pattern.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function draw(canvas, colours) {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const { clientWidth: width, clientHeight: height } = canvas;
  const cell = width < 700 ? 15 : 20;
  const random = createRandom(11);
  const context = canvas.getContext('2d');
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.scale(ratio, ratio);

  for (let column = 0; column * cell < width + cell; column++) {
    const across = (column * cell) / width;
    const reach = height * (.36 + .5 * Math.abs(Math.sin(across * 5.2 + .7)) * (.35 + .65 * across));
    for (let row = 0; row * cell < height; row++) {
      const depth = (row * cell) / reach; // 0 at the edge, 1 where the squares end
      const [gap, turn, shade] = [random(), random(), random()];
      if (depth > 1.15 || (row && gap > 1.12 - depth * .95)) continue;
      const size = cell * (row ? Math.max(.22, 1.05 - depth * .7) : 1.05);
      const shift = depth > .45 ? (shade - .5) * cell * .9 : 0;
      context.save();
      context.translate((column + .5) * cell + shift, (row + .5) * cell + shift * .6);
      if (depth > .6) context.rotate((turn - .5) * 1.2);
      context.fillStyle = colours[Math.min(colours.length - 1, Math.floor(depth * colours.length * .7 * (.4 + shade)))];
      context.fillRect(-size / 2, -size / 2, size, size);
      context.restore();
    }
  }
}

export function startFallingSquares(canvas) {
  new ResizeObserver(() => draw(canvas, COLOURS[canvas.dataset.squares])).observe(canvas);
}
