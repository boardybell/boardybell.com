const TILE_START = 3.75;
const TILE_DEPTH = 0.92;
const REFLECTION = 6;
const GLASS = 7;
const LACQUER = 8;
const MARQUEE = 9;
const SHADOW = 10;

const BACKDROP_VERTEX = `
attribute vec2 aPosition;
varying mediump vec2 vRoom;
void main() {
  vRoom = aPosition * vec2(0.5, -0.5) + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const BACKDROP_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uArt;
uniform vec2 uCamera;
uniform float uDrift;
uniform float uVip;
uniform float uAspect;
varying mediump vec2 vRoom;
float square(float n) { return n * n; }
void main() {
  vec2 p = vRoom;
  float wall = pow(abs(p.x - 0.5) * 2.0, 1.3);
  float floorDepth = smoothstep(0.48, 1.0, p.y);
  float depth = 0.18 + max(wall, floorDepth) * 0.82;
  float squeeze = mix(0.62, 1.0, smoothstep(0.46, 1.55, uAspect));
  vec2 uv = (p - vec2(0.5, 0.48)) * vec2(squeeze, 1.0);
  uv *= 0.965 - uDrift * (0.017 + depth * 0.016);
  uv += vec2(0.5, 0.48) + uCamera * depth * vec2(0.020, 0.012);

  vec3 photo = texture2D(uArt, uv).rgb;
  float gate = smoothstep(0.458, 0.486, uv.y) * (1.0 - smoothstep(0.514, 0.545, uv.y))
    * (1.0 - smoothstep(0.09, 0.115, abs(uv.x - 0.5)));
  photo *= 1.0 - gate * 0.86 * smoothstep(0.08, 0.26, photo.r - photo.g * 1.8);
  float sideRows = smoothstep(0.075, 0.265, abs(uv.x - 0.5)) *
    smoothstep(0.07, 0.39, uv.y) * (1.0 - smoothstep(0.91, 1.0, uv.y));
  float floorMask = smoothstep(0.51, 0.71, uv.y);
  vec2 recess = (uv - vec2(0.5, 0.42)) / vec2(0.122, 0.22);
  float lounge = exp(-dot(recess, recess) * 1.6);
  float exposure = 0.56 - sideRows * 0.40 - floorMask * 0.14;
  exposure *= 1.0 - lounge * (0.74 - uVip * 0.64);

  vec3 ink = vec3(0.008, 0.005, 0.016);
  float magenta = exp(-square((p.x - 0.17) * 4.1) - square((p.y - 0.34) * 3.0));
  float cyan = exp(-square((p.x - 0.83) * 4.1) - square((p.y - 0.34) * 3.0));
  vec3 haze = vec3(0.081, 0.009, 0.038) * magenta
    + vec3(0.006, 0.049, 0.072) * cyan;
  haze += vec3(0.23, 0.073, 0.008) * lounge * (0.10 + uVip * 0.74);
  float shade = 1.0 - 0.54 * pow(length((p - vec2(0.5, 0.47)) * vec2(1.35, 1.1)), 1.7);
  gl_FragColor = vec4((photo * exposure + haze + ink) * shade, 1.0);
}`;

const ROOM_VERTEX = `
attribute vec2 aPosition;
attribute vec4 aColor;
attribute vec2 aSurface;
attribute float aMaterial;
uniform vec2 uSize;
varying mediump vec4 vColor;
varying mediump vec2 vSurface;
varying mediump float vMaterial;
void main() {
  gl_Position = vec4(aPosition / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  vColor = aColor;
  vSurface = aSurface;
  vMaterial = aMaterial;
}`;

const ROOM_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uTime;
uniform vec4 uFloor;
varying mediump vec4 vColor;
varying mediump vec2 vSurface;
varying mediump float vMaterial;

float line(float n, float width) {
  return 1.0 - smoothstep(width, width * 2.2, abs(n));
}
float noise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
void main() {
  vec2 p = vSurface;
  vec3 rgb = vColor.rgb;
  float alpha = vColor.a;

  if ((vMaterial > 0.5 && vMaterial < 1.5) || vMaterial > 9.5) {
    float radius = dot(p, p);
    float bloom = max(0.0, (exp(-radius * 4.1) - 0.0165) * (1.0 - smoothstep(0.65, 1.0, radius)));
    gl_FragColor = vec4(rgb * bloom * alpha, bloom * alpha * (vMaterial > 9.5 ? 1.0 : 0.12));
    return;
  }

  if (vMaterial > 1.5 && vMaterial < 5.5) {
    float phase = uTime * (0.83 + rgb.r * 0.33) + rgb.b * 1.96;
    vec2 q = p * 2.0 - 1.0;
    q *= 1.0 + dot(q, q) * 0.061;
    float edge = 1.0 - smoothstep(0.91, 1.03, max(abs(q.x), abs(q.y)));
    float scan = 0.76 + 0.24 * sin(p.y * 174.0);
    float rollDistance = (p.y - fract(phase * 0.12)) * 10.0;
    float roll = exp(-rollDistance * rollDistance) * 0.13;
    float picture = 0.0;

    if (vMaterial < 2.5) {
      float horizon = 0.32;
      vec2 sun = vec2(q.x * 0.79, q.y + 0.25);
      float disc = 1.0 - smoothstep(0.355, 0.367, length(sun));
      disc *= 0.35 + 0.65 * smoothstep(0.1, 0.27, fract(p.y * 14.0));
      float land = horizon + 0.065 * abs(sin(q.x * 12.0 + rgb.g * 5.0)) + 0.12 * abs(sin(q.x * 5.0 - 1.8));
      float mountain = line(p.y - land, 0.010);
      float d = max(0.05, p.y - horizon);
      float road = line(fract(0.47 * q.x / d + 0.5) - 0.5, 0.050);
      road += line(fract(0.43 / d + phase * 0.46) - 0.5, 0.055);
      picture = disc * 0.9 + mountain * 0.75 + step(horizon + 0.103, p.y) * min(1.2, road) * 0.64;
    } else if (vMaterial < 3.5) {
      vec2 cell = fract(p * vec2(9.0, 6.0) + vec2(0.0, 0.5));
      vec2 tile = floor(p * vec2(9.0, 6.0) + vec2(0.0, 0.5));
      float wires = line(cell.x - 0.5, 0.076) * step(0.39, noise(tile));
      wires += line(cell.y - 0.5, 0.084) * step(0.41, noise(tile + 17.0));
      float node = 1.0 - smoothstep(0.10, 0.16, length(cell - 0.5));
      float chaser = 1.0 - smoothstep(0.05, 0.09, length(q - vec2(sin(phase) * 0.71, cos(phase * 0.71) * 0.62)));
      picture = min(wires, 1.0) * 0.47 + node * 0.38 + chaser;
    } else if (vMaterial < 4.5) {
      vec2 target = vec2(q.x + sin(phase) * 0.36, q.y + cos(phase * 0.81) * 0.28);
      float rings = line(length(target) - 0.31, 0.014) + line(length(target) - 0.49, 0.010);
      float crosshair = (line(target.x, 0.021) + line(target.y, 0.021)) * (1.0 - smoothstep(0.12, 0.24, length(target)));
      vec2 stars = fract(p * vec2(13.0, 9.0) + vec2(phase * 0.135, 0.0));
      picture = rings * 0.76 + crosshair * 0.86 + (1.0 - smoothstep(0.08, 0.12, length(stars - 0.5))) * 0.57;
    } else {
      float graph = sin(q.x * 6.8 + phase) * 0.13 + cos(q.x * 14.4 - phase) * 0.19 - q.x * 0.41;
      float bars = step(graph, q.y) * step(0.34, fract(p.x * 14.0)) * (1.0 - p.y);
      float ticks = line(fract(p.y * 6.0) - 0.5, 0.038);
      picture = line(q.y - graph, 0.035) + bars * 0.30 + ticks * 0.22;
    }
    vec3 phosphor = rgb * (0.12 + picture * 1.15) + picture * vec3(0.07, 0.09, 0.11);
    rgb = phosphor * (scan + roll) * edge;
  }

  if (vMaterial > 5.5 && vMaterial < 6.5) {
    float x = p.x * (1.22 - p.y * 0.36);
    float spread = 0.72 * exp(-x * x * 8.2) + 0.28 * exp(-x * x * 2.9);
    spread *= 1.0 - smoothstep(0.67, 1.0, abs(p.x));
    float fade = smoothstep(0.0, 0.14, p.y) * (1.0 - smoothstep(0.10, 1.0, p.y));
    float depth = uFloor.z + uFloor.y / max(0.012, 1.0 - gl_FragCoord.y * uFloor.w - uFloor.x);
    float tile = (depth - ${TILE_START}) / ${TILE_DEPTH};
    float joint = abs(fract(tile + 0.5) - 0.5);
    float tiles = mix(0.73, 1.0, smoothstep(0.018, 0.13, joint));
    tiles *= 0.90 + noise(vec2(floor(tile), 2.0)) * 0.10;
    alpha *= spread * fade * tiles;
    gl_FragColor = vec4(rgb * alpha, alpha * 0.19);
    return;
  }

  if (vMaterial > 6.5 && vMaterial < 7.5) {
    vec2 q = p * 2.0 - 1.0;
    vec3 normal = normalize(vec3(q * vec2(0.48, 0.62), 1.0));
    vec3 reflected = reflect(vec3(0.0, 0.0, -1.0), normal);
    float fromCeiling = reflected.y + 0.22 - 0.25 * reflected.x - 0.18 * reflected.x * reflected.x;
    float sweep = exp(-fromCeiling * fromCeiling * 35.0);
    float grazing = smoothstep(0.14, 0.47, 1.0 - normal.z + abs(q.x) * 0.28);
    vec2 q2 = q * q;
    float corners = 1.0 - smoothstep(0.84, 1.15, dot(q2, q2));
    alpha *= (0.48 * sweep + 0.16 * grazing) * corners;
    gl_FragColor = vec4(rgb * alpha, alpha * 0.40);
    return;
  }

  if (vMaterial > 7.5 && vMaterial < 8.5) {
    rgb *= 0.89 + noise(floor(gl_FragCoord.xy * 0.72)) * 0.22;
  }

  if (vMaterial > 8.5 && vMaterial < 9.5) {
    vec2 q = p * 2.0 - 1.0;
    float y = q.y + 0.15 - q.x * q.x * 0.11;
    float lens = (1.0 - smoothstep(0.72, 1.0, abs(q.x))) * (1.0 - smoothstep(0.79, 1.0, abs(q.y)));
    float spill = exp(-y * y * 1.7);
    float core = exp(-y * y * 12.0);
    vec3 hot = mix(rgb, vec3(1.0, 0.98, 0.92), 0.48 + alpha * 0.34);
    gl_FragColor = vec4((rgb * spill * 0.68 + hot * core * (0.47 + 0.56 * alpha)) * lens * alpha,
      lens * alpha * 0.35);
    return;
  }
  gl_FragColor = vec4(rgb * alpha, alpha);
}`;

const PINK = [1, 0.17, 0.55];
const CYAN = [0.17, 0.82, 1];
const GOLD = [1, 0.64, 0.20];
const AMBER = [1, 0.54, 0.12];
const WHITE = [1, 0.96, 0.87];
const BLACK = [0.018, 0.019, 0.034];
const CEILING = 3.40;
const PROFILE = [
  [0.12, 0], [0.12, 0.65], [-0.08, 0.83], [-0.08, 0.98],
  [0.08, 1.10], [0.19, 1.76], [0.10, 1.92], [0.10, 2.19],
  [0.22, 2.28], [0.82, 2.28], [0.93, 2.15], [0.93, 0],
];
const SIDE_FACES = [[0, 1, 11], [1, 2, 11], [2, 3, 11], [3, 4, 11], [4, 5, 11],
  [5, 10, 11], [5, 6, 10], [6, 7, 10], [7, 8, 10], [8, 9, 10]];
const BEVEL_LIGHT = [0.31, 0.69, 0.96, 0.85, 0.78, 0.62, 0.89, 0.72];
const FRONT_PROFILE = PROFILE.slice(0, BEVEL_LIGHT.length + 1);
const PALETTE = [
  PINK, CYAN, [0.93, 0.31, 1], [1, 0.48, 0.25], [0.25, 0.80, 1], [1, 0.24, 0.32],
  [0.40, 1, 0.75], [0.72, 0.36, 1], [1, 0.31, 0.64], [0.31, 0.61, 1],
  [1, 0.44, 0.69], [0.60, 0.87, 1], [1, 0.38, 0.17], [0.47, 0.63, 1],
  [0.46, 0.94, 0.68], [1, 0.17, 0.80], [0.71, 0.86, 1], [0.98, 0.56, 0.39],
  [0.79, 0.43, 1], [0.23, 0.97, 0.92], GOLD, [1, 0.81, 0.38], [0.94, 0.63, 0.36],
  [1, 0.86, 0.65], [1, 0.70, 0.23], [1, 0.55, 0.20], [0.93, 0.84, 0.34],
  [1, 0.66, 0.48], [0.97, 0.89, 0.51], [1, 0.83, 0.28],
];

const GLYPHS = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7],
  3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7],
  6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7],
  9: [7, 5, 7, 1, 7], I: [7, 2, 2, 2, 7], n: [0, 0, 6, 5, 5],
  s: [0, 3, 6, 1, 6], e: [0, 2, 7, 4, 3], r: [0, 0, 3, 4, 4],
  t: [2, 7, 2, 2, 1], c: [0, 0, 3, 4, 3], o: [0, 0, 2, 5, 2],
  i: [2, 0, 2, 2, 2], '.': [0, 0, 0, 0, 2],
};

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const tint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const dim = (color, scale) => [color[0] * scale, color[1] * scale, color[2] * scale];
const random = (i) => {
  const n = Math.sin(i * 126.712 + 36.862) * 43758.5453;
  return n - Math.floor(n);
};

function compileProgram(gl, sourceA, sourceB) {
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(part);
      gl.deleteShader(part);
      throw new Error(error);
    }
    return part;
  }
  const program = gl.createProgram();
  const vertex = shader(gl.VERTEX_SHADER, sourceA);
  const fragment = shader(gl.FRAGMENT_SHADER, sourceB);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  return program;
}

function gpuScene(canvas, art) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  const sky = compileProgram(gl, BACKDROP_VERTEX, BACKDROP_FRAGMENT);
  const skyPosition = gl.getAttribLocation(sky, 'aPosition');
  const skyUniform = Object.fromEntries(['Art', 'Camera', 'Drift', 'Vip', 'Aspect'].map(
    (name) => [name, gl.getUniformLocation(sky, 'u' + name)]
  ));
  const room = compileProgram(gl, ROOM_VERTEX, ROOM_FRAGMENT);
  const roomUniform = Object.fromEntries(['Size', 'Time', 'Floor'].map(
    (name) => [name, gl.getUniformLocation(room, 'u' + name)]
  ));
  const attributes = [
    ['aPosition', 2, 0], ['aColor', 4, 8], ['aSurface', 2, 24], ['aMaterial', 1, 32],
  ].map(([name, size, offset]) => [gl.getAttribLocation(room, name), size, offset]);

  const backdrop = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, backdrop);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vertexBuffer = gl.createBuffer();
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let artUploaded = false;
  let data = new Float32Array(9 * 32768);
  let dataUsed = 0;
  let layouts;
  let cx;
  let horizon;
  let focalX;
  let focalY;
  let cameraX;
  let cameraY;
  let cameraZ;

  function project(x, y, z) {
    const d = 1 / Math.max(0.4, z - cameraZ);
    return [cx + (x - cameraX) * focalX * d, horizon + (cameraY - y) * focalY * d];
  }

  function vertex(point, rgb, opacity, u = 0, v = 0, material = 0) {
    if (dataUsed + 9 > data.length) {
      const larger = new Float32Array(data.length * 2);
      larger.set(data);
      data = larger;
    }
    data[dataUsed++] = point[0];
    data[dataUsed++] = point[1];
    data[dataUsed++] = rgb[0];
    data[dataUsed++] = rgb[1];
    data[dataUsed++] = rgb[2];
    data[dataUsed++] = clamp(opacity);
    data[dataUsed++] = u;
    data[dataUsed++] = v;
    data[dataUsed++] = material;
  }

  function triangle(a, b, c, rgb, material) {
    vertex(a, rgb, 1, 0, 0, material);
    vertex(b, rgb, 1, 0, 0, material);
    vertex(c, rgb, 1, 0, 0, material);
  }

  function face(a, b, c, d, rgb, opacity = 1, material = 0) {
    const lo = material === REFLECTION ? -1 : 0;
    vertex(a, rgb, opacity, lo, 0, material);
    vertex(b, rgb, opacity, 1, 0, material);
    vertex(c, rgb, opacity, 1, 1, material);
    vertex(a, rgb, opacity, lo, 0, material);
    vertex(c, rgb, opacity, 1, 1, material);
    vertex(d, rgb, opacity, lo, 1, material);
  }

  function foil(a, b, c, d, upper, lower, opacity = 1, material = 0) {
    vertex(a, upper, opacity, 0, 0, material);
    vertex(b, upper, opacity, 0, 0, material);
    vertex(c, lower, opacity, 0, 0, material);
    vertex(a, upper, opacity, 0, 0, material);
    vertex(c, lower, opacity, 0, 0, material);
    vertex(d, lower, opacity, 0, 0, material);
  }

  function line(a, b, thickness, rgb, opacity = 1) {
    if (thickness < 0.15 || opacity < 0.004) return;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dx, dy);
    if (length < 0.0001) return;
    const scale = thickness * 0.5 / length;
    const nx = -dy * scale;
    const ny = dx * scale;
    face([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], rgb, opacity);
  }

  function bloom([x, y], rx, ry, rgb, opacity, material = 1) {
    if (opacity < 0.003 || rx <= 0 || ry <= 0) return;
    const a = [x - rx, y - ry], b = [x + rx, y - ry], c = [x + rx, y + ry], d = [x - rx, y + ry];
    vertex(a, rgb, opacity, -1, -1, material);
    vertex(b, rgb, opacity, 1, -1, material);
    vertex(c, rgb, opacity, 1, 1, material);
    vertex(a, rgb, opacity, -1, -1, material);
    vertex(c, rgb, opacity, 1, 1, material);
    vertex(d, rgb, opacity, -1, 1, material);
  }

  function floor(time, vip) {
    const bottom = 3.66;
    const far = 39;
    const farLeft = project(-12, 0, far);
    const farRight = project(12, 0, far);
    const threshold = project(0, 0, bottom)[1];
    foil(farLeft, farRight, [cx * 3, threshold * 1.6], [-cx, threshold * 1.6],
      [0.02, 0.008, 0.034], [0.008, 0.004, 0.023], 0.57);
    for (let x = -8; x <= 8; x += 1) {
      const a = project(x * 0.56, 0, bottom);
      const b = project(x * 0.56, 0, far);
      const color = x < 0 ? PINK : CYAN;
      line(a, b, 1.15, color, x === 0 ? 0.14 : 0.10 + Math.abs(x) * 0.008);
      line(a, b, 4.2, color, 0.034);
    }
    for (let z = TILE_START; z < far; z += TILE_DEPTH) {
      const a = project(-8, 0, z), b = project(8, 0, z);
      const sheen = 0.12 + 0.07 * Math.cos(z * 1.62 - time * 0.27);
      line(a, b, Math.max(0.55, 5 / z), tint(PINK, CYAN, 0.39), sheen * Math.min(1, 7 / z));
    }
    const shine = project(0, 0, 18);
    bloom([shine[0], shine[1] + focalY * 0.14], focalX * 0.23, focalY * 0.36, GOLD, 0.047 + vip * 0.24);
    for (let i = 0; i < 22; i++) {
      const x = (random(i + 71) - 0.5) * 3.6;
      const z = 5.2 + random(i + 39) * 13;
      const p = project(x, 0, z);
      const shimmer = 0.65 + 0.25 * Math.sin(i * 5.79 + time * 1.5);
      line(p, project(x * 1.06, 0, z + 1 + random(i + 13) * 2.6), 1,
        GOLD, shimmer * (0.023 + vip * 0.25));
    }
  }

  function ceiling(eggs, time) {
    for (let i = 0; i < eggs.length; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const near = 4.85 * Math.pow(1.20, row);
      const far = near * 1.15;
      const x = side * (0.77 + row * 0.047);
      const p = project(x, CEILING, near);
      const q = project(x, CEILING, far);
      const mid = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
      const size = Math.max(1.2, 0.044 * focalX / near);
      const color = side < 0 ? PINK : CYAN;
      const lit = eggs[i];
      const charge = lit * (0.93 + 0.07 * Math.sin(i * 1.9 + time * 1.36));

      line(p, q, size * 0.86, [0.010, 0.008, 0.016], 0.48 * (1 - lit));
      const glint = size * 0.24;
      line([p[0] + glint, p[1]], [q[0] + glint, q[1]], Math.max(0.25, glint),
        tint([0.13, 0.11, 0.18], color, 0.13), 0.17 * (1 - lit));
      line(project(x, CEILING + 0.15, near), p, 1, [0.34, 0.31, 0.44], 0.64 * lit);
      line(project(x, CEILING + 0.15, far), q, 1, [0.34, 0.31, 0.44], 0.64 * lit);
      line(p, q, size * 2.1, [0.10, 0.075, 0.13], lit);
      line(p, q, size * 0.7, [0.30, 0.24, 0.34], 0.72 * lit);
      if (charge > 0.004) {
        bloom(mid, size * 13, Math.abs(q[1] - p[1]) * 0.83 + size * 8, color, charge * 0.68);
        bloom(mid, size * 27, size * 34, color, charge * 0.18);
        line(p, q, size * 3.9, color, 0.16 * charge);
        line(p, q, size * 1.24, color, 0.87 * charge);
        line(p, q, Math.max(0.7, size * 0.51), WHITE, charge);
      }
    }
  }

  function portal(vip) {
    const depth = 18.8;
    const center = project(0, 1.76, depth);
    const gold = tint([0.58, 0.28, 0.10], GOLD, vip);
    const points = [[-2.43, 0], [-2.43, 1.82], [-2.28, 2.32], [-1.88, 2.67], [-1.30, 2.84], [0, 2.91],
      [1.30, 2.84], [1.88, 2.67], [2.28, 2.32], [2.43, 1.82], [2.43, 0]];
    bloom(center, focalX * 0.25, focalY * 0.31, GOLD, 0.086 + vip * 0.38);
    bloom(project(0, 2.64, depth), focalX * 0.15, focalY * 0.14, WHITE, 0.12 * vip);
    for (let i = 0; i < points.length - 1; i++) {
      const a = project(...points[i], depth);
      const b = project(...points[i + 1], depth);
      line(a, b, 7.3, gold, 0.11 + vip * 0.19);
      line(a, b, 2.65, gold, 0.51 + vip * 0.45);
      line(a, b, 0.75, WHITE, 0.13 + vip * 0.58);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = side * (1.7 + i * 0.105);
        const a = project(x, 0.07, depth + 1);
        const b = project(x * 0.93, 2.39 - i * 0.035, depth + 1);
        line(a, b, 0.85, [0.80, 0.47, 0.17], 0.16 + vip * 0.34);
      }
    }
    const sill = [project(-2.43, 0.017, depth), project(2.43, 0.017, depth)];
    line(...sill, 3.4, GOLD, 0.11 + vip * 0.56);
    line(...sill, 1, WHITE, vip * 0.70);
  }

  function rope(vip) {
    const opacity = 1 - vip;
    if (opacity < 0.004) return;
    const posts = [-2.39, -0.82, 0.82, 2.39];
    const depth = 17.77;
    for (let i = 0; i < posts.length; i++) {
      const x = posts[i];
      const foot = project(x, 0, depth);
      const tip = project(x, 0.71, depth);
      const size = Math.max(1, focalX * 0.062 / depth);
      line(foot, tip, size * 1.5, [0.23, 0.11, 0.05], opacity);
      line(foot, tip, size * 0.57, GOLD, opacity * 0.85);
      bloom(tip, size * 2.2, size * 2.2, GOLD, opacity * 0.87);
      line([foot[0] - size * 1.45, foot[1]], [foot[0] + size * 1.45, foot[1]], size * 0.60, GOLD, opacity * 0.75);
      if (i === 0) continue;
      let last = project(posts[i - 1], 0.65, depth);
      for (let j = 1; j <= 9; j++) {
        const t = j / 9;
        const next = project(mix(posts[i - 1], x, t), 0.65 - 0.32 * Math.sin(Math.PI * t), depth - 0.19 * Math.sin(Math.PI * t));
        line(last, next, size * 1.55, [0.43, 0.016, 0.061], opacity);
        line(last, next, size * 0.66, [0.98, 0.12, 0.24], opacity * 0.80);
        last = next;
      }
    }
  }

  function places(cabinets) {
    let floorCount = 0, vipCount = 0;
    const rows = [[], [], [], []];
    const slots = cabinets.map((cab, index) => {
      const n = cab.vip ? vipCount++ : floorCount++;
      const side = n % 2 === 0 ? -1 : 1;
      const row = Math.floor(n / 2);
      const slotsOnSide = rows[(cab.vip ? 2 : 0) + n % 2];
      const slot = {
        index, side, closer: slotsOnSide.at(-1), color: PALETTE[index % PALETTE.length],
        x: side * (cab.vip ? 1.48 - row * 0.13 : 2.91 - row * 0.070),
        z: cab.vip ? 20.0 * Math.pow(1.145, row) : 4.70 * Math.pow(1.145, row),
        size: cab.vip ? 0.83 : 1,
        yaw: cab.vip ? 0.42 : 0.54,
      };
      if (slot.closer) slot.closer.farther = slot;
      slotsOnSide.push(slot);
      return slot;
    });
    return slots.sort((a, b) => b.z - a.z);
  }

  function fixture(slot, lift = 0) {
    const { x, z, side, size, yaw } = slot;
    const cosine = Math.sqrt(1 - yaw * yaw);
    const sine = side * yaw;
    return (u, y, d) => project(
      x + (u * cosine + d * sine) * size, lift + y * size, z + (d * cosine - u * sine) * size
    );
  }

  function recordFlare(record, reduced) {
    if (reduced || record < 0 || record > 2.4) return 0;
    const decay = (1 - Math.exp(-record * 27)) * Math.exp(-record * 1.58) * clamp((2.4 - record) * 3);
    return decay * (0.22 + 0.78 * Math.pow(0.5 + Math.sin(record * Math.PI * 4.6) * 0.5, 2));
  }

  function lightState(data, slot, time, vip, reduced) {
    const phase = slot.index * 2.399;
    const ambient = data.vip ? 0.27 + vip * 0.73 : 1;
    const idle = (1 - data.played) * (0.24 + 0.76 * (0.5 + Math.sin(time * 1.55 + phase) * 0.5)) * ambient;
    const flicker = 0.92 + Math.sin(time * 6.4 + phase) * 0.053 + Math.sin(time * 11.1 + phase * 0.35) * 0.027;
    const light = data.played * (0.28 + data.power * 0.72) * ambient * flicker;
    const flash = recordFlare(data.record, reduced) * ambient;
    const marquee = clamp(light * 0.93 + flash * 0.89);
    return { ambient, light, idle, flash, marquee };
  }

  function reflection(slot, light, god) {
    const proj = fixture(slot);
    const spread = slot.size / (slot.z - cameraZ);
    const rx = focalX * spread;
    const ry = focalY * spread;
    const distance = Math.min(1, 7 / (slot.z - cameraZ));
    const color = tint(slot.color, WHITE, light.flash * 0.53);
    const ground = proj(0, 0, 0.25);
    bloom([ground[0], ground[1] + ry * 0.06], rx * 0.84, ry * 0.20, BLACK, 0.61, SHADOW);

    const streak = (offset, width, start, length, hue, intensity) => {
      const opacity = intensity * distance;
      if (opacity < 0.003) return;
      const x = ground[0] + rx * offset;
      const y = ground[1] + ry * start;
      const halfWidth = rx * width;
      const end = y + ry * length;
      face([x - halfWidth, y], [x + halfWidth, y], [x + halfWidth, end], [x - halfWidth, end],
        hue, opacity, REFLECTION);
    };
    streak(-slot.side * 0.15, 0.43, -0.01, 1.13, color, light.light * 0.39);
    streak(-slot.side * 0.31, 0.23, 0.09, 1.63, tint(color, WHITE, 0.18), light.marquee * 0.49);
    streak(slot.side * 0.04, 0.21, 0.00, 0.64, AMBER, light.idle * 0.096);
    bloom([ground[0], ground[1] + ry * 0.26], rx * 0.69, ry * 1.05, GOLD, god * light.ambient * 0.11);
  }

  function lettering(proj, message, centerY, cell, color, opacity) {
    const start = -(message.length * 4 - 1) * cell * 0.5;
    for (let i = 0; i < message.length; i++) {
      const glyph = GLYPHS[message[i]];
      if (!glyph) continue;
      for (let row = 0; row < 5; row++) {
        for (let column = 0; column < 3; column++) {
          if (!(glyph[row] & (4 >> column))) continue;
          const x = start + (i * 4 + column) * cell;
          const y = centerY + (2.45 - row) * cell;
          const d = 0.186 - (1.76 - y) / 0.66 * 0.11;
          const r = x + cell * 0.88, b = y - cell * 0.85;
          face(proj(x, y, d), proj(r, y, d), proj(r, b, d), proj(x, b, d), color, opacity);
        }
      }
    }
  }

  function sparks(slot, proj, record, reduced) {
    if (reduced || record < 0 || record > 2.5) return;
    const count = slot.z > 16 ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const seed = i * 13 + slot.index * 79;
      const age = record - random(seed + 1) * 0.29;
      if (age <= 0) continue;
      const heat = (1 - Math.exp(-age * 23)) * Math.exp(-age * (1.45 + random(seed + 10))) * clamp((2.5 - record) * 3);
      const x = (random(seed + 2) - 0.5) * (0.66 + age * 1.63);
      const y = 2.12 + age * (0.72 + random(seed + 4) * 1.83) - age * age * 0.40;
      const z = 0.13 + (random(seed + 5) - 0.5) * age;
      const p = proj(x, y, z);
      const tail = proj(x * 0.82, y - 0.083 - age * 0.035, z);
      const size = Math.max(0.55, focalX / slot.z * (0.007 + random(seed + 6) * 0.008));
      const color = tint(slot.color, GOLD, random(seed + 8));
      bloom(p, size * 7.2, size * 6.7, color, heat * 0.82);
      line(tail, p, size, tint(color, WHITE, 0.54), heat);
    }
  }

  function halo(projectCabinet, resolution, intensity) {
    if (intensity < 0.005) return;
    const p = projectCabinet(0, 2.47, 0.17);
    const radius = resolution * 0.52;
    let last = [p[0] + radius, p[1]];
    for (let i = 1; i <= 24; i++) {
      const angle = i * Math.PI / 12;
      const next = [p[0] + Math.cos(angle) * radius, p[1] + Math.sin(angle) * radius * 0.23];
      line(last, next, Math.max(1.1, resolution * 0.035), GOLD, 0.16 * intensity);
      line(last, next, Math.max(0.65, resolution * 0.008), WHITE, 0.64 * intensity);
      last = next;
    }
    bloom(p, radius * 2.6, radius * 0.98, GOLD, 0.28 * intensity);
  }

  function cabinet(slot, data, lighting, god, reduced) {
    const { color, side, z, size } = slot;
    const lights = lighting[slot.index];
    const proj = fixture(slot, reduced ? 0 : data.lift * size * 0.18);
    const resolution = focalX * size / (z - cameraZ);
    const ambient = lights.ambient;
    const flash = lights.flash;
    const lift = data.lift;
    const entranceLight = data.vip ? GOLD : side < 0 ? PINK : CYAN;
    let reflectedLight = dim(entranceLight, 0.24 + 0.12 * ambient);
    for (const neighbor of [slot.closer, slot.farther]) {
      if (!neighbor) continue;
      const source = lighting[neighbor.index];
      reflectedLight = tint(reflectedLight, neighbor.color, (source.light + source.flash * 0.38) * 0.36);
    }
    const lacquer = tint([0.025, 0.028, 0.042], entranceLight, 0.031 * ambient + lights.light * 0.032);
    const sideShade = dim(lacquer, 0.45);
    const edge = tint(reflectedLight, color, lights.light * 0.33);
    const glow = tint(color, WHITE, flash * 0.85);
    const peak = proj(0, 2.075, 0.091);
    const front = proj(0, 1.37, 0.10);

    const verticalScale = focalY * size / (z - cameraZ);
    bloom(peak, resolution * 1.33, verticalScale * 0.69, glow, lights.marquee * 0.32 + flash * 0.58 + lift * 0.27);
    bloom([front[0], front[1] - resolution * 0.08], resolution * 1.03, resolution * 1.62,
      GOLD, (god * 0.29 + (data.vip ? ambient * 0.067 : 0)) * ambient);
    halo(proj, resolution, god * (0.32 + ambient * 0.68));
    const half = 0.52;
    const inner = -side * half;
    const wall = PROFILE.map(([d, y]) => proj(inner, y, d));
    const farWall = PROFILE.map(([d, y]) => proj(-inner, y, d));
    for (const [a, b, c] of SIDE_FACES) {
      triangle(wall[a], wall[b], wall[c], dim(sideShade, a > 4 ? 1 : 0.74), LACQUER);
    }
    for (let i = 0; i < PROFILE.length - 3; i++) {
      const shaded = i === 4 ? 0.65 : i === 7 ? 1.13 : 1;
      foil(farWall[i + 1], wall[i + 1], wall[i], farWall[i],
        dim(lacquer, shaded * 1.18), dim(BLACK, shaded * (0.49 + ambient * 0.31)), 1, LACQUER);
    }

    const metal = (x, top, bottom, topD, bottomD, light, dark) => {
      foil(proj(-x, top, topD), proj(x, top, topD), proj(x, bottom, bottomD), proj(-x, bottom, bottomD), light, dark, 1, LACQUER);
    };
    const trim = Math.max(0.65, resolution * 0.012);
    const rail = tint(edge, WHITE, 0.09 + lift * 0.36 + flash * 0.31);
    const frontBevel = FRONT_PROFILE.map(([d, y]) => proj(inner * 0.91, y, d));
    const sideBevel = FRONT_PROFILE.map(([d, y]) => proj(inner, y, d + 0.042));
    for (let i = 0; i < BEVEL_LIGHT.length; i++) {
      const a = wall[i], b = wall[i + 1];
      const shine = BEVEL_LIGHT[i];
      foil(a, b, sideBevel[i + 1], sideBevel[i], dim(rail, shine * 0.66), sideShade, 1, LACQUER);
      foil(a, b, frontBevel[i + 1], frontBevel[i], dim(rail, shine * 0.91), lacquer, 1, LACQUER);
      line(a, b, trim * 0.67, rail, shine * (0.38 + lift * 0.33 + flash * 0.18));
      line(farWall[i], farWall[i + 1], trim * 0.6, edge, shine * 0.30);
    }
    line(wall[8], wall[9], trim * 0.9, edge, 0.45);
    line(wall[9], wall[10], trim * 0.65, edge, 0.25);
    line(wall[10], wall[11], trim * 0.44, edge, 0.16);

    const sidePanel = PROFILE.map(([d, y]) => proj(inner + side * 0.006, y * 0.88 + 0.12, d * 0.75 + 0.12));
    foil(sidePanel[6], sidePanel[10], sidePanel[11], sidePanel[1],
      tint(sideShade, reflectedLight, 0.09), dim(sideShade, 0.61), 0.88, LACQUER);
    line(sidePanel[6], sidePanel[10], trim * 0.63, edge, 0.31 + lights.light * 0.21);
    line(sidePanel[10], sidePanel[11], trim * 0.53, edge, 0.23);
    for (let i = 0; i < 3; i++) {
      const y = 0.67 + i * 0.043;
      line(proj(inner, y, 0.37), proj(inner, y, 0.77), trim * 0.69, entranceLight, 0.08 + lights.light * 0.15);
    }

    metal(0.474, 2.173, 1.952, 0.097, 0.097, tint(lacquer, edge, 0.22), dim(BLACK, 0.60));
    const lens = [proj(-0.443, 2.148, 0.091), proj(0.443, 2.148, 0.091),
      proj(0.443, 1.977, 0.091), proj(-0.443, 1.977, 0.091)];
    foil(...lens, tint(lacquer, edge, 0.13), dim(lacquer, 0.54), 1, LACQUER);
    if (lights.marquee > 0.004) {
      face(...lens, glow, lights.marquee, MARQUEE);
      bloom(peak, resolution * 0.85, verticalScale * 0.35, glow, lights.marquee * 0.33 + flash * 0.16);
    }
    line(lens[0], lens[1], trim * 0.64, rail, 0.27 + lights.marquee * 0.42);
    line(lens[3], lens[2], trim * 0.83, glow, lights.marquee * 0.47);

    metal(0.453, 1.751, 1.111, 0.187, 0.080, dim(BLACK, 0.53), tint(lacquer, edge, 0.12));
    const screen = [
      proj(-0.393, 1.697, 0.174), proj(0.393, 1.697, 0.174),
      proj(0.393, 1.164, 0.087), proj(-0.393, 1.164, 0.087),
    ];
    foil(...screen, [0.026, 0.028, 0.049], [0.008, 0.012, 0.020]);
    if (lights.light > 0.004) {
      const beam = clamp(lights.light + flash * 0.5);
      face(...screen, dim(color, 0.38 + 0.62 * beam), clamp(data.played * ambient * 1.28), 2 + slot.index % 4);
      line(screen[3], screen[2], trim * 0.85, color, beam * 0.87);
      bloom(front, resolution * 0.55, resolution * 0.42, color, beam * 0.22);
    }
    line(screen[0], screen[1], trim * 0.82, tint(lacquer, WHITE, 0.31), 0.43);
    const glassLight = tint([0.20, 0.23, 0.29], reflectedLight, 0.42);
    line(screen[0], screen[3], trim * 0.64, edge, 0.25 + lights.light * 0.29);

    if (resolution > 49 && data.played < 0.95) {
      lettering(proj, 'Insert coin', 1.40, 0.0155, [1, 0.67, 0.28], 0.27 * (1 - data.played) + lights.idle * 0.72);
    }
    if (resolution > 42 && (data.played > 0.025 || flash > 0.013)) {
      const score = Math.round(Math.max(0, data.score));
      const display = score >= 1e12 ? score.toExponential(2).replace('e+', 'e') : String(score);
      line(proj(-0.343, 1.247, 0.096), proj(0.343, 1.247, 0.096),
        resolution * 0.131, [0.016, 0.012, 0.028], 0.83 * data.played + flash);
      lettering(proj, display, 1.247, Math.min(0.0185, 0.161 / display.length),
        tint(GOLD, WHITE, flash * 0.5), Math.min(1, data.played * 1.36 + flash) * ambient);
    }
    face(...screen, glassLight, ambient * (0.46 + lift * 0.20), GLASS);

    metal(0.48, 1.095, 0.973, 0.065, -0.081, tint(lacquer, glow, lights.light * 0.33 + flash * 0.22), lacquer);
    line(proj(-0.485, 0.968, -0.084), proj(0.485, 0.968, -0.084), trim * 1.04, rail, 0.82);
    metal(0.363, 0.632, 0.121, 0.114, 0.114, dim(BLACK, 0.73), dim(lacquer, 0.78));
    line(proj(-0.36, 0.632, 0.112), proj(0.36, 0.632, 0.112), trim * 0.57, edge, 0.40);
    const coin = proj(0.11, 0.495, 0.108);
    bloom(coin, resolution * 0.19, resolution * 0.14, AMBER, lights.idle * 0.71);
    line(coin, proj(0.11, 0.437, 0.108), trim * 1.42, AMBER, 0.19 + lights.idle * 0.76);

    if (resolution > 15) {
      const joystick = proj(-0.224, 1.171, -0.010);
      const stem = proj(-0.219, 1.036, -0.008);
      line(stem, joystick, trim * 1.45, [0.30, 0.30, 0.39], 0.94);
      bloom(joystick, trim * 2.6, trim * 2.4, glow, 0.64 + lights.light * 0.34);
      line(joystick, [joystick[0] + trim * 0.4, joystick[1]], trim * 1.23, tint(edge, WHITE, 0.37), 0.83);
      for (let j = 0; j < 3; j++) {
        const x = 0.04 + j * 0.118;
        const d = -0.03 + (j % 2) * 0.07;
        const a = proj(x, 1.025 + (j % 2) * 0.061, d);
        const b = proj(x + 0.043, 1.025 + (j % 2) * 0.061, d);
        line(a, b, trim * 2.28, [0.12, 0.079, 0.135], 1);
        line(a, b, trim * 1.23, j === 0 ? GOLD : rail, 0.55 + lights.light * 0.35);
      }
    }
    if (lift > 0.01) {
      const y = 0.026;
      line(proj(-0.46, y, 0.113), proj(0.46, y, 0.113), trim * 0.76, WHITE, lift * 0.73);
    }
    sparks(slot, proj, data.record, reduced);
  }

  function stableHit(slot, width, height) {
    const front = fixture(slot);
    const inside = -slot.side * 0.52;
    const top = front(0, 2.26, 0.19);
    const lower = front(0, 0.08, 0.12);
    const nearEdge = slot.closer ? fixture(slot.closer)(inside, 1.25, -0.08)[0] : front(-inside, 1.25, -0.08)[0];
    const farEdge = front(inside, 1.25, -0.08)[0];
    const left = Math.min(nearEdge, farEdge);
    const right = Math.max(nearEdge, farEdge);
    const y = clamp(top[1], 0, height);
    return { x: clamp(left, 0, width), y, width: Math.max(1, clamp(right, 0, width) - clamp(left, 0, width)),
      height: Math.max(1, clamp(lower[1], 0, height) - y) };
  }

  function dust(time, vip) {
    for (let i = 0; i < 82; i++) {
      const seed = i * 11;
      const baseX = (random(seed + 4) - 0.5) * 8.3;
      const x = baseX + Math.sin(time * (0.086 + random(seed + 2) * 0.14) + i) * 0.34;
      const y = 0.27 + random(seed + 7) * 3.12 + Math.cos(time * 0.23 + i * 3.0) * 0.16;
      const z = 4.05 + random(seed + 5) * 26 + Math.sin(time * 0.15 + i) * 0.41;
      const p = project(x, y, z);
      const twinkle = 0.19 + Math.pow(0.5 + Math.sin(i * 7.1 + time * 1.23) * 0.5, 4) * 0.62;
      const size = clamp(focalX * (0.012 + random(seed + 3) * 0.025) / z, 0.8, 8);
      const color = Math.abs(x) < 0.9 ? GOLD : x < 0 ? PINK : CYAN;
      const opacity = twinkle * (Math.abs(x) < 0.9 ? 0.31 + 0.55 * vip : 0.49);
      bloom(p, size * 2.9, size * 2.9, color, opacity * 0.47);
      bloom(p, size, size, tint(color, WHITE, 0.55), opacity);
    }
  }

  return {
    draw({ width, height, dpr, time, pointerX, pointerY, vip, god, eggs, cabinets, reduced }) {
      if (gl.isContextLost() || width < 1 || height < 1) return [];
      const ratio = clamp(dpr, 1, 2);
      const bufferWidth = Math.max(1, Math.round(width * ratio));
      const bufferHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
        canvas.width = bufferWidth;
        canvas.height = bufferHeight;
      }
      if (!artUploaded && art.complete && art.naturalWidth) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
        artUploaded = true;
      }
      time = reduced ? 8 : time;
      const drift = 0.5 + Math.sin(time * 0.19) * 0.5;
      cx = width * 0.5;
      horizon = height * 0.481 + pointerY * 5.6;
      focalX = width * 0.615;
      focalY = Math.min(height * 0.91, width * 1.09 + 122);
      cameraX = pointerX * 0.145 + Math.sin(time * 0.15) * 0.028;
      cameraY = 1.48 + pointerY * 0.073;
      cameraZ = (drift - 0.5) * 0.43;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(sky);
      for (const [location] of attributes) gl.disableVertexAttribArray(location);
      gl.bindBuffer(gl.ARRAY_BUFFER, backdrop);
      gl.enableVertexAttribArray(skyPosition);
      gl.vertexAttribPointer(skyPosition, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1i(skyUniform.Art, 0);
      gl.uniform2f(skyUniform.Camera, pointerX, pointerY);
      gl.uniform1f(skyUniform.Drift, drift);
      gl.uniform1f(skyUniform.Vip, vip);
      gl.uniform1f(skyUniform.Aspect, width / height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      layouts ??= places(cabinets);
      const lighting = [];
      for (const slot of layouts) lighting[slot.index] = lightState(cabinets[slot.index], slot, time, vip, reduced);
      const hits = new Array(cabinets.length);
      dataUsed = 0;
      floor(time, vip);
      for (const slot of layouts) reflection(slot, lighting[slot.index], god);
      ceiling(eggs, time);
      portal(vip);
      let drewRope = false;
      for (const slot of layouts) {
        const data = cabinets[slot.index];
        if (!data.vip && !drewRope) {
          rope(vip);
          drewRope = true;
        }
        cabinet(slot, data, lighting, god, reduced);
        hits[slot.index] = stableHit(slot, width, height);
      }
      dust(time, vip);

      gl.useProgram(room);
      gl.enable(gl.BLEND);
      gl.disableVertexAttribArray(skyPosition);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, dataUsed), gl.STREAM_DRAW);
      for (const [location, size, offset] of attributes) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 36, offset);
      }
      gl.uniform2f(roomUniform.Size, width, height);
      gl.uniform1f(roomUniform.Time, time);
      gl.uniform4f(roomUniform.Floor, horizon / height, cameraY * focalY / height, cameraZ, 1 / bufferHeight);
      gl.drawArrays(gl.TRIANGLES, 0, dataUsed / 9);
      return hits;
    },
  };
}

export function createScene(canvas, art) {
  try {
    return gpuScene(canvas, art);
  } catch {
    return null;
  }
}
