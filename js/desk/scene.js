// The digital desk: the room, its lights, the camera and the entrance.
// digital-desk.js loads this file only when a visitor comes near the section.

import {
  BoxGeometry, CatmullRomCurve3, Color, CustomBlending, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, NeutralToneMapping, OneFactor, PCFShadowMap, PMREMGenerator, PerspectiveCamera,
  PlaneGeometry, PointLight, Raycaster, Scene, SpotLight, SrcAlphaFactor, Vector2, Vector3, WebGLRenderer, ZeroFactor,
} from '../vendor/three.min.js';
import {
  COLOURS, clamp, createMaterial, createMesh, createRandom, createTexture, createWood, ease, mix,
} from './shapes.js';
import { createBoard, createPortrait } from './board.js';
import { createCharacter } from './character.js';
import {
  DESK_HEIGHT, createBooks, createChair, createClipboard, createDesk, createFiles, createFrame, createLamp, createLaptop,
  createMug, createNotebook, createOrganiser, createPhone, createRug,
} from './objects.js';

const ENTRANCE = 6; // seconds
const READY = 5.6; // when the labels appear
const LAMP_ON = new Color('#FFE3B0');

// The camera looks at `target` from `turn` (to the right) and `tilt` (upwards).
// `wide` and `tall` are how much of the room must fit around the target.
const VIEWS = {
  start: { target: [.35, .95, .5], turn: .74, tilt: .3, wide: 2, tall: 1.2 },
  screen: { target: [-.3, .92, .05], turn: .42, tilt: .32, wide: .74, tall: .52 },
  desk: { target: [.13, 1.09, .2], turn: .42, tilt: .36, wide: 1.72, tall: 1.13 },
  short: { target: [.78, 1.03, .2], turn: .42, tilt: .36, wide: 2.5, tall: 1.04 },
  compact: { target: [.03, 1.3, .1], turn: .2, tilt: .58, wide: 1, tall: 1.2 },
};

// Where things stand, as [x, z]. The board on the wall also has a height, and an object that is
// smaller than usual has its size last: [x, z, height, size]. The photo on the wall is [x, height, size].
// Phones and upright tablets use the compact desk, so everything is larger.
// A phone held sideways has more width than height, so its board hangs beside the desk.
const LAYOUTS = {
  desk: {
    notebook: [.24, .14], clipboard: [.62, .16], phone: [.96, .24], frame: [.38, -.31], organiser: [.72, -.28], files: [1.0, -.27],
    books: [1.32, -.13], board: [-.2, -1.2, 1.33, 1], portrait: [.93, 1.33, 1],
  },
  short: {
    notebook: [.24, .14], clipboard: [.62, .16], phone: [.96, .24], frame: [.38, -.31], organiser: [.72, -.28], files: [1.0, -.27],
    books: [1.32, -.13], board: [1.86, -1.2, 1.04, .78], portrait: [2.72, 1.04, .8],
  },
  compact: {
    notebook: [.08, .18], clipboard: [.36, .2], phone: [.6, .25], frame: [.03, -.31], organiser: [.32, -.31], files: [.56, -.3],
    books: [.8, -.02, undefined, .86], board: [-.34, -1.2, 1.33, .8], portrait: [.53, 1.34, .84],
  },
};
const BOARD_VIEW = { turn: .02, tilt: .02, wide: .8, tall: .36 }; // just before the Experience page opens
const COMPACT_ASPECT = .95;
const SHORT_HEIGHT = 500; // pixels

/* ---------- Room ---------- */

// A soft round fade from white to black, with no visible edge.
const createFade = () => createTexture(256, 256, (context) => {
  const fade = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let step = 0; step <= 16; step++) {
    const tone = Math.round(255 * Math.cos((step / 32) * Math.PI) ** 3);
    fade.addColorStop(step / 16, `rgb(${tone}, ${tone}, ${tone})`);
  }
  context.fillStyle = fade;
  context.fillRect(0, 0, 256, 256);
}, { isColour: false });

// The floor fades out, so the room melts into the colour of the page section.
function createFloor() {
  const floor = createMesh(
    new PlaneGeometry(9, 9),
    createMaterial('#2A2A3C', { roughness: .75, transparent: true, alphaMap: createFade() }),
    .1, 0, .5,
  );
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  return floor;
}

// A soft pool of light that adds to what is behind it.
function createGlow(colour, width, height) {
  const material = new MeshBasicMaterial({
    color: colour, map: createFade(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
    blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, // keeps the canvas see-through, so the glow has no edge
  });
  return new Mesh(new PlaneGeometry(width, height), material);
}

// Data squares on the back wall. They light up in a ripple when the laptop opens.
function createWall() {
  const random = createRandom(11);
  const squares = [];
  const CELL = .125;
  for (let row = 0; row < 17; row++) {
    for (let column = -20; column <= 22; column++) {
      const x = column * CELL + .2;
      const y = .2 + row * CELL;
      const spread = Math.hypot((x + .1) / 2.7, (y - 1) / 1.25);
      if (random() < spread ** 1.5 * 1.15) continue;
      const loose = clamp(spread * 1.3 - .5);
      squares.push({
        x: x + (random() - .5) * CELL * loose,
        y: y + (random() - .5) * CELL * loose,
        size: CELL * .74 * (1 - loose * random() * .7),
        turn: (random() - .5) * loose,
        glow: (1 - clamp(spread)) * (.1 + .9 * random() ** 3),
        distance: Math.hypot(x + .45, y - .95),
      });
    }
  }
  const wall = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ toneMapped: false }), squares.length);
  const matrix = new Matrix4();
  squares.forEach(({ x, y, size, turn }, i) => {
    matrix.makeRotationZ(turn).scale(new Vector3(size, size, 1)).setPosition(x, y, -1.25);
    wall.setMatrixAt(i, matrix);
  });

  const base = new Color(COLOURS.navy);
  const quiet = new Color('#10214A');
  const bright = new Color('#1D3B86');
  const flash = new Color('#6F9BFF');
  const colour = new Color();
  // `time` counts from the moment the screen turns on.
  function update(presence, time) {
    squares.forEach((square, i) => {
      const since = time - square.distance * .42;
      colour.copy(base).lerp(quiet, presence * .75);
      colour.lerp(bright, ease(0, .5, since) * square.glow * .8);
      if (since > 0 && since < .9) colour.lerp(flash, Math.sin((since / .9) * Math.PI) ** 2 * .6 * (1 - square.distance / 4));
      wall.setColorAt(i, colour);
    });
    wall.instanceColor.needsUpdate = true;
  }
  return { object: wall, update };
}

// Soft boxes of light that are only seen as reflections.
function createReflections(renderer) {
  const room = new Scene();
  room.background = new Color('#101F45');
  const add = (colour, strength, width, height, x, y, z) => {
    const panel = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(strength) }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  add('#FFE6C4', 6, 5, 3, -3, 5, 2);
  add('#8FB0FF', 3, 1.5, 5, 6, 2, -2);
  add('#FFC98A', 2.5, 5, 2, -4, 1.5, -5);
  add('#F5EBD9', 1.6, 4, 3, 3, 3, 6);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, .03);
  generator.dispose();
  return texture;
}

/* ---------- Scene ---------- */

export function createDeskScene(canvas, { message, portrait: portraitImage, reducedMotion, getHeadingBottom, onFrame, onReady }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = createReflections(renderer);
  scene.environmentIntensity = .5;
  const camera = new PerspectiveCamera(28, 1, .1, 30);

  const wood = createWood([.42, .85]);
  const laptop = createLaptop(message);
  const objects = {
    laptop, notebook: createNotebook(), books: createBooks(), frame: createFrame(), organiser: createOrganiser(), phone: createPhone(),
    clipboard: createClipboard(), files: createFiles(),
    board: createBoard(wood),
  };
  const portrait = portraitImage && createPortrait(wood, portraitImage);
  const names = Object.keys(objects);
  const desks = { desk: createDesk(wood, -1.11, 1.55), compact: createDesk(wood, -1.11, 1.02) };
  const chair = createChair(wood);
  const lamp = createLamp();
  const wall = createWall();
  const character = createCharacter();
  const mug = createMug();
  const lampGlow = createGlow('#B85A00', 5.4, 3.6);
  lampGlow.position.set(-.3, 1.15, -1.24);
  const marker = createGlow(COLOURS.accent, 1, 1); // on the desk, under the object the pointer is on
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = DESK_HEIGHT + .004;
  scene.add(createFloor(), createRug(), wall.object, lampGlow, desks.desk, desks.compact, marker);
  scene.add(chair, lamp.object, mug, character.object);
  if (portrait) scene.add(portrait);
  names.forEach((name) => scene.add(objects[name].object));

  /* Lights */

  const ambient = new HemisphereLight('#E4DCD6', '#1A2238', .62);
  const key = new SpotLight('#FFE9CF', 54, 9, .56, .7, 1.6);
  key.position.set(-1.6, 3.6, 2.4);
  key.target.position.set(.15, .6, .2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1.5;
  key.shadow.camera.far = 7;
  key.shadow.bias = -.0002;
  key.shadow.normalBias = .02;
  key.shadow.radius = 4;
  const rim = new DirectionalLight('#7FA0F2', 1.7);
  rim.position.set(2.6, 2.2, -2.4);
  const lampLight = new PointLight('#FFB566', 1.5, 1.25, 1.5);
  lampLight.position.set(-.7, DESK_HEIGHT + .42, -.13);
  const screenLight = new PointLight('#5B8DFF', 0, 2.4, 1.6);
  screenLight.position.set(-.45, DESK_HEIGHT + .2, .12);
  scene.add(ambient, key, key.target, rim, lampLight, screenLight);

  /* Entrance: every position is worked out from one time, so it can be skipped or replayed. */

  const path = new CatmullRomCurve3([[2.15, 2.05], [1.25, 1.36], [.42, .95], [-.3, .82]].map(([x, z]) => new Vector3(x, 0, z)));
  const pathLength = path.getLength();
  const SEAT = { x: -.45, zOut: 1.12, zIn: .7, turn: -.45 };
  const point = new Vector3();
  const tangent = new Vector3();

  function setEntrance(time) {
    // Walk in
    const walk = clamp(time / 2.05);
    const travelled = walk < .8 ? walk * 1.111 : 1 - .111 * ((1 - walk) / .2) ** 2;
    path.getPointAt(clamp(travelled), point);
    path.getTangentAt(clamp(travelled), tangent);
    const walkHeading = Math.atan2(-tangent.x, -tangent.z);

    // Sit down, then roll in
    const sit = ease(2.05, 2.95, time);
    const roll = ease(2.8, 3.55, time);
    const seatTurn = SEAT.turn * (1 - ease(2.75, 3.35, time));
    const seatZ = mix(SEAT.zOut, SEAT.zIn, roll);
    chair.position.set(SEAT.x, 0, seatZ);
    chair.rotation.y = seatTurn;

    const x = mix(point.x, SEAT.x, sit);
    const z = mix(point.z, seatZ + .02, sit);
    const heading = mix(walkHeading, seatTurn, ease(1.7, 2.6, time));
    const hips = mix(character.STANDING, .565, sit) - Math.sin(sit * Math.PI) * .02;

    // Feet: planted in front of the chair, then under the desk
    const feet = [-1, 1].map((side) => {
      const step = ease(2.85 + (side > 0 ? .12 : 0), 3.4 + (side > 0 ? .12 : 0), time);
      return [
        mix(-.33 + side * .1, SEAT.x + side * .12, step),
        mix(.76 + side * .045, .36, step),
        Math.sin(step * Math.PI) * .03,
      ];
    });

    // The right hand lifts the lid, then both rest on the keyboard
    const lidOpen = ease(3.62, 4.45, time);
    const power = clamp((time - 4.15) / .95);
    laptop.setState(lidOpen, power);
    const lidEdge = laptop.getLidEdge(.13);
    const hands = [-1, 1].map((side) => {
      const rest = laptop.getHandRest(side);
      const lap = { x: x + side * .12, y: .69, z: z - .27 };
      const toLap = ease(2.45, 2.95, time);
      if (side > 0) {
        const reach = ease(3.2, 3.62, time);
        const release = ease(4.02, 4.55, time);
        const held = { x: mix(lap.x, lidEdge.x, reach), y: mix(lap.y, lidEdge.y + .02, reach) + Math.sin(reach * Math.PI) * .07, z: mix(lap.z, lidEdge.z + .035, reach) };
        return { x: mix(held.x, rest.x, release), y: mix(held.y, rest.y, release), z: mix(held.z, rest.z, release), amount: toLap };
      }
      const reach = ease(4.1, 4.65, time);
      return { x: mix(lap.x, rest.x, reach), y: mix(lap.y, rest.y, reach) + Math.sin(reach * Math.PI) * .08, z: mix(lap.z, rest.z, reach), amount: toLap };
    });

    character.setPose({
      x, z, heading, hips, feet, hands,
      walked: travelled * pathLength,
      stride: 1 - ease(1.75, 2.1, time),
      planted: ease(1.85, 2.15, time),
      lean: .06 + Math.sin(sit * Math.PI) * .42 + ease(3.2, 3.6, time) * .16 - ease(4.3, 4.8, time) * .1,
      look: .05 + ease(2.9, 3.5, time) * .3 - ease(4.2, 4.8, time) * .12,
    });

    // Lights and wall
    const presence = ease(0, .9, time);
    const glow = ease(4.15, 4.8, time);
    ambient.intensity = .62 * mix(.35, 1, presence);
    key.intensity = 54 * mix(.12, 1, presence);
    rim.intensity = 1.7 * mix(.5, 1, presence);
    lampGlow.material.opacity = ease(.3, 1.1, time) * .52;
    lampLight.intensity = 1.5 * ease(.3, .9, time);
    lamp.bulb.color.set('#7A5A34').lerp(LAMP_ON, ease(.3, .9, time));
    screenLight.intensity = .45 * glow;
    wall.update(presence, time - 4.3);
  }

  /* Camera */

  let width = 1;
  let height = 1;
  let layout = 'desk';
  let shiftY = 0; // as a share of the height
  const pointer = { x: 0, y: 0, shownX: 0, shownY: 0 };
  const focus = { name: null, amount: 0, target: new Vector3(), side: 0, up: 0 };

  const mixViews = (a, b, t) => ({
    target: a.target.map((value, i) => mix(value, b.target[i], t)),
    turn: mix(a.turn, b.turn, t),
    tilt: mix(a.tilt, b.tilt, t),
    wide: mix(a.wide, b.wide, t),
    tall: mix(a.tall, b.tall, t),
  });

  function setCamera(time) {
    const aspect = width / height;
    let view = mixViews(VIEWS.start, VIEWS.screen, ease(.2, 4.25, time) * .82);
    view = mixViews(view, VIEWS[layout], ease(4.5, ENTRANCE, time));

    const zoom = focus.amount;
    const isBoard = focus.name === 'board';
    if (isBoard) view = mixViews(view, { ...BOARD_VIEW, target: focus.target.toArray() }, zoom);
    const target = new Vector3(...view.target).lerp(focus.target, isBoard ? 0 : zoom * .62);
    const scale = isBoard ? 1 : 1 - zoom * .3;
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max((view.wide * scale) / (slope * aspect), (view.tall * scale) / slope);
    const calm = 1 - zoom * .6;
    const turn = view.turn + pointer.shownX * .07 * calm;
    const tilt = view.tilt - pointer.shownY * .035 * calm;
    camera.position.set(
      target.x + Math.sin(turn) * Math.cos(tilt) * distance,
      target.y + Math.sin(tilt) * distance,
      target.z + Math.cos(turn) * Math.cos(tilt) * distance,
    );
    camera.lookAt(target);
    camera.aspect = aspect;
    // Moves the picture aside, so the open panel does not cover the object.
    const shift = shiftY * ease(4.5, ENTRANCE, time) * (1 - zoom);
    camera.setViewOffset(width, height, focus.side * zoom * width, (focus.up * zoom + shift) * height, width, height);
    camera.updateMatrixWorld();
  }

  /* Finding the object under the pointer */

  const raycaster = new Raycaster();
  const boxes = names.map((name) => {
    const box = new Mesh(new BoxGeometry(...objects[name].size.box), new MeshBasicMaterial());
    box.name = name;
    return box;
  });

  /* Drawing: only while something moves */

  const state = Object.fromEntries(names.map((name) => [name, { hover: 0, open: 0 }]));
  let hovered = null;
  let opened = null;
  let time = 0;
  let speed = 0;
  let isPrepared = false;
  let isReady = false;
  let isVisible = true;
  let frame = 0;
  let lastTime = 0;
  let ratio = 1;
  let fullRatio = 1;
  let movingRatio = 2;
  let sharpenTimer = 0;
  let slowFrames = 0;
  let shadowsMoved = true;

  const approach = (value, goal, elapsed, pace) => {
    if (reducedMotion.matches) return goal;
    const next = value + (goal - value) * (1 - Math.exp(-elapsed * pace));
    return Math.abs(goal - next) < .0015 ? goal : next;
  };

  function draw(now) {
    frame = 0;
    const elapsed = clamp((now - lastTime) / 1000, 0, .1);
    watchSpeed(now - lastTime);
    lastTime = now;
    let isMoving = false;

    if (time < ENTRANCE && speed) {
      time = reducedMotion.matches ? ENTRANCE : Math.min(ENTRANCE, time + elapsed * speed);
      setEntrance(time);
      shadowsMoved = true;
      isMoving = time < ENTRANCE;
    }
    if (time >= READY && !isReady) {
      isReady = true;
      onReady();
    }

    for (const name of names) {
      const item = state[name];
      const goalHover = hovered === name && opened !== name ? 1 : 0;
      const goalOpen = opened === name ? 1 : 0;
      if (item.hover === goalHover && item.open === goalOpen) continue;
      item.hover = approach(item.hover, goalHover, elapsed, 11);
      item.open = approach(item.open, goalOpen, elapsed, 6);
      objects[name].update(item.hover, item.open);
      shadowsMoved = true;
      if (item.hover !== goalHover || item.open !== goalOpen) isMoving = true;
    }

    const marked = names.reduce((best, name) => (state[name].hover > state[best].hover ? name : best));
    marker.material.opacity = marked === 'board' ? 0 : state[marked].hover * .75;
    marker.position.x = objects[marked].object.position.x;
    marker.position.z = objects[marked].object.position.z;
    marker.scale.setScalar(objects[marked].size.box[0] * 2.1);

    const goalFocus = opened ? 1 : 0;
    if (focus.amount !== goalFocus) {
      focus.amount = approach(focus.amount, goalFocus, elapsed, 5);
      if (focus.amount !== goalFocus) isMoving = true;
    }
    for (const [shown, goal] of [['shownX', 'x'], ['shownY', 'y']]) {
      if (pointer[shown] === pointer[goal]) continue;
      pointer[shown] = approach(pointer[shown], pointer[goal], elapsed, 4);
      if (pointer[shown] !== pointer[goal]) isMoving = true;
    }

    setCamera(time);
    renderer.shadowMap.needsUpdate = shadowsMoved;
    shadowsMoved = false;
    if (isMoving) setRatio(movingRatio);
    renderer.render(scene, camera);
    onFrame();
    clearTimeout(sharpenTimer);
    if (isMoving && isVisible) requestDraw();
    else if (ratio < fullRatio) sharpenTimer = setTimeout(sharpen, 160);
  }

  // A slower device moves at a lower resolution, then gets one sharp picture at rest.
  function setRatio(value) {
    if (value === ratio) return;
    ratio = value;
    renderer.setPixelRatio(ratio);
  }

  function sharpen() {
    setRatio(fullRatio);
    renderer.render(scene, camera);
  }

  function requestDraw() {
    if (frame || !isPrepared) return;
    if (performance.now() - lastTime > 200) lastTime = performance.now() - 16;
    frame = requestAnimationFrame(draw);
  }

  // Lowers the resolution after a short run of slow frames.
  function watchSpeed(milliseconds) {
    if (milliseconds > 24 && milliseconds < 200) slowFrames += 1;
    else slowFrames = Math.max(0, slowFrames - .5);
    if (slowFrames < 14 || movingRatio <= .8) return;
    slowFrames = 0;
    movingRatio = Math.max(.8, movingRatio * .75);
  }

  function setLayout(name) {
    layout = name;
    desks.desk.visible = name !== 'compact';
    desks.compact.visible = name === 'compact';
    mug.visible = name !== 'compact';
    const { portrait: [photoX, photoY, photoSize], ...places } = LAYOUTS[name];
    portrait?.position.set(photoX, photoY, -1.2);
    portrait?.scale.setScalar(photoSize);
    for (const [object, [x, z, y = objects[object].object.position.y, size = 1]] of Object.entries(places)) {
      objects[object].object.position.set(x, y, z);
      objects[object].object.scale.setScalar(size);
    }
    for (const box of boxes) {
      box.position.copy(objects[box.name].object.position).add(objects[box.name].size.centre);
      box.scale.copy(objects[box.name].object.scale);
      box.updateMatrixWorld();
    }
    shadowsMoved = true;
  }

  const screenPoint = new Vector3();

  // Where the label's line starts: the top of the object, or its front edge on the desk.
  function getAnchor(name, isBelow) {
    const { object, anchor, size } = objects[name];
    screenPoint.copy(anchor).multiplyScalar(object.scale.x).add(object.position);
    if (isBelow) screenPoint.y = DESK_HEIGHT;
    if (isBelow) screenPoint.z = Math.max(screenPoint.z, object.position.z + size.box[2] / 2);
    screenPoint.project(camera);
    return { x: ((screenPoint.x + 1) / 2) * width, y: ((1 - screenPoint.y) / 2) * height };
  }

  // Upright screens: moves the picture up or down, so the board hangs just below the heading.
  function fitBelowHeading() {
    shiftY = 0;
    if (layout !== 'compact') return;
    const { x, y, focusAmount } = { x: pointer.shownX, y: pointer.shownY, focusAmount: focus.amount };
    pointer.shownX = 0;
    pointer.shownY = 0;
    focus.amount = 0;
    setCamera(ENTRANCE);
    shiftY = (getAnchor('board').y - getHeadingBottom() - 26) / height;
    pointer.shownX = x;
    pointer.shownY = y;
    focus.amount = focusAmount;
  }

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    fullRatio = Math.min(devicePixelRatio || 1, 2);
    movingRatio = Math.min(movingRatio, fullRatio);
    ratio = movingRatio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    if (width / height < COMPACT_ASPECT) setLayout('compact');
    else setLayout(height < SHORT_HEIGHT ? 'short' : 'desk');
    fitBelowHeading();
    requestDraw();
  }

  renderer.shadowMap.autoUpdate = false;
  names.forEach((name) => objects[name].update(0, 0));
  setEntrance(0);
  resize();

  return {
    resize,
    // Sets up the graphics before they are needed, so the entrance starts smoothly.
    async prepare() {
      setCamera(0);
      await renderer.compileAsync(scene, camera);
      isPrepared = true;
      requestDraw();
    },
    // Plays the entrance from the beginning. `pace` of 1 is normal speed.
    play() {
      time = 0;
      isReady = false;
      speed = 1;
      setEntrance(0);
      requestDraw();
    },
    skip() {
      if (time < ENTRANCE) speed = 5;
      requestDraw();
    },
    // Shows the finished desk at once.
    finish() {
      time = ENTRANCE;
      setEntrance(time);
      shadowsMoved = true;
      requestDraw();
    },
    isPlaying: () => time < READY,
    setVisible(value) {
      isVisible = value;
      if (value) requestDraw();
    },
    setHovered(name) {
      if (name === hovered) return;
      hovered = name;
      requestDraw();
    },
    setPointer(x, y) {
      if (reducedMotion.matches) return;
      pointer.x = x;
      pointer.y = y;
      requestDraw();
    },
    // `side` and `up` move the picture by a share of its size.
    setOpened(name, side = 0, up = 0) {
      opened = name;
      if (name) {
        focus.name = name;
        focus.target.copy(objects[name].object.position).add(objects[name].size.centre);
        focus.side = side;
        focus.up = up;
      }
      requestDraw();
    },
    // Puts the camera and every object back at once.
    reset() {
      hovered = null;
      opened = null;
      focus.amount = 0;
      for (const name of names) {
        Object.assign(state[name], { hover: 0, open: 0 });
        objects[name].update(0, 0);
      }
      shadowsMoved = true;
      requestDraw();
    },
    // The object under a point given in pixels from the top left of the canvas.
    find(x, y) {
      raycaster.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      return raycaster.intersectObjects(boxes, false)[0]?.object.name ?? null;
    },
    getLayout: () => layout,
    getAnchor,
    // Fonts can arrive after the pictures were drawn.
    redrawText() {
      names.forEach((name) => objects[name].redraw());
      requestDraw();
    },
    getInfo: () => ({ ...renderer.info.render, ratio, time }),
  };
}
