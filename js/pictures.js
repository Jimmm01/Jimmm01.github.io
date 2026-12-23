// Flat drawings for the Activities board on the desk and for the Activities page.
// Each one fills a canvas of any size: pictures.court(context, width, height).

const CREAM = '#F5EBD9';
const SAND = '#F2D9B4';
const NAVY = '#22346B';
const TEAL = '#4F827E';
const RUST = '#B5662E';
const AMBER = '#D99A4E';
const PALE = '#D8E5FD';

// Repeatable random numbers, so the cork looks the same every time.
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function fill(context, width, height, colour) {
  context.fillStyle = colour;
  context.fillRect(0, 0, width, height);
}

function drawCircle(context, x, y, radius, colour) {
  context.fillStyle = colour;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawShape(context, points, colour) {
  context.fillStyle = colour;
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.fill();
}

function drawLine(context, points, colour, thickness) {
  context.strokeStyle = colour;
  context.lineWidth = thickness;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.stroke();
}

function drawArc(context, x, y, radius, from, to, colour, thickness) {
  context.strokeStyle = colour;
  context.lineWidth = thickness;
  context.beginPath();
  context.arc(x, y, radius, from * Math.PI, to * Math.PI);
  context.stroke();
}

// Most drawings use a square of 100 by 100 units in the middle of the picture.
function drawInMiddle(context, width, height, draw) {
  const unit = Math.min(width, height) / 100;
  context.save();
  context.translate(width / 2 - unit * 50, height / 2 - unit * 50);
  context.scale(unit, unit);
  draw();
  context.restore();
}

export function drawCork(context, width, height, grains) {
  const colours = ['#8C6237', '#D0A36C', '#A4753F', '#7D5530', '#C99B62'];
  const random = createRandom(5);
  fill(context, width, height, '#B98A56');
  for (let i = 0; i < grains; i++) {
    context.fillStyle = colours[Math.floor(random() * colours.length)];
    context.globalAlpha = .2 + .4 * random();
    context.beginPath();
    context.ellipse(random() * width, random() * height, 1 + random() * 3.6, 1 + random() * 2.2, random() * 3, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

export const pictures = {
  court(context, width, height) {
    const unit = height / 100;
    const middle = width / 2;
    fill(context, width, height, RUST);
    context.strokeStyle = SAND;
    context.lineWidth = unit * 3;
    context.strokeRect(middle - unit * 23, -unit * 5, unit * 46, unit * 48);
    drawArc(context, middle, unit * 43, unit * 23, 0, 1, SAND, unit * 3);
    drawArc(context, middle, 0, unit * 84, 0, 1, SAND, unit * 3);
    const [x, y, radius] = [middle + unit * 31, unit * 70, unit * 15];
    drawCircle(context, x, y, radius, AMBER);
    drawArc(context, x, y, radius, 0, 2, '#6B3414', unit * 1.8);
    drawLine(context, [[x - radius, y], [x + radius, y]], '#6B3414', unit * 1.8);
    drawLine(context, [[x, y - radius], [x, y + radius]], '#6B3414', unit * 1.8);
  },

  ball(context, width, height) {
    const SEAM = '#5E2C12';
    const radius = height * .38;
    fill(context, width, height, '#E3B577');
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate(-.35);
    drawCircle(context, 0, 0, radius, '#C9702F');
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.clip();
    drawLine(context, [[-radius, 0], [radius, 0]], SEAM, radius * .06);
    drawLine(context, [[0, -radius], [0, radius]], SEAM, radius * .06);
    for (const side of [-1, 1]) drawArc(context, side * radius * 1.35, 0, radius * .95, 0, 2, SEAM, radius * .06);
    context.restore();
  },

  flask(context, width, height) {
    fill(context, width, height, NAVY);
    drawInMiddle(context, width, height, () => {
      drawShape(context, [[42, 18], [42, 44], [22, 84], [78, 84], [58, 44], [58, 18]], PALE);
      drawShape(context, [[33, 62], [24.5, 79], [75.5, 79], [67, 62]], AMBER);
      context.fillStyle = PALE;
      context.fillRect(38, 13, 24, 6);
      drawCircle(context, 45, 72, 3, CREAM);
      drawCircle(context, 57, 68, 2, CREAM);
      drawCircle(context, 74, 25, 3, AMBER);
      drawCircle(context, 20, 36, 2, '#84AAFD');
    });
  },

  shuttlecock(context, width, height) {
    const unit = height / 100;
    fill(context, width, height, TEAL);
    context.save();
    context.globalAlpha = .35;
    for (let y = 66; y < 100; y += 6) drawLine(context, [[0, y * unit], [width, y * unit]], CREAM, unit * .9);
    for (let x = 0; x < width; x += unit * 8) drawLine(context, [[x, 60 * unit], [x, height]], CREAM, unit * .9);
    context.restore();
    drawLine(context, [[0, 60 * unit], [width, 60 * unit]], CREAM, unit * 4);
    context.save();
    context.translate(width / 2, unit * 33);
    context.scale(unit, unit);
    context.rotate(.6);
    drawShape(context, [[-5, 10], [-17, -23], [17, -23], [5, 10]], CREAM);
    for (const side of [-.6, -.2, .2, .6]) drawLine(context, [[side * 7, 9], [side * 25, -23]], '#B9A98A', 1.5);
    drawLine(context, [[-12.5, -10], [12.5, -10]], RUST, 2.4);
    drawCircle(context, 0, 13, 7, AMBER);
    context.restore();
  },

  map(context, width, height) {
    fill(context, width, height, '#EFE2C8');
    const drawField = (x, y, radiusX, radiusY, turn, colour) => {
      context.fillStyle = colour;
      context.beginPath();
      context.ellipse(width * x, height * y, width * radiusX, height * radiusY, turn, 0, Math.PI * 2);
      context.fill();
    };
    drawField(.3, .72, .34, .13, .4, '#DCCBA6');
    drawField(.78, .3, .3, .15, -.5, '#A9C1BA');
    const unit = Math.min(width, height) / 100;
    for (const fold of [1 / 3, 2 / 3]) drawLine(context, [[0, height * fold], [width, height * fold]], '#D6C49E', unit);
    drawLine(context, [[width / 2, 0], [width / 2, height]], '#D6C49E', unit);
    context.save();
    context.setLineDash([unit, unit * 6]);
    context.strokeStyle = RUST;
    context.lineWidth = unit * 2.6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(width * .2, height * .86);
    context.bezierCurveTo(width * .9, height * .8, width * .05, height * .45, width * .66, height * .27);
    context.stroke();
    context.restore();
    drawCircle(context, width * .2, height * .86, unit * 3.2, NAVY);
    const [x, y] = [width * .66, height * .27];
    drawLine(context, [[x, y], [x, y - unit * 22]], NAVY, unit * 1.8);
    drawShape(context, [[x, y - unit * 22], [x + unit * 20, y - unit * 16], [x, y - unit * 10]], RUST);
  },

  bulb(context, width, height) {
    fill(context, width, height, TEAL);
    drawInMiddle(context, width, height, () => {
      for (let i = 0; i < 7; i++) {
        const angle = Math.PI * (1 + i / 6);
        drawLine(context, [[50 + Math.cos(angle) * 34, 44 + Math.sin(angle) * 34], [50 + Math.cos(angle) * 41, 44 + Math.sin(angle) * 41]], SAND, 3);
      }
      drawCircle(context, 50, 44, 24, AMBER);
      drawShape(context, [[36, 60], [41, 72], [59, 72], [64, 60]], AMBER);
      drawLine(context, [[43, 70], [43, 50], [50, 56], [57, 50], [57, 70]], CREAM, 3);
      context.fillStyle = CREAM;
      context.fillRect(41, 74, 18, 5);
      context.fillRect(41, 81, 18, 5);
      context.fillRect(45, 88, 10, 4);
    });
  },

  newspaper(context, width, height) {
    fill(context, width, height, NAVY);
    drawInMiddle(context, width, height, () => {
      drawShape(context, [[72, 26], [84, 26], [84, 84], [72, 84]], '#B9C6E6');
      drawShape(context, [[16, 16], [74, 16], [74, 84], [16, 84]], CREAM);
      context.fillStyle = NAVY;
      context.fillRect(23, 23, 44, 8);
      context.fillStyle = AMBER;
      context.fillRect(23, 37, 21, 20);
      for (const y of [37, 44, 51]) drawLine(context, [[50, y + 2], [66, y + 2]], '#A6977C', 2.4);
      for (const y of [63, 70, 77]) drawLine(context, [[24.5, y], [66, y]], '#A6977C', 2.4);
    });
  },

  graph(context, width, height) {
    const unit = Math.min(width, height) / 100;
    fill(context, width, height, '#EFE2C8');
    for (let x = (width / 2) % (unit * 10); x < width; x += unit * 10) drawLine(context, [[x, 0], [x, height]], '#DCCBA6', unit * .7);
    for (let y = (height / 2) % (unit * 10); y < height; y += unit * 10) drawLine(context, [[0, y], [width, y]], '#DCCBA6', unit * .7);
    drawInMiddle(context, width, height, () => {
      drawLine(context, [[20, 10], [20, 80], [92, 80]], NAVY, 2.6);
      const curve = Array.from({ length: 31 }, (_, i) => [24 + i * 2, 76 - ((i / 30) ** 2.1) * 58]);
      drawLine(context, curve, RUST, 3.4);
      for (const i of [10, 19, 26]) drawCircle(context, ...curve[i], 4, TEAL);
    });
  },

  magnet(context, width, height) {
    fill(context, width, height, RUST);
    drawInMiddle(context, width, height, () => {
      for (const radius of [40, 49]) {
        context.save();
        context.setLineDash([.5, 6]);
        context.lineCap = 'round';
        drawArc(context, 50, 40, radius, 1.12, 1.88, SAND, 2.2);
        context.restore();
      }
      context.lineCap = 'butt';
      drawArc(context, 50, 56, 22, 0, 1, CREAM, 15);
      context.fillStyle = CREAM;
      context.fillRect(20.5, 34, 15, 23);
      context.fillRect(64.5, 34, 15, 23);
      context.fillStyle = NAVY;
      context.fillRect(20.5, 24, 15, 13);
      context.fillRect(64.5, 24, 15, 13);
    });
  },
};
