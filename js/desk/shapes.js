// Small helpers shared by the desk scene: materials, rounded boxes and easing.

import {
  Color, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape,
} from '../vendor/three.min.js';

export const COLOURS = {
  navy: '#0B1B3A',
  navySoft: '#1A2E57',
  accent: '#2C66F5',
  sky: '#84AAFD',
  pale: '#D8E5FD',
  white: '#F6F8FC',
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
