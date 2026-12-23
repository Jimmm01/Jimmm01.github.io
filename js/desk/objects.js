// The furniture and the six objects a visitor can choose.
//
// Every object is returned as { object, anchor, size, update }:
//   anchor  the point its label is attached to, measured from the object
//   size    a simple box used to notice the pointer, measured from the object
//   update  moves it. `hover` and `open` run from 0 to 1

import {
  CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from '../vendor/three.min.js';
import {
  COLOURS, clamp, createGroup, createMaterial, createMesh, createSlab, createTexture, createWeave, createWood, place,
} from './shapes.js';

export const DESK_HEIGHT = .74;

const SERIF = '"Newsreader", Georgia, serif';
const SANS = '"Hanken Grotesk", system-ui, sans-serif';

// A flat picture drawn with canvas commands.
function createPicture(width, height, pixels, paint, { glows = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = pixels;
  canvas.height = Math.round((pixels * height) / width);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const material = glows
    ? new MeshBasicMaterial({ map: texture, toneMapped: false })
    : createMaterial('#FFFFFF', { map: texture, roughness: .7 });
  const mesh = createMesh(new PlaneGeometry(width, height), material);
  mesh.castShadow = false;
  mesh.receiveShadow = !glows;
  const redraw = (...values) => {
    paint(canvas.getContext('2d'), canvas.width, canvas.height, ...values);
    texture.needsUpdate = true;
  };
  return { mesh, redraw };
}

// Draws rows of squares, such as ['.A.', 'AAA'].
function paintSquares(context, rows, x, y, cell, colour) {
  context.fillStyle = colour;
  rows.forEach((row, j) => [...row].forEach((mark, i) => {
    if (mark !== '.') context.fillRect(x + i * cell, y + j * cell, cell * .8, cell * .8);
  }));
}

/* ---------- Furniture ---------- */

const createBrass = () => createMaterial(COLOURS.brass, { roughness: .3, metalness: .88 });

// `left` and `right` are the ends of the desk. Phones get a shorter one.
export function createDesk(wood, left, right) {
  const width = right - left;
  const middle = (left + right) / 2;
  const brass = createBrass();
  const desk = createGroup();
  desk.add(place(createSlab(width, .04, .84, .07, createMaterial('#FFFFFF', { roughness: .4, map: wood }), .012), middle, DESK_HEIGHT - .02, -.03));
  desk.add(place(createSlab(width - .06, .016, .78, .06, createMaterial('#3B2416'), .003), middle, DESK_HEIGHT - .048, -.03));
  for (const x of [left + .13, right - .13]) {
    desk.add(place(createSlab(.05, .03, .66, .02, brass), x, .015, -.03));
    for (const z of [-.28, .22]) {
      desk.add(createMesh(new CylinderGeometry(.018, .014, DESK_HEIGHT - .07, 16), brass, x, (DESK_HEIGHT - .05) / 2 + .01, z));
    }
  }
  const leather = createMaterial('#30394F', { roughness: .95, bumpMap: createWeave([9, 9]), bumpScale: .6 });
  desk.add(place(createSlab(.92, .005, .42, .03, leather, .002), -.45, DESK_HEIGHT + .0025, .13));
  return desk;
}

export function createRug() {
  const rings = createTexture(1024, 1024, (context, width) => {
    const middle = width / 2;
    for (const [radius, colour] of [[1, '#5E3D29'], [.94, '#94795A'], [.8, '#6E4C33'], [.775, '#A38A69'], [.5, '#6E4C33'], [.475, '#94795A']]) {
      context.fillStyle = colour;
      context.beginPath();
      context.arc(middle, middle, middle * radius, 0, Math.PI * 2);
      context.fill();
    }
  });
  const cloth = createMaterial('#FFFFFF', { roughness: 1, map: rings, bumpMap: createWeave([14, 14]), bumpScale: 2 });
  const rug = createMesh(new CylinderGeometry(1, 1, .008, 72), cloth, -.12, .003, .82);
  rug.castShadow = false;
  return rug;
}

export function createChair(wood) {
  const grain = wood.clone();
  grain.repeat.set(1.4, .5);
  const shell = createMaterial('#FFFFFF', { roughness: .38, map: grain });
  const cushion = createMaterial('#6F9A95', { roughness: .95 });
  const brass = createBrass();
  const chair = createGroup();

  chair.add(place(createSlab(.5, .035, .48, .14, shell, .014), 0, .425, 0));
  chair.add(place(createSlab(.46, .055, .44, .13, cushion, .024), 0, .465, 0));

  // The back is one soft shape that curves around the person.
  const geometry = new SphereGeometry(1, 48, 32);
  const position = geometry.attributes.position;
  const soften = (value) => Math.sign(value) * Math.abs(value) ** .62;
  for (let i = 0; i < position.count; i++) {
    const x = soften(position.getX(i)) * .235;
    const y = soften(position.getY(i)) * .165;
    position.setXYZ(i, x, y, position.getZ(i) * .024 - x * x * 1.5);
  }
  geometry.computeVertexNormals();
  const back = createMesh(geometry, shell, 0, .7, .27);
  back.rotation.x = .12;
  const support = createSlab(.07, .014, .26, .02, brass, .004);
  support.rotation.x = -1.42;
  support.position.set(0, .52, .225);
  chair.add(back, support);

  chair.add(createMesh(new CylinderGeometry(.026, .026, .3, 20), brass, 0, .27, 0));
  const rubber = createMaterial('#1B2233', { roughness: .4 });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + .3;
    const spoke = createMesh(new CapsuleGeometry(.017, .25, 6, 12), brass, Math.sin(angle) * .14, .1, Math.cos(angle) * .14);
    spoke.rotation.set(Math.PI / 2 - .14, angle, 0, 'YXZ');
    chair.add(spoke, createMesh(new SphereGeometry(.032, 16, 12), rubber, Math.sin(angle) * .28, .039, Math.cos(angle) * .28));
  }
  return chair;
}

export function createLamp() {
  const metal = createBrass();
  const lamp = createGroup(-1, DESK_HEIGHT, -.27);
  lamp.add(place(createSlab(.17, .02, .17, .085, metal, .006), 0, .01, 0));
  const arm = new CatmullRomCurve3([[0, .01, 0], [-.01, .3, 0], [.04, .5, .02], [.17, .57, .07], [.27, .53, .11]].map((point) => new Vector3(...point)));
  lamp.add(createMesh(new TubeGeometry(arm, 40, .0095, 10), metal));
  const shade = createGroup(.29, .5, .12);
  shade.add(createMesh(new CylinderGeometry(.026, .078, .07, 36), createMaterial('#4F827E', { roughness: .45 }), 0, .012, 0));
  const bulb = createMesh(new SphereGeometry(.045, 20, 12), new MeshBasicMaterial({ color: '#FFFFFF' }), 0, -.024, 0);
  bulb.scale.set(1.45, .22, 1.45);
  bulb.castShadow = false;
  shade.add(bulb);
  shade.rotation.set(-.15, 0, .2);
  lamp.add(shade);
  return { object: lamp, bulb: bulb.material };
}

export function createMug() {
  const glaze = createMaterial('#EFE6D6', { roughness: .35 });
  const mug = createGroup(.02, DESK_HEIGHT, -.24);
  mug.add(createMesh(new LatheGeometry([[0, .004], [.03, 0], [.036, .006], [.038, .088], [.034, .09], [.033, .012], [0, .01]].map(([x, y]) => new Vector2(x, y)), 32), glaze));
  const handle = createMesh(new TorusGeometry(.024, .006, 10, 24), glaze, .044, .047, 0);
  mug.add(handle);
  const coffee = createMesh(new CylinderGeometry(.034, .034, .002, 24), createMaterial('#2A1710', { roughness: .15 }), 0, .076, 0);
  mug.add(coffee);
  mug.rotation.y = -.5;
  return mug;
}

/* ---------- Laptop ---------- */

const LAPTOP = { width: .54, depth: .36, x: -.45, z: .1 };

function paintScreen(context, width, height, power, message) {
  const light = Math.min(1, power * 1.6);
  context.fillStyle = COLOURS.navy;
  context.fillRect(0, 0, width, height);
  const glow = context.createLinearGradient(0, 0, width, height);
  glow.addColorStop(0, `rgba(44, 102, 245, ${light})`);
  glow.addColorStop(1, `rgba(26, 72, 200, ${light})`);
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  // Squares rise along the bottom edge, like the ones in the hero.
  const cell = width / 26;
  for (let i = 0; i < 26; i++) {
    const tall = 1.2 + 4.4 * Math.max(0, (i - 9) / 17) ** 1.6 + ((i * 7) % 3) * .5;
    for (let j = 0; j < 7; j++) {
      const shown = clamp(power * 9 - j * .9 - i * .14);
      if (j > tall || !shown) continue;
      context.fillStyle = `rgba(216, 229, 253, ${shown * (1 - j / (tall + 1)) * .85})`;
      const size = cell * .78 * shown;
      context.fillRect(i * cell + (cell - size) / 2, height - (j + 1) * cell + (cell - size) / 2, size, size);
    }
  }

  context.fillStyle = `rgba(246, 248, 252, ${Math.max(0, power * 2.2 - .9)})`;
  context.textBaseline = 'alphabetic';
  context.font = `400 ${height * .185}px ${SERIF}`;
  message.forEach((line, i) => context.fillText(line, width * .075, height * (.27 + i * .19)));
}

export function createLaptop(message) {
  const body = createMaterial(COLOURS.cream, { roughness: .38, metalness: .15 });
  const laptop = createGroup(LAPTOP.x, DESK_HEIGHT + .005, LAPTOP.z);
  const { width, depth } = LAPTOP;

  laptop.add(place(createSlab(width, .016, depth, .024, body, .004), 0, .008, 0));
  // The keyboard is one picture, which is much lighter than 60 separate keys.
  const keyboard = createPicture(width * .88, depth * .44, 768, (context, w, h) => {
    context.fillStyle = '#7D6E58';
    context.fillRect(0, 0, w, h);
    context.fillStyle = '#F7F0E3';
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 14; i++) {
        const isSpace = row === 4 && i > 3 && i < 10;
        if (isSpace && i > 4) continue;
        context.beginPath();
        context.roundRect((i + .5) * (w / 15) + 3, (row + .28) * (h / 5.5) + 3, (w / 15) * (isSpace ? 6 : 1) - 6, h / 5.5 - 6, 7);
        context.fill();
      }
    }
  });
  keyboard.redraw();
  keyboard.mesh.rotation.x = -Math.PI / 2;
  keyboard.mesh.position.set(0, .0166, -.052);
  laptop.add(keyboard.mesh);
  laptop.add(place(createSlab(.17, .001, .095, .012, createMaterial('#DCCFB8', { roughness: .35 }), .0003), 0, .0166, .105));

  // The lid turns around its back edge.
  const lid = createGroup(0, .018, -depth / 2 + .006);
  lid.add(place(createSlab(width, .011, depth, .024, body, .003), 0, .0055, depth / 2));
  const screen = createPicture(width * .95, depth * .9, 1024, paintScreen, { glows: true });
  screen.mesh.rotation.x = Math.PI / 2;
  screen.mesh.position.set(0, -.0012, depth / 2);
  screen.redraw(0, message);
  lid.add(screen.mesh);
  const logo = createMesh(new PlaneGeometry(.032, .032), new MeshBasicMaterial({ color: COLOURS.white }), 0, .0115, depth / 2);
  logo.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  logo.castShadow = false;
  lid.add(logo);
  laptop.add(lid);

  let shownPower = 0;
  const edge = new Vector3();
  return {
    object: laptop,
    anchor: new Vector3(.06, .4, -.24),
    size: { centre: new Vector3(0, .17, -.06), box: [.58, .36, .46] },
    // `lidOpen` and `power` run from 0 to 1 during the entrance.
    setState(lidOpen, power) {
      lid.rotation.x = -lidOpen * 1.92;
      if (Math.abs(power - shownPower) > .004 || (power === 1 && shownPower !== 1)) {
        shownPower = power;
        screen.redraw(power, message);
      }
    },
    // The front edge of the lid, which the hand holds.
    getLidEdge(across) {
      lid.updateWorldMatrix(true, false);
      return lid.localToWorld(edge.set(across, .014, depth - .012));
    },
    getHandRest: (side) => ({ x: LAPTOP.x + side * .105, y: DESK_HEIGHT + .052, z: LAPTOP.z + .105 }),
    update(hover, open) {
      screen.mesh.material.color.setScalar(1 + hover * .12 + open * .2);
    },
    redraw: () => screen.redraw(shownPower, message),
  };
}

/* ---------- Notebook ---------- */

export function createNotebook() {
  const cover = createMaterial('#22346B', { roughness: .95, bumpMap: createWeave([7, 7], 3), bumpScale: 1.1 });
  const paper = createMaterial(COLOURS.paper, { roughness: .9 });
  const width = .235;
  const depth = .315;
  const notebook = createGroup(.28, DESK_HEIGHT, .13);
  notebook.rotation.y = -.16;
  const book = createGroup();
  book.add(place(createSlab(width, .005, depth, .014, cover, .0015), 0, .0025, 0));
  book.add(place(createSlab(width - .014, .018, depth - .014, .01, paper, .002), 0, .014, 0));

  const page = createPicture(width - .02, depth - .02, 384, (context, w, h) => {
    context.fillStyle = COLOURS.paper;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = COLOURS.ochre;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(w * .2, h * .84);
    context.bezierCurveTo(w * .95, h * .72, w * .05, h * .42, w * .74, h * .2);
    context.stroke();
    context.fillStyle = COLOURS.accent;
    for (const [x, y, size] of [[.2, .84, 30], [.48, .52, 34], [.74, .2, 46]]) {
      context.fillRect(w * x - size / 2, h * y - size / 2, size, size);
    }
  });
  page.redraw();
  page.mesh.rotation.x = -Math.PI / 2;
  page.mesh.position.y = .0236;
  book.add(page.mesh);

  const front = createGroup(-width / 2, .0245, 0);
  front.add(place(createSlab(width, .005, depth, .014, cover, .0015), width / 2, .0025, 0));
  const label = createPicture(.15, .07, 256, (context, w, h) => {
    context.fillStyle = COLOURS.paper;
    context.fillRect(0, 0, w, h);
    context.fillStyle = COLOURS.navy;
    context.font = `600 ${h * .44}px ${SANS}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('Education', w / 2, h * .54);
  });
  label.redraw();
  label.mesh.rotation.x = -Math.PI / 2;
  label.mesh.position.set(width / 2, .0056, -.05);
  front.add(label.mesh);
  front.add(place(createSlab(.007, .0015, depth + .001, .002, createMaterial(COLOURS.accent, { roughness: .5 }), .0004), width - .026, .0062, 0));
  book.add(front);
  notebook.add(book);

  const pen = createGroup(.158, .008, .01);
  const barrel = createMesh(new CapsuleGeometry(.0065, .15, 6, 14), createBrass());
  barrel.rotation.x = Math.PI / 2;
  const tip = createMesh(new CylinderGeometry(.0065, .0015, .02, 14), createBrass(), 0, 0, -.092);
  tip.rotation.x = Math.PI / 2;
  pen.add(barrel, tip);
  pen.rotation.y = .1;
  notebook.add(pen);

  return {
    object: notebook,
    anchor: new Vector3(.02, 0, .17),
    size: { centre: new Vector3(.02, .03, 0), box: [.38, .08, .38] },
    update(hover, open) {
      book.position.y = hover * .012 + open * .012;
      front.rotation.z = hover * .16 + open * 2.62;
    },
    redraw: label.redraw,
  };
}

/* ---------- Books ---------- */

export function createBooks() {
  const stack = createGroup(1.18, DESK_HEIGHT, -.1);
  stack.rotation.y = .2;
  const paper = createMaterial(COLOURS.paper, { roughness: .95 });
  const redraws = [];
  const books = [
    { title: 'Data Engineering', colour: '#3C6A69', ink: COLOURS.paper, size: [.35, .05, .25], turn: 0 },
    { title: 'Artificial Intelligence', colour: COLOURS.ochre, ink: '#1F1408', size: [.33, .043, .235], turn: -.09 },
    { title: 'Machine Learning', colour: COLOURS.cream, ink: COLOURS.navy, size: [.31, .04, .22], turn: .1 },
  ];
  let height = 0;
  const groups = books.map(({ title, colour, ink, size: [w, h, d], turn }) => {
    const cover = createMaterial(colour, { roughness: .5 });
    const book = createGroup(0, height, 0);
    const board = .005;
    book.add(place(createSlab(w, board, d, .008, cover, .0015), 0, board / 2, 0));
    book.add(place(createSlab(w, board, d, .008, cover, .0015), 0, h - board / 2, 0));
    book.add(place(createSlab(w - .014, h - board * 2, d - .012, .004, paper, .001), 0, h / 2, -.003));
    book.add(place(createSlab(w, h, .008, .003, cover, .0018), 0, h / 2, d / 2 - .002));
    const spine = createPicture(w * .94, h * .82, 640, (context, width, tall) => {
      context.fillStyle = colour;
      context.fillRect(0, 0, width, tall);
      context.fillStyle = ink;
      context.font = `600 ${tall * .62}px ${SANS}`;
      context.textBaseline = 'middle';
      context.fillText(title, width * .06, tall * .54);
      paintSquares(context, ['A.A', '.A.', 'A.A'], width * .9, tall * .24, tall * .19, ink);
    });
    spine.redraw();
    redraws.push(spine.redraw);
    spine.mesh.position.set(0, h / 2, d / 2 + .0026);
    book.add(spine.mesh);
    book.rotation.y = turn;
    height += h;
    stack.add(book);
    return book;
  });
  const topBook = groups.at(-1);
  const rest = topBook.position.y;

  return {
    object: stack,
    anchor: new Vector3(.05, .17, 0),
    size: { centre: new Vector3(0, .08, 0), box: [.4, .18, .32] },
    update(hover, open) {
      topBook.position.set(0, rest + hover * .014 + open * .085, open * .07);
      topBook.rotation.set(open * .42, .1 - hover * .1 - open * .3, 0);
    },
    redraw: () => redraws.forEach((redraw) => redraw()),
  };
}

/* ---------- Certificate frame ---------- */

export function createFrame() {
  const width = .4;
  const height = .3;
  const frame = createGroup(.5, DESK_HEIGHT, -.3);
  frame.rotation.y = .14;
  const leaning = createGroup();
  const border = createSlab(width, .022, height, .014, createBrass(), .005);
  border.rotation.x = Math.PI / 2;
  border.position.set(0, height / 2, 0);
  leaning.add(border);
  const picture = createPicture(width - .04, height - .04, 640, (context, w, h) => {
    context.fillStyle = '#F7F0E3';
    context.fillRect(0, 0, w, h);
    context.strokeStyle = COLOURS.brass;
    context.lineWidth = 5;
    context.strokeRect(26, 26, w - 52, h - 52);
    context.fillStyle = COLOURS.navy;
    context.textAlign = 'center';
    context.font = `400 ${h * .17}px ${SERIF}`;
    context.fillText('Achievements', w / 2, h * .3);
    context.fillStyle = COLOURS.accent;
    context.fillRect(w / 2 - 34, h * .37, 68, 5);
    // A medal made of squares.
    paintSquares(context, ['AA.....AA', '.AA...AA.', '..AA.AA..', '...AAA...', '..AAAAA..', '..AA.AA..', '..AAAAA..', '...AAA...'], w / 2 - 81, h * .46, 18, COLOURS.ochre);
  });
  picture.redraw();
  picture.mesh.position.set(0, height / 2, .0118);
  leaning.add(picture.mesh);
  const leg = createSlab(.05, .008, .24, .008, createMaterial('#3B2416'), .002);
  leg.rotation.x = 1.15;
  leg.position.set(0, .115, -.055);
  leaning.add(leg);
  leaning.rotation.x = -.14;
  frame.add(leaning);

  return {
    object: frame,
    anchor: new Vector3(0, .31, -.03),
    size: { centre: new Vector3(0, .15, -.02), box: [.42, .32, .12] },
    update(hover, open) {
      leaning.position.set(0, hover * .012 + open * .05, open * .1);
      leaning.rotation.x = -.14 + hover * .05 + open * .1;
      leaning.rotation.y = open * .3;
    },
    redraw: picture.redraw,
  };
}

/* ---------- Desk organiser ---------- */

export function createOrganiser() {
  const shell = createMaterial(COLOURS.teal, { roughness: .25 });
  const organiser = createGroup(.86, DESK_HEIGHT, -.27);
  const cup = [[0, .004], [.05, 0], [.054, .006], [.056, .118], [.054, .122], [.05, .118], [.048, .012], [0, .01]];
  organiser.add(createMesh(new LatheGeometry(cup.map(([x, y]) => new Vector2(x, y)), 36), shell));
  const band = createMesh(new CylinderGeometry(.0562, .0555, .014, 36, 1, true), createBrass(), 0, .035, 0);
  organiser.add(band);

  const tools = [
    [-.022, .012, .17, .2, COLOURS.accent],
    [.016, -.022, .2, -.1, COLOURS.cream],
    [.026, .016, .16, -.26, COLOURS.amber],
  ].map(([x, z, length, lean, colour]) => {
    const tool = createGroup(x, .012, z);
    tool.add(createMesh(new CylinderGeometry(.0068, .0068, length, 14), createMaterial(colour, { roughness: .4 }), 0, length / 2, 0));
    tool.add(createMesh(new CylinderGeometry(.0012, .0068, .024, 14), createMaterial(COLOURS.paper), 0, length + .012, 0));
    tool.rotation.set(z * 5, 0, lean);
    organiser.add(tool);
    return tool;
  });

  // A wooden ruler and a brush, a little taller than the pencils.
  const ruler = createGroup(-.012, .012, -.03);
  const scale = createPicture(.03, .25, 96, (context, w, h) => {
    context.fillStyle = '#E8CFA0';
    context.fillRect(0, 0, w, h);
    context.fillStyle = '#5B3A22';
    for (let i = 1; i < 25; i++) context.fillRect(0, (h * i) / 25, w * (i % 5 ? .3 : .52), 4);
  });
  scale.redraw();
  scale.mesh.position.set(0, .125, .0022);
  ruler.add(place(createSlab(.03, .004, .25, .002, createMaterial('#D9B27A', { roughness: .5 }), .001), 0, .125, 0), scale.mesh);
  ruler.children[0].rotation.x = Math.PI / 2;
  ruler.rotation.set(-.06, .25, .1);
  const brush = createGroup(.004, .012, .024);
  brush.add(createMesh(new CylinderGeometry(.0045, .006, .19, 12), createMaterial('#8E3F24', { roughness: .35 }), 0, .095, 0));
  brush.add(createMesh(new CylinderGeometry(.0085, .0062, .022, 14), createBrass(), 0, .2, 0));
  brush.add(createMesh(new CylinderGeometry(.002, .0092, .036, 14), createMaterial('#3A2A20', { roughness: 1 }), 0, .228, 0));
  brush.rotation.set(.1, 0, -.04);
  organiser.add(ruler, brush);
  tools.push(brush, ruler);

  return {
    object: organiser,
    anchor: new Vector3(0, .3, -.01),
    size: { centre: new Vector3(0, .14, 0), box: [.17, .3, .16] },
    update(hover, open) {
      tools.forEach((tool, i) => { tool.position.y = .012 + hover * (.012 + i * .006) + open * (.04 + i * .018); });
    },
    redraw() {},
  };
}

/* ---------- Phone ---------- */

export function createPhone() {
  const phone = createGroup(.8, DESK_HEIGHT, .22);
  phone.rotation.y = .3;
  const stand = createBrass();
  phone.add(place(createSlab(.1, .01, .09, .03, stand, .003), 0, .005, -.01));
  const support = createSlab(.05, .008, .12, .01, stand, .002);
  support.rotation.x = 1.2;
  support.position.set(0, .055, -.03);
  phone.add(support);

  const device = createGroup(0, .012, .012);
  const body = createSlab(.092, .009, .19, .016, createMaterial('#12161F', { roughness: .2, metalness: .5 }), .003);
  body.rotation.x = Math.PI / 2;
  body.position.y = .095;
  device.add(body);
  const screen = createPicture(.083, .18, 256, (context, w, h) => {
    const glow = context.createLinearGradient(0, 0, w, h);
    glow.addColorStop(0, '#5486FA');
    glow.addColorStop(1, '#1D4FD0');
    context.fillStyle = glow;
    context.fillRect(0, 0, w, h);
    context.fillStyle = COLOURS.white;
    context.textAlign = 'center';
    context.font = `400 ${w * .23}px ${SERIF}`;
    context.fillText('Say hello', w / 2, h * .3);
    context.fillStyle = 'rgba(246, 248, 252, .92)';
    for (const y of [.42, .57]) {
      context.beginPath();
      context.roundRect(w * .14, h * y, w * .72, h * .11, 18);
      context.fill();
    }
    context.fillStyle = COLOURS.accent;
    for (const y of [.42, .57]) {
      context.fillRect(w * .22, h * (y + .035), h * .04, h * .04);
      context.fillRect(w * .38, h * (y + .047), w * .36, h * .017);
    }
  }, { glows: true });
  screen.redraw();
  screen.mesh.position.set(0, .095, .0048);
  device.add(screen.mesh);
  device.rotation.x = -.3;
  phone.add(device);

  return {
    object: phone,
    anchor: new Vector3(.01, 0, .055),
    size: { centre: new Vector3(0, .1, -.02), box: [.15, .22, .16] },
    update(hover, open) {
      device.position.y = .012 + hover * .012 + open * .07;
      device.rotation.set(-.3 + open * .12, open * .25, 0);
      screen.mesh.material.color.setScalar(.5 + hover * .3 + open * .5);
    },
    redraw: screen.redraw,
  };
}

/* ---------- Clipboard: Leadership ---------- */

// A plan drawn as bars, with a small team beside it. It has no words, because the panel has them.
function paintPlan(context, w, h) {
  context.fillStyle = '#FBF7EE';
  context.fillRect(0, 0, w, h);
  context.fillStyle = COLOURS.navy;
  context.fillRect(w * .1, h * .15, w * .42, h * .022);
  context.fillStyle = '#B9A98C';
  context.fillRect(w * .1, h * .19, w * .28, h * .012);
  // The team: one person leads three
  const person = (x, y, size, colour) => {
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, size * .42, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.roundRect(x - size * .72, y + size * .55, size * 1.44, size * .95, [size * .7, size * .7, 0, 0]);
    context.fill();
  };
  const size = w * .062;
  context.strokeStyle = '#B9A98C';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(w * .5, h * .335);
  context.lineTo(w * .5, h * .375);
  context.moveTo(w * .2, h * .405);
  context.lineTo(w * .2, h * .375);
  context.lineTo(w * .8, h * .375);
  context.lineTo(w * .8, h * .405);
  context.moveTo(w * .5, h * .375);
  context.lineTo(w * .5, h * .405);
  context.stroke();
  person(w * .5, h * .262, size * 1.1, COLOURS.accent);
  for (const [x, colour] of [[.2, COLOURS.teal], [.5, COLOURS.ochre], [.8, COLOURS.teal]]) person(w * x, h * .44, size, colour);
  // The plan: bars that follow one another
  context.fillStyle = '#E4DAC6';
  for (let i = 0; i <= 6; i++) context.fillRect(w * (.1 + i * .1333), h * .57, 2, h * .36);
  [[.1, .3, COLOURS.teal], [.24, .34, COLOURS.ochre], [.42, .28, COLOURS.accent], [.55, .35, COLOURS.teal]].forEach(([x, length, colour], i) => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(w * x, h * (.59 + i * .085), w * length, h * .05, 5);
    context.fill();
  });
}

export function createClipboard() {
  const width = .235;
  const depth = .325;
  const clipboard = createGroup(.64, DESK_HEIGHT, .15);
  clipboard.rotation.y = .16;
  const board = createGroup();
  board.add(place(createSlab(width, .007, depth, .014, createMaterial('#B97A45', { roughness: .5 }), .002), 0, .0035, 0));
  const paper = createMaterial('#F1E7D3', { roughness: .95 });
  for (const [turn, y] of [[.035, .008], [-.022, .0092]]) {
    const sheet = createSlab(width - .03, .001, depth - .04, .001, paper, .0003);
    sheet.position.set(0, y, .008);
    sheet.rotation.y = turn;
    board.add(sheet);
  }
  // The top sheet is held by the clip, so it turns around that edge.
  const hinge = createGroup(0, .0104, -depth / 2 + .03);
  const plan = createPicture(width - .032, depth - .045, 512, paintPlan);
  plan.redraw();
  plan.mesh.rotation.x = -Math.PI / 2;
  plan.mesh.position.set(0, 0, (depth - .045) / 2 - .008);
  hinge.add(plan.mesh);
  const second = createPicture(width - .032, depth - .045, 256, (context, w, h) => {
    context.fillStyle = '#FBF7EE';
    context.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      context.fillStyle = i < 3 ? COLOURS.accent : '#D8C9AC';
      context.fillRect(w * .1, h * (.16 + i * .13), w * .075, w * .075);
      context.fillStyle = '#CDBB97';
      context.fillRect(w * .24, h * (.172 + i * .13), w * (.6 - (i % 3) * .1), 7);
    }
  });
  second.redraw();
  second.mesh.rotation.x = -Math.PI / 2;
  second.mesh.position.set(0, .0099, .0095);
  board.add(second.mesh, hinge);

  const brass = createBrass();
  board.add(place(createSlab(.105, .012, .034, .006, brass, .003), 0, .015, -depth / 2 + .022));
  const lever = createMesh(new CylinderGeometry(.0085, .0085, .07, 18), brass, 0, .0215, -depth / 2 + .012);
  lever.rotation.z = Math.PI / 2;
  board.add(lever);
  clipboard.add(board);

  return {
    object: clipboard,
    anchor: new Vector3(0, 0, .17),
    size: { centre: new Vector3(0, .02, 0), box: [.28, .06, .36] },
    update(hover, open) {
      board.position.y = hover * .012 + open * .05;
      board.rotation.x = open * .3;
      hinge.rotation.x = -hover * .1 - open * .5;
    },
    redraw() {},
  };
}

/* ---------- File holder: Projects ---------- */

export function createFiles() {
  const width = .27;
  const files = createGroup(1.02, DESK_HEIGHT, -.27);
  files.rotation.y = .16;
  const leather = createMaterial('#9A4E2A', { roughness: .62, bumpMap: createWeave([5, 5], 6), bumpScale: .35 });
  const wall = (w, h, d, x, y, z) => files.add(place(createSlab(w, h, d, .004, leather, .0025), x, y, z));
  wall(width, .008, .115, 0, .004, 0);
  wall(width, .15, .007, 0, .075, .054);
  wall(width, .2, .007, 0, .1, -.054);
  // The sides slope from the back to the front.
  for (const x of [-width / 2 + .0035, width / 2 - .0035]) {
    wall(.007, .15, .11, x, .075, 0);
    const slope = createSlab(.007, .007, .122, .003, leather, .002);
    slope.rotation.x = .43;
    slope.position.set(x, .174, -.0005);
    files.add(slope);
  }
  const brass = createBrass();
  const holder = createSlab(.128, .004, .05, .005, brass, .0015);
  holder.rotation.x = Math.PI / 2;
  holder.position.set(0, .082, .0585);
  const label = createPicture(.114, .036, 320, (context, w, h) => {
    context.fillStyle = COLOURS.paper;
    context.fillRect(0, 0, w, h);
    context.fillStyle = COLOURS.navy;
    context.font = `600 ${h * .56}px ${SANS}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('Projects', w / 2, h * .54);
  });
  label.redraw();
  label.mesh.position.set(0, .082, .0608);
  files.add(holder, label.mesh);

  // Three folders, each with its own tab.
  const folders = [
    { colour: '#E3C795', tab: .078, z: -.032, height: .235 },
    { colour: COLOURS.accent, tab: 0, z: -.004, height: .222 },
    { colour: '#F0E4CC', tab: -.078, z: .024, height: .205 },
  ].map(({ colour, tab, z, height }) => {
    const card = createMaterial(colour, { roughness: .8 });
    const folder = createGroup(0, .01, z);
    const back = createSlab(width - .026, .0025, height, .006, card, .0008);
    back.rotation.x = Math.PI / 2;
    back.position.y = height / 2;
    const ear = createSlab(.07, .0025, .034, .008, card, .0008);
    ear.rotation.x = Math.PI / 2;
    ear.position.set(tab, height + .006, 0);
    const paper = createSlab(width - .04, .006, height - .012, .002, createMaterial('#FBF7EE', { roughness: .95 }), .001);
    paper.rotation.x = Math.PI / 2;
    paper.position.set(0, height / 2 - .004, .005);
    const cover = createGroup(0, 0, .0095); // turns around the lower edge
    const front = createSlab(width - .026, .0025, height - .022, .006, card, .0008);
    front.rotation.x = Math.PI / 2;
    front.position.y = (height - .022) / 2;
    cover.add(front);
    folder.add(back, ear, paper, cover);
    files.add(folder);
    return { folder, cover, z };
  });

  return {
    object: files,
    anchor: new Vector3(0, .26, -.02),
    size: { centre: new Vector3(0, .13, 0), box: [.3, .27, .15] },
    update(hover, open) {
      folders.forEach(({ folder, cover, z }, i) => {
        const chosen = i === 1 ? 1 : 0; // the blue one comes out and opens
        folder.position.set(0, .01 + hover * (.008 + chosen * .02) + open * chosen * .15, z);
        folder.rotation.x = -open * (1 - chosen) * .02;
        cover.rotation.x = open * chosen * .62;
      });
    },
    redraw: label.redraw,
  };
}
