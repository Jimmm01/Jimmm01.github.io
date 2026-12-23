// The liquid selection of the menu. At rest it is a solid blue box on the selected item. When the
// selection changes, the blue swells into a clear drop of glass that bends the menu under it,
// flows to the new item, then frosts over and closes into a solid box around the new label.
//
// The glass is drawn by the graphics chip. Without one, the selection changes at once.

const MARGIN = 72; // room around the menu for the swollen glass and its shadow
const GROWTH = .63; // the glass becomes this much larger
const GROW_TIME = .033; // seconds, how quickly it swells
const HOLD_TIME = .19; // how long it stays large
const CLOSE_TIME = .27; // how long it takes to close
const TRAVEL_TIME = .078; // how quickly it reaches the new item
const START_TIME = .018; // how gently it sets off
const MAX_TINTS = 4;

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/* ---------- The glass, one pixel at a time ---------- */

const VERTEX_SHADER = `#version 300 es
in vec2 place;
void main() { gl_Position = vec4(place, 0., 1.); }`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D menu; // the menu without a selection
uniform sampler2D labels; // the labels as they look on blue
uniform vec2 size;
uniform vec4 lens; // middle and half of the size, in pixels
uniform float corner;
uniform float swell; // 0 is closed, 1 is fully swollen
uniform float solid; // 0 is clear, 1 is solid blue
uniform float soft; // how far the frost blurs, in pixels
uniform float unit; // pixels in one CSS pixel
uniform vec4 boxes[${MAX_TINTS}];
uniform float tints[${MAX_TINTS}];
uniform float boxCorner;
out vec4 result;

const vec3 NAVY = vec3(.043, .106, .227);
const vec3 BLUE = vec3(.173, .4, .961);
const vec3 TINT = vec3(.698, .796, .996);

float getDistance(vec2 point, vec2 halfSize, float radius) {
  vec2 q = abs(point) - halfSize + radius;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
}

vec4 cover(vec4 below, vec3 colour, float amount) {
  return below * (1. - amount) + vec4(colour * amount, amount);
}

// The menu at one point, with the pale blue the glass leaves on the boxes it touches.
vec4 getMenu(vec2 at, float level) {
  vec4 colour = textureLod(menu, at / size, level);
  for (int i = 0; i < ${MAX_TINTS}; i++) {
    if (tints[i] <= 0.) continue;
    float amount = tints[i] * clamp(.5 - getDistance(at - boxes[i].xy, boxes[i].zw, boxCorner), 0., 1.);
    colour.rgb = colour.rgb * mix(vec3(1.), TINT, amount) + (1. - colour.a) * TINT * amount;
    colour.a += (1. - colour.a) * amount;
  }
  return colour;
}

vec4 getFrosted(vec2 at) {
  if (soft < .5) return getMenu(at, 0.);
  vec4 sum = vec4(0.);
  float level = max(0., log2(soft * .35));
  for (int i = 0; i < 20; i++) {
    float angle = float(i) * 2.39996;
    sum += getMenu(at + vec2(cos(angle), sin(angle)) * sqrt((float(i) + .5) / 20.) * soft, level);
  }
  return sum / 20.;
}

void main() {
  vec2 point = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 q = point - lens.xy;
  float distance = getDistance(q, lens.zw, corner);

  // A soft shadow and a thin dark line around the glass.
  float drop = max(0., getDistance(q - vec2(0., 7. * unit), lens.zw, corner));
  float shade = swell * (.2 * exp(-drop / (8. * unit)) + .36 * clamp(1.4 - abs(distance / unit - .5), 0., 1.));
  vec4 outside = vec4(NAVY * shade, shade);
  if (distance > .5) { result = outside; return; }

  // The direction towards the nearest edge.
  vec2 inner = abs(q) - lens.zw + corner;
  vec2 normal = inner.x > 0. && inner.y > 0. ? normalize(inner) : inner.x > inner.y ? vec2(1., 0.) : vec2(0., 1.);
  normal *= vec2(q.x < 0. ? -1. : 1., q.y < 0. ? -1. : 1.);

  // The middle makes things a little smaller, the thick edge squeezes in what lies outside, and
  // the outermost rim mirrors the inside.
  float depth = max(0., -distance);
  float edge = 1. - clamp(depth / (lens.w * .62), 0., 1.);
  float shift = lens.w * .62 * pow(edge, 1.7);
  float mirror = 1. - smoothstep(0., lens.w * .13, depth);
  shift = mix(shift, -lens.w * .75, mirror) * swell;
  vec4 colour = getFrosted(lens.xy + q * (1. + .1 * swell) + normal * shift);

  // The glass has a breath of blue, and is darker towards the top.
  colour = cover(colour, BLUE, .07 * swell);
  colour = cover(colour, NAVY, swell * (.15 * edge * clamp(.2 - normal.y * .8, 0., 1.) + .05 * smoothstep(.2, -1., q.y / lens.w)));

  // The solid blue, which returns from the edges inwards.
  float height = clamp(q.y / lens.w * .5 + .5, 0., 1.);
  vec3 liquid = height < .4 ? mix(vec3(.192, .412, .965), BLUE, height / .4) : mix(BLUE, vec3(.133, .349, .894), (height - .4) / .6);
  colour = cover(colour, liquid, clamp(solid * (1. + .4 * edge * (1. - solid)), 0., 1.));
  vec4 label = texture(labels, point / size) * smoothstep(.5, .95, solid);
  colour = colour * (1. - label.a) + label;

  // Light along the rim, brightest at the top left and the bottom right.
  float light = swell * (1. - smoothstep(.6, 2.2, depth / unit)) * (.4 + .6 * abs(dot(normal, vec2(-.45, -.89))));
  colour = cover(colour, vec3(1.), .85 * light);

  result = mix(outside, colour, clamp(.5 - distance, 0., 1.));
}`;

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // covers everything
  const place = gl.getAttribLocation(program, 'place');
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.SCISSOR_TEST);

  const uniforms = {};
  const getUniform = (name) => (uniforms[name] ??= gl.getUniformLocation(program, name));
  const textures = ['menu', 'labels'].map((name, unit) => {
    gl.uniform1i(getUniform(name), unit);
    return gl.createTexture();
  });

  return {
    setPictures(pictures) {
      const { width, height } = pictures[0];
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(getUniform('size'), width, height);
      pictures.forEach((picture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
    },
    draw({ lens, tinted, ...values }) {
      const room = 34 * values.unit;
      const [x, y, halfWidth, halfHeight] = lens;
      gl.scissor(Math.floor(x - halfWidth - room), Math.floor(canvas.height - y - halfHeight - room), Math.ceil((halfWidth + room) * 2), Math.ceil((halfHeight + room) * 2));
      gl.uniform4fv(getUniform('lens'), lens);
      for (const [name, value] of Object.entries(values)) gl.uniform1f(getUniform(name), value);
      gl.uniform4fv(getUniform('boxes'), Array.from({ length: MAX_TINTS }, (_, i) => tinted[i]?.box ?? [0, 0, 0, 0]).flat());
      gl.uniform1fv(getUniform('tints'), Array.from({ length: MAX_TINTS }, (_, i) => tinted[i]?.tint ?? 0));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/* ---------- Movement ---------- */

// `onDone` runs with the number of the item each time the selection has landed.
export function createLiquid(area, list, boxes, reducedMotion, onDone) {
  const labels = boxes.map((box) => box.textContent);
  const tints = boxes.map(() => 0); // how blue the glass has left each box
  let selected = boxes.findIndex((box) => box.classList.contains('is-selected'));
  let canvas = null;
  let renderer = null;
  let lens = null; // the moving glass, or null while it rests
  let scene = null; // where everything was when the glass set off
  let frame = 0;
  let lastTime = 0;

  function prepare() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'menu-lens';
    canvas.setAttribute('aria-hidden', 'true');
    area.append(canvas);
    renderer = createRenderer(canvas);
    canvas.addEventListener('webglcontextlost', () => { // a new canvas is made next time
      renderer = null;
      settle();
      canvas.remove();
      canvas = null;
    });
  }

  // Draws the menu twice: as it is without a selection, and its labels as they look on blue.
  function takePictures() {
    const unit = Math.min(3, devicePixelRatio || 1);
    const home = area.getBoundingClientRect();
    const isBoxed = !area.closest('.is-floating');
    const [menu, white] = [0, 1].map(() => {
      const picture = document.createElement('canvas');
      picture.width = Math.ceil((home.width + MARGIN * 2) * unit);
      picture.height = Math.ceil((home.height + MARGIN * 2) * unit);
      const context = picture.getContext('2d');
      context.scale(unit, unit);
      return context;
    });

    let corner = 0;
    const places = boxes.map((box, i) => {
      const own = box.getBoundingClientRect();
      const style = getComputedStyle(box);
      const scale = parseFloat(style.scale) || 1; // a pressed box is a little smaller for a moment
      const width = own.width / scale;
      const height = own.height / scale;
      const x = own.left + own.width / 2 - home.left - width / 2 + MARGIN;
      const y = own.top + own.height / 2 - home.top - height / 2 + MARGIN;
      corner = parseFloat(style.borderTopLeftRadius);

      if (isBoxed) {
        menu.beginPath();
        menu.roundRect(x, y, width, height, corner);
        menu.fillStyle = '#FFFFFF';
        menu.fill();
        const squares = box.querySelector('.menu-squares');
        if (squares?.width && !box.classList.contains('is-selected')) menu.drawImage(squares, x + 1, y + 1, width - 2, height - 2);
        menu.beginPath();
        menu.roundRect(x + .5, y + .5, width - 1, height - 1, corner - .5);
        menu.strokeStyle = i === selected ? '#2C66F5' : '#D3DDEF';
        menu.stroke();
      }
      const slot = box.querySelector('.menu-slot');
      const hasSlot = slot && slot.getClientRects().length && getComputedStyle(slot).visibility === 'visible' && getComputedStyle(slot).opacity !== '0';
      const isFilled = slot?.classList.contains('is-filled');
      for (const [context, colour, slotColour] of [[menu, '#0B1B3A', isFilled ? '#2C66F5' : '#D8E5FD'], [white, '#F6F8FC', isFilled ? '#B2CBFE' : '#5486FA']]) {
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        context.textBaseline = 'alphabetic';
        context.fillStyle = colour;
        const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText(labels[i]);
        context.fillText(labels[i], x + 1 + parseFloat(style.paddingLeft), Math.round((y + (height + ascent - descent) / 2) * unit) / unit);
        if (!hasSlot) continue;
        context.fillStyle = slotColour;
        context.fillRect(x + width - 20, y + 12, 8, 8);
      }
      return { x: x + width / 2, y: y + height / 2, width, height };
    });

    const listHome = list.getBoundingClientRect();
    scene = { unit, corner, places, isBoxed, listX: listHome.left - home.left + MARGIN, listY: listHome.top - home.top + MARGIN };
    renderer.setPictures([menu.canvas, white.canvas]);
  }

  // The boxes near the glass turn pale blue, like a track that lights up under it.
  function tintBoxes(elapsed) {
    scene.places.forEach((place, i) => {
      const width = Math.min(lens.x + lens.width / 2, place.x + place.width / 2) - Math.max(lens.x - lens.width / 2, place.x - place.width / 2);
      const height = Math.min(lens.y + lens.height / 2, place.y + place.height / 2) - Math.max(lens.y - lens.height / 2, place.y - place.height / 2);
      const goal = smoothstep(.1, .8, Math.max(0, width) * Math.max(0, height) / (place.width * place.height));
      tints[i] += (goal - tints[i]) * (1 - Math.exp(-elapsed / (goal > tints[i] ? .03 : .1)));
      if (tints[i] < .01) tints[i] = 0;
      boxes[i].style.backgroundImage = tints[i] ? `linear-gradient(rgb(178 203 254 / ${tints[i].toFixed(3)}) 0 0)` : '';
    });
  }

  function draw() {
    const { unit, corner, places, listX, listY } = scene;
    const { swell } = lens;
    // A fast glass is a little longer, and thinner, along its way.
    const stretchX = Math.min(.16, Math.abs(lens.speedX) / 30000) * swell;
    const stretchY = Math.min(.16, Math.abs(lens.speedY) / 30000) * swell;
    const width = (lens.width + Math.min(lens.width * GROWTH, lens.height) * swell) * (1 + stretchX - stretchY * .4);
    const height = lens.height * (1 + GROWTH * swell) * (1 + stretchY - stretchX * .4);
    const radius = corner + (Math.min(width, height) / 2 - corner) * smoothstep(0, .5, swell);
    const solid = clamp(1 - swell / .85) ** 1.25;

    renderer.draw({
      lens: [lens.x, lens.y, width / 2, height / 2].map((value) => value * unit),
      corner: radius * unit,
      swell,
      solid,
      soft: height * .11 * clamp((.88 - swell) / .4) * unit,
      unit,
      boxCorner: corner * unit,
      tinted: tints.map((tint, i) => ({ tint, box: [places[i].x, places[i].y, places[i].width / 2, places[i].height / 2].map((value) => value * unit) }))
        .filter(({ tint }) => tint).sort((a, b) => b.tint - a.tint),
    });

    // The menu itself is cut out where the glass shows it.
    const w = width - 1;
    const h = height - 1;
    const r = Math.max(0, radius - .5);
    const arc = `a${r} ${r} 0 0 1`;
    list.style.clipPath = `path(evenodd, "M-99 -99H${list.clientWidth + 99}V${list.clientHeight + 99}H-99Z`
      + `M${lens.x - listX - w / 2 + r} ${lens.y - listY - h / 2}h${w - 2 * r}${arc} ${r} ${r}v${h - 2 * r}${arc} ${-r} ${r}h${2 * r - w}${arc} ${-r} ${-r}v${2 * r - h}${arc} ${r} ${-r}Z")`;
  }

  // Shows the selection at rest.
  function settle() {
    cancelAnimationFrame(frame);
    const wasMoving = lens !== null;
    lens = null;
    scene = null;
    list.style.clipPath = '';
    canvas?.classList.remove('is-moving');
    boxes.forEach((box, i) => {
      tints[i] = 0;
      box.style.backgroundImage = '';
      box.classList.toggle('is-selected', i === selected);
    });
    if (wasMoving) onDone(selected);
  }

  function step(now) {
    let elapsed = clamp((now - lastTime) / 1000, 0, .1);
    lastTime = now;
    tintBoxes(elapsed);
    const goal = scene.places[selected];

    while (elapsed > 0) {
      const part = Math.min(elapsed, .004);
      elapsed -= part;
      for (const [place, speed] of [['x', 'speedX'], ['y', 'speedY']]) {
        lens[speed] += (goal[place] - lens[place] - lens[speed] * (TRAVEL_TIME + START_TIME)) / (TRAVEL_TIME * START_TIME) * part;
        lens[place] += lens[speed] * part;
      }
      for (const side of ['width', 'height']) lens[side] += (goal[side] - lens[side]) * (1 - Math.exp(-part / TRAVEL_TIME));

      lens.age += part;
      if (lens.age < HOLD_TIME) {
        lens.swell += (1 - lens.swell) * (1 - Math.exp(-part / GROW_TIME));
        lens.fullSwell = lens.swell;
      } else {
        lens.swell = lens.fullSwell * clamp(1 - (lens.age - HOLD_TIME) / CLOSE_TIME) ** 1.4;
      }
    }

    if (!lens.swell && Math.hypot(goal.x - lens.x, goal.y - lens.y) < .5) {
      settle();
      return;
    }
    draw();
    frame = requestAnimationFrame(step);
  }

  function select(index, { animate = true } = {}) {
    if (index === selected) return;
    const previous = selected;
    selected = index;
    boxes.forEach((box, i) => {
      if (i === index) box.setAttribute('aria-current', box.hash ? 'true' : 'page');
      else box.removeAttribute('aria-current');
    });

    const canAnimate = animate && !reducedMotion.matches && previous !== -1;
    if (canAnimate) prepare();
    if (!canAnimate || !renderer) {
      settle();
      onDone(index);
      return;
    }

    if (lens) { // it is still on its way, so it keeps its speed and turns
      lens.age = Math.min(lens.age, .05);
      return;
    }
    takePictures();
    lens = { ...scene.places[previous], speedX: 0, speedY: 0, swell: 0, fullSwell: 0, age: 0 };
    lastTime = performance.now();
    tints[previous] = 1;
    draw();
    canvas.classList.add('is-moving');
    boxes[previous].classList.remove('is-selected');
    frame = requestAnimationFrame(step);
  }

  // The part of the menu under the glass is cut out, so clicks there are passed on.
  area.addEventListener('click', (event) => {
    if (!lens || event.target.closest('.menu-box')) return;
    const { clientX: x, clientY: y } = event;
    boxes.find((box) => {
      const { left, right, top, bottom } = box.getBoundingClientRect();
      return x >= left && x < right && y >= top && y < bottom;
    })?.click();
  });

  (window.requestIdleCallback ?? ((run) => setTimeout(run, 2000)))(() => { if (!reducedMotion.matches) prepare(); });

  return { select, settle, isMoving: () => lens !== null, getSelected: () => selected };
}
