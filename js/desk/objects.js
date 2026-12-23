// The furniture and the six objects a visitor can choose.
//
// Every object is returned as { object, anchor, size, update }:
//   anchor  the point its label is attached to
//   size    a simple box used to notice the pointer
//   update  moves it. `hover` and `open` run from 0 to 1

import {
  CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from '../vendor/three.min.js';
import {
  COLOURS, createGroup, createMaterial, createMesh, createSlab, place,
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

export function createDesk() {
  const top = createMaterial('#E9EEFA', { roughness: .3 });
  const metal = createMaterial(COLOURS.navySoft, { roughness: .35, metalness: .6 });
  const desk = createGroup();
  desk.add(place(createSlab(2.66, .04, .84, .07, top, .012), .22, DESK_HEIGHT - .02, -.03));
  const edge = createSlab(2.6, .016, .78, .06, createMaterial('#8FA9E6', { roughness: .4 }), .003);
  desk.add(place(edge, .22, DESK_HEIGHT - .048, -.03));
  for (const x of [-.98, 1.42]) {
    desk.add(place(createSlab(.05, .03, .66, .02, metal), x, .015, -.03));
    for (const z of [-.28, .22]) {
      const leg = createMesh(new CylinderGeometry(.018, .014, DESK_HEIGHT - .07, 16), metal, x, (DESK_HEIGHT - .05) / 2 + .01, z);
      desk.add(leg);
    }
  }
  const mat = createSlab(.92, .005, .42, .03, createMaterial('#AFC2EE', { roughness: .85 }), .002);
  desk.add(place(mat, -.45, DESK_HEIGHT + .0025, .13));
  return desk;
}

export function createChair() {
  const shell = createMaterial('#2A4483', { roughness: .5 });
  const cushion = createMaterial('#38549A', { roughness: .9 });
  const metal = createMaterial('#C4D2F3', { roughness: .25, metalness: .7 });
  const chair = createGroup();

  chair.add(place(createSlab(.5, .035, .48, .14, shell, .014), 0, .425, 0));
  chair.add(place(createSlab(.46, .055, .44, .13, cushion, .024), 0, .465, 0));

  // The back is one soft shape that curves around the person.
  const geometry = new SphereGeometry(1, 48, 32);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const soften = (value) => Math.sign(value) * Math.abs(value) ** .62;
    const x = soften(position.getX(i)) * .235;
    const y = soften(position.getY(i)) * .165;
    position.setXYZ(i, x, y, position.getZ(i) * .024 - x * x * 1.5);
  }
  geometry.computeVertexNormals();
  const back = createMesh(geometry, shell, 0, .7, .27);
  back.rotation.x = .12;
  const support = createSlab(.07, .014, .26, .02, metal, .004);
  support.rotation.x = -1.3;
  support.position.set(0, .54, .255);
  chair.add(back, support);

  chair.add(createMesh(new CylinderGeometry(.026, .026, .3, 20), metal, 0, .27, 0));
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + .3;
    const spoke = createMesh(new CapsuleGeometry(.017, .25, 6, 12), metal, Math.sin(angle) * .14, .1, Math.cos(angle) * .14);
    spoke.rotation.set(Math.PI / 2 - .14, angle, 0, 'YXZ');
    const wheel = createMesh(new SphereGeometry(.032, 16, 12), createMaterial(COLOURS.navy, { roughness: .4 }), Math.sin(angle) * .28, .034, Math.cos(angle) * .28);
    chair.add(spoke, wheel);
  }
  return chair;
}

export function createLamp() {
  const metal = createMaterial(COLOURS.white, { roughness: .35 });
  const lamp = createGroup(-1, DESK_HEIGHT, -.27);
  lamp.add(place(createSlab(.17, .02, .17, .085, metal, .006), 0, .01, 0));
  const arm = new CatmullRomCurve3([[0, .01, 0], [-.01, .3, 0], [.04, .5, .02], [.17, .57, .07], [.27, .53, .11]].map((point) => new Vector3(...point)));
  lamp.add(createMesh(new TubeGeometry(arm, 40, .0095, 10), metal));
  const shade = createGroup(.29, .5, .12);
  shade.add(createMesh(new CylinderGeometry(.026, .078, .07, 36), metal, 0, .012, 0));
  const bulb = createMesh(new SphereGeometry(.045, 20, 12), new MeshBasicMaterial({ color: '#FFFFFF' }), 0, -.024, 0);
  bulb.scale.set(1.45, .22, 1.45);
  bulb.castShadow = false;
  shade.add(bulb);
  shade.rotation.set(-.15, 0, .2);
  lamp.add(shade);
  return { object: lamp, bulb: bulb.material };
}

export function createMug() {
  const glaze = createMaterial(COLOURS.white, { roughness: .25 });
  const mug = createGroup(.02, DESK_HEIGHT, -.24);
  mug.add(createMesh(new LatheGeometry([[0, .004], [.03, 0], [.036, .006], [.038, .088], [.034, .09], [.033, .012], [0, .01]].map(([x, y]) => new Vector2(x, y)), 32), glaze));
  const handle = createMesh(new TorusGeometry(.024, .006, 10, 24), glaze, .044, .047, 0);
  mug.add(handle);
  const coffee = createMesh(new CylinderGeometry(.034, .034, .002, 24), createMaterial(COLOURS.navy, { roughness: .15 }), 0, .076, 0);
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
      const shown = Math.max(0, Math.min(1, power * 9 - j * .9 - i * .14));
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
  const body = createMaterial('#B9CAF2', { roughness: .28, metalness: .75 });
  const laptop = createGroup(LAPTOP.x, DESK_HEIGHT + .005, LAPTOP.z);
  const { width, depth } = LAPTOP;

  laptop.add(place(createSlab(width, .016, depth, .024, body, .004), 0, .008, 0));
  // The keyboard is one picture, which is much lighter than 60 separate keys.
  const keyboard = createPicture(width * .88, depth * .44, 768, (context, w, h) => {
    context.fillStyle = '#142650';
    context.fillRect(0, 0, w, h);
    context.fillStyle = '#3F5B9E';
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
  laptop.add(place(createSlab(.17, .001, .095, .012, createMaterial('#A5B9EA', { roughness: .3, metalness: .6 }), .0003), 0, .0166, .105));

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
    anchor: new Vector3(LAPTOP.x + .06, DESK_HEIGHT + .4, LAPTOP.z - .24),
    size: { centre: new Vector3(LAPTOP.x, DESK_HEIGHT + .17, LAPTOP.z - .06), box: [.58, .36, .46] },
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
  const cover = createMaterial('#17306B', { roughness: .6 });
  const paper = createMaterial(COLOURS.white, { roughness: .85 });
  const width = .235;
  const depth = .315;
  const notebook = createGroup(.28, DESK_HEIGHT, .13);
  notebook.rotation.y = -.16;
  const book = createGroup();
  book.add(place(createSlab(width, .005, depth, .014, cover, .0015), 0, .0025, 0));
  book.add(place(createSlab(width - .014, .018, depth - .014, .01, paper, .002), 0, .014, 0));

  const page = createPicture(width - .02, depth - .02, 384, (context, w, h) => {
    context.fillStyle = COLOURS.white;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#84AAFD';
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
  const label = createPicture(.12, .07, 256, (context, w, h) => {
    context.fillStyle = COLOURS.pale;
    context.fillRect(0, 0, w, h);
    context.fillStyle = COLOURS.navy;
    context.font = `400 ${h * .46}px ${SERIF}`;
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
  const barrel = createMesh(new CapsuleGeometry(.0065, .15, 6, 14), createMaterial(COLOURS.accent, { roughness: .3 }));
  barrel.rotation.x = Math.PI / 2;
  const tip = createMesh(new CylinderGeometry(.0065, .0015, .02, 14), createMaterial('#B9CAF2', { roughness: .3, metalness: .7 }), 0, 0, -.092);
  tip.rotation.x = Math.PI / 2;
  pen.add(barrel, tip);
  pen.rotation.y = .1;
  notebook.add(pen);

  return {
    object: notebook,
    anchor: new Vector3(.28, DESK_HEIGHT + .05, .1),
    size: { centre: new Vector3(.3, DESK_HEIGHT + .03, .13), box: [.38, .08, .38] },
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
  const paper = createMaterial('#EAF0FC', { roughness: .9 });
  const redraws = [];
  const books = [
    { title: 'Data Engineering', colour: '#17306B', ink: COLOURS.pale, size: [.35, .05, .25], turn: 0 },
    { title: 'Artificial Intelligence', colour: COLOURS.accent, ink: '#FFFFFF', size: [.33, .043, .235], turn: -.09 },
    { title: 'Machine Learning', colour: '#A9C3FC', ink: COLOURS.navy, size: [.31, .04, .22], turn: .1 },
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
    anchor: new Vector3(1.18, DESK_HEIGHT + .17, -.1),
    size: { centre: new Vector3(1.18, DESK_HEIGHT + .08, -.1), box: [.4, .18, .32] },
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
  const border = createSlab(width, .022, height, .014, createMaterial(COLOURS.accent, { roughness: .35 }), .005);
  border.rotation.x = Math.PI / 2;
  border.position.set(0, height / 2, 0);
  leaning.add(border);
  const picture = createPicture(width - .04, height - .04, 640, (context, w, h) => {
    context.fillStyle = COLOURS.white;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#B2CBFE';
    context.lineWidth = 5;
    context.strokeRect(26, 26, w - 52, h - 52);
    context.fillStyle = COLOURS.navy;
    context.textAlign = 'center';
    context.font = `400 ${h * .17}px ${SERIF}`;
    context.fillText('Achievements', w / 2, h * .3);
    context.fillStyle = COLOURS.accent;
    context.fillRect(w / 2 - 34, h * .37, 68, 5);
    // A medal made of squares.
    paintSquares(context, ['AA.....AA', '.AA...AA.', '..AA.AA..', '...AAA...', '..AAAAA..', '..AA.AA..', '..AAAAA..', '...AAA...'], w / 2 - 81, h * .46, 18, COLOURS.accent);
  });
  picture.redraw();
  picture.mesh.position.set(0, height / 2, .0118);
  leaning.add(picture.mesh);
  const leg = createSlab(.05, .008, .24, .008, createMaterial(COLOURS.navySoft), .002);
  leg.rotation.x = 1.15;
  leg.position.set(0, .115, -.055);
  leaning.add(leg);
  leaning.rotation.x = -.14;
  frame.add(leaning);

  return {
    object: frame,
    anchor: new Vector3(.5, DESK_HEIGHT + .31, -.33),
    size: { centre: new Vector3(.5, DESK_HEIGHT + .15, -.32), box: [.42, .32, .12] },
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
  const shell = createMaterial('#F1F5FD', { roughness: .4 });
  const organiser = createGroup(.86, DESK_HEIGHT, -.27);
  const cup = [[0, .004], [.05, 0], [.054, .006], [.056, .118], [.054, .122], [.05, .118], [.048, .012], [0, .01]];
  organiser.add(createMesh(new LatheGeometry(cup.map(([x, y]) => new Vector2(x, y)), 36), shell));
  const band = createMesh(new CylinderGeometry(.0562, .0555, .014, 36, 1, true), createMaterial(COLOURS.accent, { roughness: .4 }), 0, .035, 0);
  organiser.add(band);

  const tools = [
    [-.022, .012, .17, .2, COLOURS.accent],
    [.016, -.022, .2, -.1, COLOURS.navySoft],
    [.026, .016, .16, -.26, COLOURS.sky],
  ].map(([x, z, length, lean, colour]) => {
    const tool = createGroup(x, .012, z);
    tool.add(createMesh(new CylinderGeometry(.0068, .0068, length, 14), createMaterial(colour, { roughness: .4 }), 0, length / 2, 0));
    tool.add(createMesh(new CylinderGeometry(.0012, .0068, .024, 14), createMaterial(COLOURS.pale), 0, length + .012, 0));
    tool.rotation.set(z * 5, 0, lean);
    organiser.add(tool);
    return tool;
  });

  // A small pennant, for the teams.
  const flag = createGroup(-.004, .012, -.004);
  flag.add(createMesh(new CylinderGeometry(.0035, .0035, .27, 10), createMaterial('#B9CAF2', { roughness: .3, metalness: .7 }), 0, .135, 0));
  const cloth = createMesh(new CylinderGeometry(.052, .052, .004, 3), createMaterial(COLOURS.accent, { roughness: .7 }), .032, .232, 0);
  cloth.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  cloth.scale.set(.72, 1, 1);
  flag.add(cloth);
  organiser.add(flag);

  return {
    object: organiser,
    anchor: new Vector3(.86, DESK_HEIGHT + .3, -.28),
    size: { centre: new Vector3(.86, DESK_HEIGHT + .14, -.27), box: [.17, .3, .16] },
    update(hover, open) {
      tools.forEach((tool, i) => { tool.position.y = .012 + hover * (.012 + i * .006) + open * (.04 + i * .018); });
      flag.position.y = .012 + hover * .02 + open * .075;
      flag.rotation.y = -hover * .3 - open * .8;
    },
    redraw() {},
  };
}

/* ---------- Phone ---------- */

export function createPhone() {
  const phone = createGroup(.74, DESK_HEIGHT, .15);
  phone.rotation.y = .3;
  const stand = createMaterial('#B9CAF2', { roughness: .3, metalness: .7 });
  phone.add(place(createSlab(.1, .01, .09, .03, stand, .003), 0, .005, -.01));
  const support = createSlab(.05, .008, .12, .01, stand, .002);
  support.rotation.x = 1.2;
  support.position.set(0, .055, -.03);
  phone.add(support);

  const device = createGroup(0, .012, .012);
  const body = createSlab(.092, .009, .19, .016, createMaterial('#142650', { roughness: .3, metalness: .4 }), .003);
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
    anchor: new Vector3(.75, DESK_HEIGHT + .2, .1),
    size: { centre: new Vector3(.74, DESK_HEIGHT + .1, .12), box: [.15, .22, .16] },
    update(hover, open) {
      device.position.y = .012 + hover * .012 + open * .07;
      device.rotation.set(-.3 + open * .12, open * .25, 0);
      screen.mesh.material.color.setScalar(.5 + hover * .3 + open * .5);
    },
    redraw: screen.redraw,
  };
}
