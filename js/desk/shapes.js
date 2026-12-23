// Small helpers shared by the desk scene: colours, materials, textures, rounded boxes and easing.

import {
  CanvasTexture, Color, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, RepeatWrapping, Shape, SRGBColorSpace,
} from '../vendor/three.min.js';

export const COLOURS = {
  navy: '#0B1B3A',
  accent: '#2C66F5', // mainly for what can be clicked
  pale: '#D8E5FD',
  white: '#F6F8FC',

  walnut: '#7A4E31',
  cream: '#EADFCB',
  paper: '#F5EBD9',
  teal: '#5E8F8A',
  amber: '#D99A4E',
  ochre: '#C58A45',
  brass: '#C7A062',
};

// The same numbers every time, so the room never changes between visits.
export const createRandom = (state) => () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
};

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, t) => from + (to - from) * t;

// 0 before `from`, 1 after `to`, and smooth in between.
export const ease = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export function createMaterial(colour, { roughness = .55, metalness = 0, glow = 0, ...rest } = {}) {
  return new MeshStandardMaterial({
    color: new Color(colour), roughness, metalness, emissive: new Color(colour), emissiveIntensity: glow, ...rest,
  });
}

// A box with rounded corners, lying flat: width (x), height (y) and depth (z).
// `radius` rounds the outline seen from above and `bevel` softens the edges.
export function createSlab(width, height, depth, radius, material, bevel = Math.min(height * .3, .008)) {
  const x = width / 2 - bevel;
  const y = depth / 2 - bevel;
  const r = Math.min(radius, x, y);
  const outline = new Shape();
  outline.moveTo(-x + r, -y);
  outline.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  outline.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
  outline.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  outline.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const geometry = new ExtrudeGeometry(outline, {
    depth: Math.max(.0001, height - bevel * 2), bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8,
  });
  geometry.translate(0, 0, -(height - bevel * 2) / 2);
  geometry.rotateX(-Math.PI / 2);
  return createMesh(geometry, material);
}

export function createMesh(geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createGroup(x = 0, y = 0, z = 0, ...children) {
  const group = new Group();
  group.position.set(x, y, z);
  if (children.length) group.add(...children);
  return group;
}

export function place(object, x, y, z) {
  object.position.set(x, y, z);
  return object;
}

/* ---------- Textures ---------- */

export function createTexture(width, height, paint, { isColour = true, repeat } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  if (isColour) texture.colorSpace = SRGBColorSpace;
  if (repeat) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

// Walnut: broad bands of tone, then fine lines and short pores along the grain.
export function createWood(repeat) {
  return createTexture(2048, 1024, (context, width, height) => {
    const random = createRandom(3);
    const DARK = '#4A2B19';
    const LIGHT = '#A9764D';
    const drawLine = (colour, opacity, thickness) => {
      const y = random() * height;
      const phase = random() * 6;
      context.strokeStyle = colour;
      context.globalAlpha = opacity;
      context.lineWidth = thickness;
      context.beginPath();
      for (let x = 0; x <= width; x += 32) {
        const turn = (x / width) * Math.PI * 2;
        context.lineTo(x, y + Math.sin(turn + phase) * 14 + Math.sin(turn * 2 + phase * 2.3) * 6);
      }
      context.stroke();
    };
    context.fillStyle = COLOURS.walnut;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 46; i++) drawLine(random() < .5 ? DARK : LIGHT, .05 + .09 * random(), 8 + random() * 46);
    for (let i = 0; i < 400; i++) drawLine(random() < .66 ? DARK : LIGHT, .08 + .2 * random(), .8 + random() * 2.2);
    context.fillStyle = DARK;
    for (let i = 0; i < 2400; i++) {
      context.globalAlpha = .12 + .2 * random();
      context.fillRect(random() * width, random() * height, 14 + random() * 40, 1.3);
    }
  }, { repeat });
}

// A woven surface, used as a height map for cloth.
export function createWeave(repeat, thread = 4) {
  return createTexture(256, 256, (context, width, height) => {
    const random = createRandom(9);
    for (let y = 0; y < height; y += thread) {
      for (let x = 0; x < width; x += thread) {
        const tone = 110 + (((x + y) / thread) % 2 ? 70 : 0) + random() * 60;
        context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
        context.fillRect(x, y, thread, thread);
      }
    }
  }, { isColour: false, repeat });
}
