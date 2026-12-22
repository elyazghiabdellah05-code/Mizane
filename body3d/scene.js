// Scène 3D anatomique (three.js). Compilée en un seul script par scripts/build-body3d.js,
// puis affichée dans une iframe (web) ou une WebView (iOS / Android).
import * as THREE from 'three';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const send = (msg) => {
  const data = JSON.stringify({ source: 'mizane-body', ...msg });
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
  else window.parent.postMessage(data, '*');
};

// ---------- 1. Peau : champ de distance (volumes fusionnés) puis maillage lisse ----------
const PARTS = [];
// Cône arrondi entre a et b ; sz aplatit la section en profondeur.
function limb(a, b, r1, r2, k = 0.025, sz = 1) {
  PARTS.push({ a, b, r1, r2, k, sz });
}
limb([0, 1.68, 0.005], [0, 1.655, 0.012], 0.093, 0.09, 0.02, 1.05); // crâne
limb([0, 1.645, 0.03], [0, 1.585, 0.045], 0.07, 0.034, 0.03);       // face, menton
limb([0, 1.6, -0.005], [0, 1.47, -0.01], 0.047, 0.056, 0.02);       // cou
limb([0, 1.4, 0], [0, 1.27, 0.008], 0.145, 0.138, 0.06, 0.68);      // thorax
limb([0, 1.27, 0.008], [0, 1.09, 0.005], 0.128, 0.11, 0.06, 0.7);   // taille
limb([0, 1.07, 0], [0, 0.95, -0.005], 0.118, 0.14, 0.06, 0.72);     // bassin
for (const s of [-1, 1]) {
  limb([0.02 * s, 1.49, -0.02], [0.175 * s, 1.43, -0.01], 0.05, 0.055, 0.05);      // trapèze
  limb([0.19 * s, 1.425, -0.005], [0.215 * s, 1.36, 0], 0.064, 0.048, 0.035);      // épaule
  limb([0.215 * s, 1.38, 0], [0.27 * s, 1.13, -0.01], 0.047, 0.033, 0.022);        // bras
  limb([0.27 * s, 1.13, -0.01], [0.325 * s, 0.875, 0.015], 0.036, 0.021, 0.018);   // avant-bras
  limb([0.328 * s, 0.86, 0.018], [0.345 * s, 0.79, 0.025], 0.028, 0.026, 0.015, 0.55); // paume
  for (let f = 0; f < 4; f++) {
    const x = (0.325 + f * 0.016) * s;
    limb([x, 0.8, 0.025], [x + 0.008 * s, 0.715 + Math.abs(f - 1.5) * 0.009, 0.038], 0.0085, 0.0065, 0.006);
  }
  limb([0.315 * s, 0.84, 0.03], [0.285 * s, 0.775, 0.058], 0.013, 0.008, 0.008);   // pouce
  limb([0.07 * s, 1.355, 0.05], [0.13 * s, 1.34, 0.035], 0.062, 0.055, 0.035, 0.75); // pectoral
  limb([0.065 * s, 0.96, -0.055], [0.075 * s, 0.9, -0.05], 0.07, 0.062, 0.04);     // fessier
  limb([0.08 * s, 0.93, 0], [0.1 * s, 0.53, 0.005], 0.083, 0.048, 0.025);          // cuisse
  limb([0.1 * s, 0.53, 0.005], [0.105 * s, 0.4, -0.018], 0.047, 0.056, 0.02);      // genou, mollet
  limb([0.105 * s, 0.4, -0.018], [0.112 * s, 0.085, -0.012], 0.055, 0.028, 0.02);  // jambe
  limb([0.113 * s, 0.05, -0.02], [0.128 * s, 0.028, 0.12], 0.038, 0.024, 0.02);    // pied
}

function dist(p, x, y, z) {
  const [ax, ay, az] = p.a, [bx, by, bz] = p.b;
  const dx = bx - ax, dy = by - ay, dz = (bz - az) / p.sz;
  const px = x - ax, py = y - ay, pz = (z - az) / p.sz;
  const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return (Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - (p.r1 + (p.r2 - p.r1) * h)) * Math.min(1, p.sz);
}
function field(x, y, z) {
  let d = 10;
  for (const p of PARTS) {
    const e = dist(p, x, y, z);
    const h = Math.max(p.k - Math.abs(d - e), 0) / p.k;
    d = Math.min(d, e) - h * h * p.k * 0.25;
  }
  return d;
}

// « Surface nets » : un sommet par cellule traversée par la surface.
function skinGeometry(step) {
  const min = [-0.42, -0.01, -0.17], max = [0.42, 1.8, 0.18];
  const [nx, ny, nz] = min.map((m, i) => Math.ceil((max[i] - m) / step) + 1);
  const at = (i, j, k) => i + nx * (j + ny * k);
  const grid = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) grid[at(i, j, k)] = field(min[0] + i * step, min[1] + j * step, min[2] + k * step);

  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [], nor = [], idx = [];
  const corners = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const e = 0.004;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = corners.map(([a, b, c]) => grid[at(i + a, j + b, k + c)]);
        let n = 0; const s = [0, 0, 0];
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          for (let d = 0; d < 3; d++) s[d] += corners[a][d] + (corners[b][d] - corners[a][d]) * t;
          n++;
        }
        if (!n) continue;
        const x = min[0] + (i + s[0] / n) * step, y = min[1] + (j + s[1] / n) * step, z = min[2] + (k + s[2] / n) * step;
        vert[at(i, j, k)] = pos.length / 3;
        pos.push(x, y, z);
        const g = V(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
        nor.push(g.x, g.y, g.z);
      }
  const size = [nx, ny, nz];
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++)
        for (let axis = 0; axis < 3; axis++) {
          const o = [i, j, k]; if (o[axis] >= size[axis] - 1) continue;
          const q = [...o]; q[axis]++;
          const inside = grid[at(...o)] < 0;
          if (inside === grid[at(...q)] < 0) continue;
          const u = (axis + 1) % 3, w = (axis + 2) % 3;
          const cell = (du, dw) => { const c = [...o]; c[u] -= du; c[w] -= dw; return vert[at(...c)]; };
          const a = cell(1, 1), b = cell(0, 1), c = cell(0, 0), d = cell(1, 0);
          if (inside) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
        }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

// ---------- 2. Matières ----------
const time = { value: 0 };
const fresnelMaterial = (color, power, strength, base, side) =>
  new THREE.ShaderMaterial({
    uniforms: { time, color: { value: new THREE.Color(color) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side,
    vertexShader: `varying vec3 n; varying vec3 v; varying float h;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix*normal); v = -mv.xyz; h = position.y;
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; uniform float time; varying vec3 n; varying vec3 v; varying float h;
      void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), ${power.toFixed(2)});
      float scan = smoothstep(0.06, 0.0, abs(h - mod(time*0.32, 2.4)));
      float lines = 0.93 + 0.07*sin(h*520.0);
      gl_FragColor = vec4(color, (f*${strength.toFixed(2)} + ${base.toFixed(3)} + scan*0.16) * lines); }`,
  });

// Influx nerveux : impulsions lumineuses qui parcourent chaque nerf.
const nerveMaterial = (phase, speed) =>
  new THREE.ShaderMaterial({
    uniforms: { time, phase: { value: phase }, speed: { value: speed } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform float phase; uniform float speed; varying vec2 u;
      void main(){ float p = pow(max(0.0, sin((u.x*2.0 - time*speed + phase)*6.2831)), 14.0);
      vec3 c = mix(vec3(0.95,0.72,0.22), vec3(1.0,0.98,0.85), p);
      gl_FragColor = vec4(c, 0.34 + p*0.66); }`,
  });

const flesh = (color, extra = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, ...extra });

// ---------- 3. Scène ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.domElement.addEventListener('webglcontextlost', () => send({ type: 'error' }));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
const body = new THREE.Group();
scene.add(body);
scene.add(new THREE.HemisphereLight(0xdff5ea, 0x1a120c, 1.5));
const key = new THREE.DirectionalLight(0xfff1dd, 2.4); key.position.set(1.5, 2.5, 2); scene.add(key);
const rim = new THREE.DirectionalLight(0x6fd8ff, 2); rim.position.set(-2, 1.5, -2); scene.add(rim);

const skinGeo = skinGeometry(0.0095);
const skin = new THREE.Group();
skin.add(new THREE.Mesh(skinGeo, fresnelMaterial(0x6fe0c0, 2.3, 0.72, 0.018, THREE.FrontSide)));
skin.add(new THREE.Mesh(skinGeo, fresnelMaterial(0x2f8f9a, 3.0, 0.22, 0.0, THREE.BackSide)));
body.add(skin);

const layers = { nerves: new THREE.Group(), organs: new THREE.Group(), muscles: new THREE.Group(), bones: new THREE.Group() };
Object.values(layers).forEach((g) => body.add(g));

// Zones interactives : leurs matières prennent la couleur d'état envoyée par l'application.
const zones = { cerveau: [], muscles: [], abdomen: [], reins: [] };
function zoneMesh(zone, geo, layer, extra) {
  const mesh = new THREE.Mesh(geo, flesh(0x888888, extra));
  mesh.userData.zone = zone;
  zones[zone].push(mesh);
  layers[layer].add(mesh);
  return mesh;
}
function tube(points, radius, material, parent, segments = 48, radial = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? V(...p) : p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial), material);
  if (parent) parent.add(mesh);
  return mesh;
}
function deformedSphere(sx, sy, sz, deform, detail = 64) {
  const g = new THREE.SphereGeometry(1, detail, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const k = deform ? deform(v) : 1;
    p.setXYZ(i, v.x * sx * k, v.y * sy * k, v.z * sz * k);
  }
  g.computeVertexNormals();
  return g;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Cerveau : deux hémisphères plissés, cervelet et tronc cérébral.
const folds = (v) => {
  const a = Math.sin(v.x * 9 + 3 * Math.sin(v.y * 7)) + Math.sin(v.y * 10 + 3 * Math.sin(v.z * 8)) + Math.sin(v.z * 9 + 3 * Math.sin(v.x * 6));
  return 1 - 0.09 * Math.pow(1 - Math.min(1, Math.abs(a)), 3);
};
for (const s of [-1, 1]) zoneMesh('cerveau', deformedSphere(0.036, 0.052, 0.074, folds, 96), 'organs').position.set(0.029 * s, 1.692, 0.004);
zoneMesh('cerveau', deformedSphere(0.042, 0.022, 0.028, (v) => 1 - 0.06 * Math.abs(Math.sin(v.y * 16))), 'organs').position.set(0, 1.645, -0.042);
tube([[0, 1.66, -0.01], [0, 1.62, -0.025], [0, 1.58, -0.03]], 0.013, flesh(0xd9c9a0), layers.nerves);

// Moelle épinière et nerfs.
const spine = [[0, 1.6, -0.03], [0, 1.48, -0.045], [0, 1.34, -0.062], [0, 1.18, -0.035], [0, 1.02, -0.045], [0, 0.95, -0.055]];
tube(spine, 0.0075, nerveMaterial(0, 0.5), layers.nerves, 120);
function nerve(points, radius, branches = 0, spread = 0.05) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  tube(points, radius, nerveMaterial(rnd(), 0.35 + rnd() * 0.3), layers.nerves, 60, 6);
  for (let i = 0; i < branches; i++) {
    const t = 0.15 + (0.83 * (i + rnd())) / branches;
    const a = curve.getPoint(Math.min(1, t));
    const dir = V(rnd() - 0.5, -rnd() * 0.8, rnd() - 0.5).normalize().multiplyScalar(spread * (0.5 + rnd()));
    const b = a.clone().addScaledVector(dir, 0.5), c = a.clone().add(dir);
    b.y -= 0.008;
    for (const q of [b, c]) { // rester sous la peau
      for (let n = 0; n < 8 && field(q.x, q.y, q.z) > -0.006; n++) q.lerp(a, 0.3);
    }
    tube([a, b, c], radius * 0.35, nerveMaterial(rnd(), 0.5), layers.nerves, 14, 4);
  }
}
for (const s of [-1, 1]) {
  const m = (pts) => pts.map(([x, y, z]) => [x * s, y, z]);
  // Plexus brachial et nerfs du bras jusqu'aux doigts.
  nerve(m([[0, 1.51, -0.04], [0.08, 1.45, -0.02], [0.18, 1.405, -0.005], [0.228, 1.31, 0.006], [0.268, 1.14, 0.002], [0.3, 1.0, 0.012], [0.33, 0.865, 0.022], [0.343, 0.8, 0.028]]), 0.0038, 16, 0.04);
  nerve(m([[0, 1.47, -0.045], [0.1, 1.41, -0.035], [0.2, 1.35, -0.02], [0.258, 1.15, -0.028], [0.296, 0.99, -0.002], [0.325, 0.87, 0.012]]), 0.0027, 9, 0.03);
  for (let f = 0; f < 4; f++) nerve(m([[0.335, 0.83, 0.022], [0.325 + f * 0.016, 0.79, 0.028], [0.332 + f * 0.016, 0.728, 0.036]]), 0.0015);
  // Nerfs intercostaux.
  for (let i = 0; i < 7; i++) {
    const y = 1.41 - i * 0.043, w = 0.118 - i * 0.004;
    nerve(m([[0, y, -0.055], [w * 0.75, y - 0.012, -0.045], [w, y - 0.03, 0.005], [w * 0.62, y - 0.05, 0.06], [0.015, y - 0.055, 0.078]]), 0.0017, 3, 0.025);
  }
  // Sciatique et fémoral jusqu'aux pieds.
  nerve(m([[0, 1.02, -0.045], [0.05, 0.95, -0.055], [0.085, 0.84, -0.04], [0.098, 0.66, -0.028], [0.102, 0.5, -0.032], [0.108, 0.3, -0.035], [0.112, 0.11, -0.025], [0.118, 0.045, 0.04], [0.127, 0.035, 0.11]]), 0.0045, 22, 0.055);
  nerve(m([[0, 1.07, -0.035], [0.055, 1.0, 0.01], [0.07, 0.9, 0.05], [0.082, 0.72, 0.045], [0.095, 0.55, 0.035], [0.102, 0.36, 0.015], [0.11, 0.12, 0.005]]), 0.003, 16, 0.045);
}

// Squelette discret : vertèbres, côtes, clavicules, bassin.
const bone = new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.6, transparent: true, opacity: 0.3, depthWrite: false });
const spineCurve = new THREE.CatmullRomCurve3(spine.map((p) => V(...p)));
for (let i = 0; i < 24; i++) {
  const p = spineCurve.getPoint(i / 23);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.016, 12), bone);
  v.position.copy(p).z -= 0.008;
  layers.bones.add(v);
}
for (const s of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    const y = 1.43 - i * 0.036, w = 0.09 + Math.sin(((i + 1) / 9) * Math.PI) * 0.035;
    tube([[0.012 * s, y, -0.06], [w * 0.85 * s, y - 0.012, -0.045], [w * 1.05 * s, y - 0.035, 0.01], [w * 0.6 * s, y - 0.055, 0.062], [0.02 * s, y - 0.045, 0.078]], 0.0045, bone, layers.bones, 36, 6);
  }
  tube([[0.01 * s, 1.445, 0.065], [0.09 * s, 1.455, 0.045], [0.18 * s, 1.44, 0.005]], 0.007, bone, layers.bones);
  tube([[0.012 * s, 0.99, -0.055], [0.09 * s, 1.035, -0.035], [0.115 * s, 0.98, 0.01], [0.07 * s, 0.915, 0.035], [0.012 * s, 0.9, 0.04]], 0.011, bone, layers.bones);
}

// Poumons, cœur battant, foie (repères anatomiques non interactifs).
const lungMat = flesh(0xc47f86, { transparent: true, opacity: 0.34, depthWrite: false });
for (const s of [-1, 1]) {
  const lung = new THREE.Mesh(deformedSphere(0.052, 0.105, 0.05, (v) => (v.y > 0 ? 1 - v.y * v.y * 0.28 : 1 + 0.05 * -v.y)), lungMat);
  lung.position.set(0.062 * s, 1.315, -0.004);
  layers.organs.add(lung);
}
const heart = new THREE.Mesh(deformedSphere(0.036, 0.045, 0.033, (v) => (v.y < 0 ? 1 - v.y * v.y * 0.25 : 1)), flesh(0xa8232c));
heart.position.set(0.018, 1.28, 0.035);
heart.rotation.z = 0.5;
layers.organs.add(heart);
tube([[0.012, 1.3, 0.03], [0.0, 1.37, 0.02], [0.02, 1.385, -0.01], [0.012, 1.3, -0.035], [0.008, 1.14, -0.012], [0, 1.03, -0.008]], 0.0085, flesh(0xb12b33), layers.organs);
const liver = new THREE.Mesh(deformedSphere(0.072, 0.038, 0.05, (v) => 1 + 0.12 * -v.x), flesh(0x7d3b2c));
liver.position.set(-0.042, 1.19, 0.022);
liver.rotation.z = 0.18;
layers.organs.add(liver);

// Abdomen (bilan calorique) : estomac, côlon et intestin grêle.
const stomach = [[0.012, 1.215, 0.02], [0.05, 1.21, 0.03], [0.068, 1.17, 0.04], [0.04, 1.135, 0.05], [-0.015, 1.14, 0.045]];
zoneMesh('abdomen', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stomach.map((p) => V(...p))), 60, 0.022, 16), 'organs');
const colon = [[-0.07, 0.99, 0.035], [-0.078, 1.06, 0.035], [-0.068, 1.11, 0.045], [0, 1.1, 0.06], [0.07, 1.112, 0.045], [0.08, 1.05, 0.03], [0.065, 0.99, 0.035], [0.015, 0.965, 0.04]];
zoneMesh('abdomen', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(colon.map((p) => V(...p))), 160, 0.015, 12), 'organs');
const gut = [];
for (let i = 0; i <= 90; i++) {
  const t = i / 90;
  gut.push(V(Math.sin(t * Math.PI * 9) * (0.05 - 0.012 * t), 1.085 - t * 0.095 + Math.sin(i * 1.3) * 0.007, 0.042 + Math.cos(i * 0.9) * 0.015));
}
zoneMesh('abdomen', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gut), 420, 0.0095, 8), 'organs');

// Reins (hydratation), uretères et vessie.
for (const s of [-1, 1]) {
  const kidney = zoneMesh('reins', deformedSphere(0.027, 0.046, 0.022, (v) => 1 - 0.32 * Math.max(0, -v.x * s) * (1 - v.y * v.y)), 'organs');
  kidney.position.set(0.064 * s, 1.135 + (s < 0 ? -0.012 : 0), -0.025);
  kidney.rotation.z = -0.16 * s;
  tube([[0.048 * s, 1.12, -0.022], [0.028 * s, 1.04, -0.01], [0.018 * s, 0.96, 0.012], [0, 0.945, 0.028]], 0.0034, flesh(0xc9b27a), layers.organs);
}
zoneMesh('reins', deformedSphere(0.023, 0.02, 0.02), 'organs').position.set(0, 0.935, 0.033);

// Muscles (protéines) : faisceaux fusiformes striés, tendons clairs aux extrémités.
const FLESH = new THREE.Color(0xb3453c);
function muscle(a, b, width, depth) {
  const A = V(...a), B = V(...b), len = A.distanceTo(B);
  const geo = deformedSphere(width, len / 2, depth, (v) => 1 + 0.025 * Math.sin(Math.atan2(v.x, v.z) * 22), 64);
  const p = geo.attributes.position;
  const shade = [];
  for (let i = 0; i < p.count; i++) {
    const end = Math.pow(Math.abs(p.getY(i)) / (len / 2), 5);
    const fiber = 0.78 + 0.34 * Math.abs(Math.sin(Math.atan2(p.getX(i) / width, p.getZ(i) / depth) * 11));
    const c = fiber * (1 - end) + 1.7 * end;
    shade.push(c, c, c);
    const taper = 1 - 0.45 * Math.pow(Math.abs(p.getY(i)) / (len / 2), 2);
    p.setX(i, p.getX(i) * taper); p.setZ(i, p.getZ(i) * taper);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  geo.computeVertexNormals();
  const mesh = zoneMesh('muscles', geo, 'muscles', { transparent: true, opacity: 0.62, vertexColors: true, depthWrite: false, clearcoat: 0.2 });
  mesh.position.copy(A).add(B).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
}
for (const s of [-1, 1]) {
  muscle([0.012 * s, 1.385, 0.092], [0.165 * s, 1.37, 0.045], 0.042, 0.018);  // pectoral
  muscle([0.012 * s, 1.34, 0.095], [0.145 * s, 1.355, 0.055], 0.03, 0.015);
  muscle([0.19 * s, 1.465, -0.005], [0.245 * s, 1.31, 0.004], 0.037, 0.036);  // deltoïde
  muscle([0.225 * s, 1.34, 0.022], [0.268 * s, 1.14, 0.012], 0.022, 0.022);   // biceps
  muscle([0.215 * s, 1.34, -0.028], [0.265 * s, 1.14, -0.027], 0.019, 0.018); // triceps
  muscle([0.274 * s, 1.14, 0.004], [0.315 * s, 0.93, 0.02], 0.02, 0.019);     // avant-bras
  muscle([0.075 * s, 0.93, 0.05], [0.098 * s, 0.55, 0.035], 0.035, 0.027);    // quadriceps
  muscle([0.115 * s, 0.9, 0.015], [0.115 * s, 0.57, 0.012], 0.023, 0.025);
  muscle([0.072 * s, 0.9, -0.042], [0.098 * s, 0.56, -0.028], 0.031, 0.025);  // ischio-jambiers
  muscle([0.103 * s, 0.49, -0.035], [0.11 * s, 0.22, -0.028], 0.029, 0.027);  // mollet
  for (let i = 0; i < 3; i++) muscle([0.028 * s, 1.215 - i * 0.052, 0.088 - i * 0.004], [0.028 * s, 1.17 - i * 0.052, 0.086 - i * 0.004], 0.025, 0.005); // abdominaux
}

// Socle lumineux.
for (const [r, o] of [[0.3, 0.55], [0.38, 0.22]]) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.006, 96), new THREE.MeshBasicMaterial({ color: 0x6fe0c0, transparent: true, opacity: o, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  body.add(ring);
}

// ---------- 4. État, caméra, gestes ----------
const FOCUS = { cerveau: [1.66, 1.35], muscles: [1.27, 2.5], abdomen: [1.11, 1.55], reins: [1.09, 1.55], corps: [0.9, 3.95] };
let selected = 'muscles', focus = 'corps', paused = false;
let angle = 0.35, velocity = 0, dragging = false, lastX = 0, moved = 0, idle = 0;
const look = V(0, 0.9, 0);
let distance = 3.95;

window.__body = (state) => {
  Object.entries(state.colors || {}).forEach(([zone, color]) =>
    (zones[zone] || []).forEach((m) => {
      m.material.color.set(color);
      if (zone === 'muscles') m.material.color.lerp(FLESH, 0.72);
    })
  );
  if (state.selected) selected = state.selected;
  if (state.focus && state.focus !== focus) { focus = state.focus; idle = 10; velocity = 0; }
  if (state.layers) Object.entries(state.layers).forEach(([name, on]) => {
    if (name === 'skin') skin.visible = on; else if (layers[name]) layers[name].visible = on;
  });
  if (typeof state.paused === 'boolean') paused = state.paused;
};
window.addEventListener('message', (e) => {
  if (e.source === window.parent && e.data && e.data.source === 'mizane-app') window.__body(e.data.state);
});

const el = renderer.domElement;
const raycaster = new THREE.Raycaster();
el.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; moved = 0; velocity = 0; el.setPointerCapture(e.pointerId); });
el.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
  velocity = dx * 0.012; angle += velocity; idle = 0;
});
el.addEventListener('pointercancel', () => { dragging = false; });
el.addEventListener('pointerup', (e) => {
  dragging = false;
  if (moved > 6) return;
  const r = el.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const visible = Object.values(zones).flat().filter((m) => m.parent.visible);
  // Les organes profonds restent touchables à travers les muscles.
  const hits = raycaster.intersectObjects(visible, false);
  const hit = hits.find((h) => h.object.userData.zone !== 'muscles') || hits[0];
  if (hit) send({ type: 'select', zone: hit.object.userData.zone });
});

let width = 0, height = 0;
function resize() {
  if (width === window.innerWidth && height === window.innerHeight) return;
  width = window.innerWidth;
  height = window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}

const clock = new THREE.Timer();
renderer.setAnimationLoop(() => {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.05);
  if (paused || !window.innerWidth) return;
  resize();
  time.value += dt;
  idle += dt;
  if (!dragging) {
    angle += velocity; velocity *= 0.9;
    if (focus === 'corps' && idle > 3) angle += dt * 0.25;
    else if (focus !== 'corps' && idle > 3) {
      const target = focus === 'reins' ? Math.PI : 0.25;
      angle += Math.atan2(Math.sin(target - angle), Math.cos(target - angle)) * Math.min(1, dt * 4);
    }
  }
  body.rotation.y = angle;
  const [y, d] = FOCUS[focus] || FOCUS.corps;
  const ease = 1 - Math.pow(0.002, dt);
  look.y += (y - look.y) * ease;
  distance += (d - distance) * ease;
  camera.position.set(0, look.y + 0.04, distance);
  camera.lookAt(look);
  const beat = Math.pow(Math.max(0, Math.sin(time.value * 7)), 8);
  heart.scale.setScalar(1 + beat * 0.09);
  Object.entries(zones).forEach(([zone, meshes]) => {
    const glow = (zone === selected ? 0.4 + 0.22 * Math.sin(time.value * 3) : 0.1) * (zone === 'muscles' ? 0.5 : 1);
    meshes.forEach((m) => m.material.emissive.copy(m.material.color).multiplyScalar(glow));
  });
  renderer.render(scene, camera);
});

send({ type: 'ready' });
