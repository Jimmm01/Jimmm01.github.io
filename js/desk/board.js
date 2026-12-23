// The Experience board on the wall: cork in a walnut frame, with papers and a blue thread.
// It has no text on purpose. It leads to the Experience page, which has the details.
// The photo beside it hangs in a frame of the same wood.

import {
  CatmullRomCurve3, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, TubeGeometry, Vector3,
} from '../vendor/three.min.js';
import {
  COLOURS, createGroup, createMaterial, createMesh, createSlab, createTexture,
} from './shapes.js';
import { drawCork, pictures } from '../pictures.js';

const WIDTH = 1.56;
const HEIGHT = .66;
const FRAME = .045;
const PIXELS = 1700; // of a paper's texture, for each metre

/* ---------- What is on the papers ---------- */

const paintPlain = (colour) => (context, width, height) => {
  context.fillStyle = colour;
  context.fillRect(0, 0, width, height);
};

const paintPhoto = (name) => (context, width, height) => {
  const margin = width * .07;
  const pictureWidth = width - margin * 2;
  const pictureHeight = height - margin * 2.9;
  paintPlain('#FBF7EE')(context, width, height);
  context.save();
  context.translate(margin, margin);
  context.beginPath();
  context.rect(0, 0, pictureWidth, pictureHeight);
  context.clip();
  pictures[name](context, pictureWidth, pictureHeight);
  context.restore();
};

function paintLines(context, width, height) {
  paintPlain(COLOURS.paper)(context, width, height);
  context.fillStyle = '#CDBB97';
  for (let y = .2; y < .94; y += .075) context.fillRect(width * .1, height * y, width * .8, 3);
  context.fillStyle = '#D99A7A';
  context.fillRect(width * .2, 0, 3, height);
}

function paintTicket(context, width, height) {
  const RUST = '#B5662E';
  const SAND = '#F2D9B4';
  paintPlain(RUST)(context, width, height);
  context.fillStyle = SAND;
  context.fillRect(width * .05, height * .12, width * .62, height * .76);
  context.fillStyle = RUST;
  context.fillRect(width * .09, height * .2, width * .54, height * .6);
  context.fillStyle = SAND;
  for (let column = 0; column < 5; column++) {
    for (let row = 0; row < 3; row++) {
      if ((column * 3 + row * 5) % 4) context.fillRect(width * (.17 + column * .08), height * (.29 + row * .15), width * .06, height * .11);
    }
  }
  for (let y = 0; y < height; y += 17) context.fillRect(width * .74, y, 5, 8);
}

const RED = '#C4532D';
// `x` and `y` are the middle of the paper, measured from the middle of the board.
const PAPERS = [
  { x: -.6, y: .002, width: .229, height: .338, turn: .05, pin: RED, curl: .012, paint: paintLines },
  { x: -.315, y: .097, width: .316, height: .272, turn: -.045, pin: COLOURS.brass, curl: .006, paint: paintPhoto('court') },
  { x: -.4, y: -.153, width: .142, height: .142, turn: .08, pin: COLOURS.amber, curl: .012, paint: paintPlain('#E0A95C') },
  { x: -.235, y: -.158, width: .142, height: .142, turn: -.05, pin: RED, curl: .012, paint: paintPlain('#7FA6A0') },
  { x: -.03, y: .042, width: .234, height: .289, turn: .035, pin: RED, curl: .006, paint: paintPhoto('flask') },
  { x: .225, y: .007, width: .262, height: .38, turn: -.03, pin: COLOURS.amber, curl: .01, paint: pictures.map },
  { x: .505, y: .097, width: .283, height: .251, turn: .055, pin: COLOURS.brass, curl: .006, paint: paintPhoto('shuttlecock') },
  { x: .465, y: -.158, width: .251, height: .114, turn: -.05, pin: RED, curl: .004, paint: paintTicket },
  { x: .67, y: -.108, width: .125, height: .164, turn: .06, pin: COLOURS.amber, curl: .012, paint: paintPlain(COLOURS.paper) },
];
const THREADED = [0, 1, 4, 6, 8]; // the papers whose pins hold the thread

/* ---------- Building ---------- */

// A sheet that bends away from the wall towards its lower corner.
function createPaper({ width, height, curl, paint }) {
  const geometry = new PlaneGeometry(width, height, 8, 10);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) / width + .5;
    const down = Math.max(0, .5 - position.getY(i) / height);
    position.setZ(i, curl * 2 * down ** 2.4 * (.45 + .55 * across));
  }
  geometry.computeVertexNormals();
  const map = createTexture(Math.round(width * PIXELS), Math.round(height * PIXELS), paint);
  return createMesh(geometry, createMaterial('#FFFFFF', { map, roughness: .92, side: DoubleSide }));
}

function createCork() {
  const map = createTexture(1024, 512, (context, width, height) => drawCork(context, width, height, 9000));
  return createMesh(new PlaneGeometry(WIDTH - .05, HEIGHT - .05), createMaterial('#FFFFFF', { map, roughness: 1 }), 0, 0, .012);
}

// The four sides of a rectangle: [length, x, y, is upright].
const getSides = (width, height, corner) => [
  [width + corner, 0, height / 2, false], [width + corner, 0, -height / 2, false],
  [height + corner, -width / 2, 0, true], [height + corner, width / 2, 0, true],
];

// The portrait in a walnut frame, with a brass edge and a cream mount. It is not a control.
const PORTRAIT = { width: .37, height: .4625, mount: .034, bar: .03 };

export function createPortrait(wood, image) {
  const { width, height, mount, bar } = PORTRAIT;
  const portrait = createGroup();
  const grain = wood.clone();
  grain.repeat.set(.3, .5);
  const walnut = createMaterial('#FFFFFF', { map: grain, roughness: .36 });
  const brass = createMaterial(COLOURS.brass, { roughness: .3, metalness: .88 });
  const inner = [width + mount * 2, height + mount * 2];
  const addSides = (sides, thickness, depth, material, z) => {
    for (const [length, x, y, isUpright] of sides) {
      const piece = createSlab(length, depth, thickness, .004, material, Math.min(.006, thickness * .3));
      piece.rotation.x = Math.PI / 2;
      const side = createGroup(x, y, z, piece);
      if (isUpright) side.rotation.z = Math.PI / 2;
      portrait.add(side);
    }
  };
  addSides(getSides(inner[0] + bar, inner[1] + bar, bar), bar, .04, walnut, .02);
  addSides(getSides(inner[0] - .002, inner[1] - .002, .005), .005, .012, brass, .026);
  portrait.add(createMesh(new PlaneGeometry(...inner), createMaterial('#F3EADA', { roughness: .95 }), 0, 0, .016));
  addSides(getSides(width + .003, height + .003, .003), .003, .003, createMaterial('#D9CBB1'), .0165);
  // Shown as it is: the lights of the room do not change the colours of the photograph.
  const map = createTexture(784, 980, (context, w, h) => {
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, w, h);
  });
  const photo = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false }));
  photo.position.z = .0175;
  portrait.add(photo);
  return portrait;
}

export function createBoard(wood) {
  const board = createGroup();
  const hanging = createGroup(0, 0, 0, board); // the scene places this one, and the board moves inside it
  board.add(createCork());

  const grain = wood.clone();
  grain.repeat.set(.5, .6);
  const walnut = createMaterial('#FFFFFF', { map: grain, roughness: .4 });
  for (const [length, x, y, isUpright] of getSides(WIDTH, HEIGHT, FRAME)) {
    const bar = createSlab(length, .05, FRAME, .008, walnut, .006);
    bar.rotation.x = Math.PI / 2;
    const side = createGroup(x, y, .02, bar);
    if (isUpright) side.rotation.z = Math.PI / 2;
    board.add(side);
  }

  // A thin blue edge that appears under the pointer
  const edge = createGroup(0, 0, .03);
  const edgeMaterial = new MeshBasicMaterial({ color: COLOURS.accent, transparent: true, toneMapped: false });
  for (const [length, x, y, isUpright] of getSides(WIDTH + .068, HEIGHT + .068, .009)) {
    const line = new Mesh(new PlaneGeometry(isUpright ? .009 : length, isUpright ? length : .009), edgeMaterial);
    line.position.set(x, y, 0);
    edge.add(line);
  }
  board.add(edge);

  // Every paper hangs from its pin, so it can swing a little.
  const papers = PAPERS.map((paper, i) => {
    const hang = paper.height / 2 - .014;
    const depth = .022 + (i % 3) * .005;
    const group = createGroup(paper.x, paper.y + hang, depth);
    const sheet = createPaper(paper);
    sheet.position.set(0, -hang, .004);
    group.add(sheet, createMesh(new SphereGeometry(.0115, 20, 14), createMaterial(paper.pin, { roughness: .25 }), 0, 0, .02));
    board.add(group);
    return { group, depth, turn: paper.turn };
  });

  const points = [];
  THREADED.forEach((index, i) => {
    const { x, y } = papers[index].group.position;
    if (i) {
      const before = papers[THREADED[i - 1]].group.position;
      points.push(new Vector3((x + before.x) / 2, Math.min(y, before.y) - .028, .052));
    }
    points.push(new Vector3(x, y, .046));
  });
  const threadMaterial = createMaterial(COLOURS.accent, { roughness: .6 });
  const thread = createMesh(new TubeGeometry(new CatmullRomCurve3(points), 120, .0022, 6), threadMaterial);
  board.add(thread);

  return {
    object: hanging,
    anchor: new Vector3(0, HEIGHT / 2 + .055, .03),
    size: { centre: new Vector3(0, 0, .04), box: [WIDTH + .1, HEIGHT + .1, .1] },
    update(hover, open) {
      const lift = Math.max(hover, open * .6);
      board.position.z = lift * .05;
      board.scale.setScalar(1 + lift * .025);
      edge.visible = hover > .01;
      edgeMaterial.opacity = hover;
      threadMaterial.emissiveIntensity = lift * .9;
      papers.forEach(({ group, depth, turn }, i) => {
        group.position.z = depth + lift * .012;
        group.rotation.z = turn + lift * (i % 2 ? .05 : -.05);
      });
    },
    redraw() {},
  };
}
