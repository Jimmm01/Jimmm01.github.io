// The person at the desk: a smooth, abstract figure in the colours of the site.
// It has no face, because it is only ever seen from behind.
//
// Each arm and leg is solved from two points, such as hip and foot. The knee or elbow
// follows from the lengths, so feet stay on the floor and hands stay on what they hold.

import {
  CapsuleGeometry, LatheGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from '../vendor/three.min.js';
import {
  COLOURS, clamp, createGroup, createMaterial, createMesh, createSlab, ease, mix,
} from './shapes.js';

const THIGH = .43;
const SHIN = .43;
const UPPER_ARM = .29;
const FOREARM = .27;
const ANKLE = .085; // height of the ankle above the floor
const STANDING = .9; // height of the hips
const STEP = .56;

const UP = new Vector3(0, 1, 0);

// A limb that is thicker at its start than at its end.
function createLimb(length, thick, thin, material) {
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const angle = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    points.push(new Vector2(Math.cos(angle) * thick, Math.sin(angle) * thick));
  }
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * (Math.PI / 2);
    points.push(new Vector2(Math.max(0, Math.cos(angle) * thin), length + Math.sin(angle) * thin));
  }
  return createMesh(new LatheGeometry(points, 20), material);
}

function connect(limb, from, to) {
  limb.position.copy(from);
  limb.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
}

// Finds the knee or elbow between two ends. It bends towards `towards`.
function solveJoint(start, end, first, second, towards) {
  const line = end.clone().sub(start);
  const reach = Math.min(line.length(), (first + second) * .999);
  line.normalize();
  end.copy(start).addScaledVector(line, reach);
  const along = (first * first - second * second + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, first * first - along * along));
  const side = towards.clone().addScaledVector(line, -towards.dot(line)).normalize();
  return start.clone().addScaledVector(line, along).addScaledVector(side, out);
}

// Short hair as one soft shape. It is tucked inside the head at the front and below the ears,
// and faint waves run out from the crown.
function createHair() {
  const geometry = new SphereGeometry(.119, 96, 64);
  const position = geometry.attributes.position;
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).normalize();
    const { x, y, z } = point; // z points to the back of the head
    const hairline = -.5 + ease(-.1, .8, -z) * 1.05 - ease(-.1, .8, z) * .42;
    const covered = ease(-.3, .3, y - hairline);
    // Locks fall from a crown that sits slightly off centre, and the neck is tapered.
    const around = Math.atan2(x - .18, z - .12);
    const lock = Math.abs(Math.sin(around * 7 + y * 2.4 + Math.sin(around * 3) * .8));
    const wave = (lock ** .6 - .5) * .0085 * (1 - y ** 6) - .016 * ease(0, .8, -y);
    const radius = mix(.094, .119 + .007 * Math.max(0, y) + wave, covered);
    position.setXYZ(i, x * radius * .91, y * radius * 1.06, z * radius * 1.01);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createCharacter() {
  const hoodie = createMaterial('#E3D6BF', { roughness: .95 });
  const ribbing = createMaterial('#D3C3A7', { roughness: .95 });
  const trousers = createMaterial('#3A4257', { roughness: .9 });
  const skin = createMaterial('#C4946F', { roughness: .6 });
  const hair = createMaterial('#1C1A22', { roughness: .7 });
  const shoes = createMaterial(COLOURS.white, { roughness: .5 });

  const person = createGroup();

  // Upper body. The origin is at the hips.
  const profile = [
    [0, -.1], [.1, -.095], [.143, -.06], [.155, 0], [.152, .1], [.157, .2], [.166, .3], [.168, .36],
    [.158, .405], [.132, .44], [.098, .465], [.066, .485], [.05, .5], [0, .505],
  ];
  const torso = createMesh(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 32), hoodie);
  torso.scale.set(1.14, 1, .76);
  const hem = createMesh(new TorusGeometry(.146, .018, 12, 40), ribbing, 0, -.055, 0);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(1.14, .78, 1);

  // The hood rests on the back and wraps the neck.
  const hood = createMesh(new SphereGeometry(.128, 28, 20), hoodie, 0, .4, .062);
  hood.scale.set(1.02, .82, .52);
  hood.rotation.x = -.2;
  const collar = createMesh(new TorusGeometry(.076, .036, 16, 36), hoodie, 0, .468, .012);
  collar.rotation.x = Math.PI / 2 + .16;
  collar.scale.set(1.04, 1, 1.15);

  const head = createGroup(0, .5, 0);
  const neck = createMesh(new CapsuleGeometry(.046, .07, 6, 16), skin, 0, .02, 0);
  const skull = createMesh(new SphereGeometry(.108, 28, 22), skin, 0, .142, -.01);
  skull.scale.set(.88, 1.12, .98);
  const hairMesh = createMesh(createHair(), hair, 0, .152, .002);
  const ears = [-1, 1].map((side) => {
    const ear = createMesh(new SphereGeometry(.021, 12, 10), skin, side * .097, .128, -.004);
    ear.scale.set(.5, 1.2, .8);
    return ear;
  });
  head.add(neck, skull, hairMesh, ...ears);
  head.scale.setScalar(1.08);

  const upper = createGroup(0, 0, 0, torso, hem, hood, collar, head);
  person.add(upper);

  const sides = [-1, 1].map((side) => {
    const shoe = createGroup(0, 0, 0, createSlab(.092, .075, .25, .046, shoes, .022));
    shoe.children[0].position.set(0, -.045, -.055);
    const sole = createSlab(.098, .02, .258, .049, createMaterial(COLOURS.ochre, { roughness: .7 }), .005);
    sole.position.set(0, -.077, -.055);
    shoe.add(sole);
    const hand = createMesh(new SphereGeometry(.042, 18, 14), skin);
    hand.scale.set(.92, .6, 1.25);
    const parts = {
      side,
      thigh: createLimb(THIGH, .078, .062, trousers),
      shin: createLimb(SHIN, .062, .045, trousers),
      upperArm: createLimb(UPPER_ARM, .066, .049, hoodie),
      forearm: createLimb(FOREARM, .052, .038, hoodie),
      cuff: createMesh(new TorusGeometry(.036, .012, 8, 20), ribbing),
      shoe,
      hand,
    };
    person.add(parts.thigh, parts.shin, parts.upperArm, parts.forearm, parts.cuff, shoe, hand);
    return parts;
  });

  const turn = new Quaternion();
  const vector = new Vector3();

  // Turns a point given as right, up and forward of the person into a place in the room.
  function getPlace(pose, right, up, forward) {
    const sin = Math.sin(pose.heading);
    const cos = Math.cos(pose.heading);
    return new Vector3(pose.x + right * cos - forward * sin, up, pose.z - right * sin - forward * cos);
  }

  // `pose` holds x, z, heading (0 faces the desk), hips (height), lean, look, and:
  //   walked and stride: distance walked, and how much of the walk to show
  //   feet: optional places for the left and right foot, blended in by `planted`
  //   hands: optional places for the left and right hand, each with an `amount`
  function setPose(pose) {
    turn.setFromAxisAngle(UP, pose.heading);
    const forward = vector.set(0, 0, -1).applyQuaternion(turn).clone();
    const right = new Vector3(1, 0, 0).applyQuaternion(turn);

    const swing = Math.sin((pose.walked / STEP) * Math.PI);
    const bounce = Math.abs(Math.cos((pose.walked / STEP) * Math.PI)) * .022 * pose.stride;
    const hips = getPlace(pose, 0, pose.hips - .022 * pose.stride + bounce, 0);

    upper.position.copy(hips);
    upper.rotation.set(-pose.lean, pose.heading + swing * .07 * pose.stride, 0, 'YXZ');
    head.rotation.set(-pose.look, -swing * .05 * pose.stride, 0);
    upper.updateMatrixWorld(true);

    for (const parts of sides) {
      const { side } = parts;
      const index = side < 0 ? 0 : 1;

      // Walking: the foot stays put for 60% of each cycle, then swings forward.
      const cycle = ((pose.walked / (STEP * 2) + (side < 0 ? 0 : .5)) % 1 + 1) % 1;
      const onFloor = cycle < .6;
      const swingTime = (cycle - .6) / .4;
      const ahead = onFloor ? .6 * STEP - cycle * 2 * STEP : mix(-.6, .6, ease(0, 1, swingTime)) * STEP;
      const lift = onFloor ? 0 : Math.sin(swingTime * Math.PI) * .1;
      const foot = getPlace(pose, side * .085, ANKLE + lift * pose.stride, .02 + ahead * pose.stride);
      let tilt = onFloor ? 0 : Math.sin(swingTime * Math.PI * 2) * -.45 * pose.stride;
      if (pose.feet && pose.planted) {
        const [x, z, raise = 0] = pose.feet[index];
        foot.lerp(vector.set(x, ANKLE + raise, z), pose.planted);
        tilt *= 1 - pose.planted;
      }

      const hip = hips.clone().addScaledVector(right, side * .076).addScaledVector(UP, -.025);
      const kneeSide = forward.clone().addScaledVector(right, side * .12).addScaledVector(UP, .2);
      const knee = solveJoint(hip, foot, THIGH, SHIN, kneeSide);
      connect(parts.thigh, hip, knee);
      connect(parts.shin, knee, foot);
      parts.shoe.position.copy(foot);
      parts.shoe.rotation.set(tilt, pose.heading, 0, 'YXZ');

      const shoulder = upper.localToWorld(new Vector3(side * .162, .372, 0));
      const sway = -side * swing * .24 * pose.stride;
      const hand = shoulder.clone()
        .addScaledVector(UP, -.49)
        .addScaledVector(right, side * .075)
        .addScaledVector(forward, .07 + sway);
      hand.y += Math.abs(sway) * .16;
      const held = pose.hands?.[index];
      if (held) hand.lerp(vector.set(held.x, held.y, held.z), clamp(held.amount));
      const elbowSide = forward.clone().multiplyScalar(-.55).addScaledVector(right, side * .42).addScaledVector(UP, -.8);
      const elbow = solveJoint(shoulder, hand, UPPER_ARM, FOREARM, elbowSide);
      connect(parts.upperArm, shoulder, elbow);
      connect(parts.forearm, elbow, hand);
      parts.cuff.position.copy(elbow).lerp(hand, .93);
      parts.cuff.quaternion.setFromUnitVectors(vector.set(0, 0, 1), hand.clone().sub(elbow).normalize());
      parts.hand.position.copy(hand).addScaledVector(hand.clone().sub(elbow).normalize(), .035);
      parts.hand.quaternion.setFromUnitVectors(vector.set(0, 0, 1), hand.clone().sub(elbow).normalize());
    }
  }

  return { object: person, setPose, STANDING };
}
