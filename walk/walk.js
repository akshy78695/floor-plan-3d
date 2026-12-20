// Free-roam walkthrough of a baked flat. Three.js r160, unlit baked textures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#c');
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', touch);
document.querySelectorAll(touch ? '#hint .m' : '#hint .t').forEach((e) => e.remove());

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('#nogl').style.display = 'flex'; $('#load').remove(); throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe8f1);
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 80);
camera.rotation.order = 'YXZ';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// ---------- state
const EYE = 1.55, WALK_SPEED = 1.5, FOV_MIN = 28, FOV_MAX = 82;
let F = null;                    // current flat
let mode = 'walk';
const pos = new THREE.Vector2(); // x, z on the floor
let yaw = 0, pitch = -0.06, fov = 68;
let path = null, autoTurn = true, endYaw = null, endPitch = null;
const orbit = { cx: 0, cz: 0, theta: 0, phi: 0.95, dist: 10, fov: 45 };
let tween = null;                // camera transition
const move = { f: 0, s: 0, turn: 0 };  // keyboard / joystick input
const keys = new Set();

// ---------- floor ring (where a tap will take you)
const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.2, 48),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 2;
scene.add(ring);

// ---------- grid helpers (Blender x,y  ->  three x,-z)
function cellOf(x, z) {
  const g = F.grid;
  return [Math.floor((x - g.x0) / g.c), Math.floor((-z - g.y0) / g.c)];
}
function okCell(i, j) {
  const g = F.grid;
  return i >= 0 && j >= 0 && i < g.nx && j < g.ny && g.d[j * g.nx + i] === 1;
}
const walkable = (x, z) => okCell(...cellOf(x, z));
const cellXZ = (i, j) => [F.grid.x0 + (i + 0.5) * F.grid.c, -(F.grid.y0 + (j + 0.5) * F.grid.c)];

function nearestWalkable(x, z, maxR = 60) {
  const [ci, cj] = cellOf(x, z);
  if (okCell(ci, cj)) return [ci, cj];
  for (let r = 1; r <= maxR; r++) {
    let best = null, bd = 1e9;
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !okCell(i, j)) continue;
      const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = [i, j]; }
    }
    if (best) return best;
  }
  return null;
}
function lineClear(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (F.grid.c * 0.5));
  for (let k = 1; k <= n; k++) { const t = k / n; if (!walkable(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
  return true;
}
function astar(s, t) {
  const g = F.grid, N = g.nx * g.ny, idx = (i, j) => j * g.nx + i;
  const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = []; // [f, id]
  const push = (f, id) => { heap.push([f, id]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const h = (i, j) => { const dx = Math.abs(i - t[0]), dy = Math.abs(j - t[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const sid = idx(...s), tid = idx(...t);
  gs[sid] = 0; push(h(...s), sid);
  while (heap.length) {
    const [, id] = pop(); if (closed[id]) continue; closed[id] = 1;
    if (id === tid) break;
    const i = id % g.nx, j = (id / g.nx) | 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const ii = i + di, jj = j + dj;
      if (!okCell(ii, jj)) continue;
      if (di && dj && (!okCell(i + di, j) || !okCell(i, j + dj))) continue;
      const nid = idx(ii, jj), ng = gs[id] + (di && dj ? 1.414 : 1);
      if (ng < gs[nid]) { gs[nid] = ng; from[nid] = id; push(ng + h(ii, jj), nid); }
    }
  }
  if (from[tid] === -1 && sid !== tid) return null;
  const out = []; for (let id = tid; id !== -1; id = from[id]) out.push(cellXZ(id % g.nx, (id / g.nx) | 0));
  return out.reverse();
}
function walkTo(x, z, faceRoom) {
  const t = nearestWalkable(x, z); const s = nearestWalkable(pos.x, pos.y);
  if (!t || !s) return;
  const cells = astar(s, t); if (!cells) return;
  const pts = [[pos.x, pos.y], ...cells];
  // string pulling: keep only the turns we need
  const out = [pts[0]]; let a = 0;
  while (a < pts.length - 1) {
    let b = pts.length - 1;
    while (b > a + 1 && !lineClear(pts[a][0], pts[a][1], pts[b][0], pts[b][1])) b--;
    out.push(pts[b]); a = b;
  }
  path = out.slice(1).map(([x, z]) => new THREE.Vector2(x, z));
  autoTurn = true; endYaw = null;
  if (faceRoom) { const e = out[out.length - 1]; path.faceYaw = roomViewYaw(faceRoom, e[0], e[1]); }
  const last = path[path.length - 1];
  ring.position.set(last.x, F.FZ + 0.012, last.y); ring.visible = true;
}

// ---------- loading a flat
const FLATS = ['home-a', 'home-b'];
let loadToken = 0;
async function loadFlat(name) {
  const tok = ++loadToken;
  const L = $('#load'); L.style.display = 'flex'; L.style.opacity = 1; $('#fill').style.width = '0%';
  document.querySelectorAll('#flats button').forEach((b) => b.classList.toggle('on', b.dataset.flat === name));
  const qs = new URLSearchParams(location.search); qs.set('flat', name);
  history.replaceState(null, '', `?${qs}`);
  const meta = await (await fetch(`models/${name}.json`)).json();
  const gltf = await new Promise((res, rej) => loader.load(`models/${name}.glb`, res, (e) => {
    if (e.total) { $('#fill').style.width = `${(100 * e.loaded / e.total).toFixed(0)}%`; $('#size').textContent = `${(e.total / 1048576).toFixed(1)} MB`; }
  }, rej));
  if (tok !== loadToken) return;
  if (F) { scene.remove(F.root); F.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); }
  const root = gltf.scene, ceil = [], hits = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const n = `${o.name} ${o.parent?.name || ''} ${o.material?.name || ''}`.toLowerCase();
    const old = o.material;
    if (n.includes('glass') || n.includes('frosted')) {
      o.material = new THREE.MeshBasicMaterial({ color: 0xd6e6ef, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
      o.renderOrder = 1;
    } else if (n.includes('downlight')) {
      o.material = new THREE.MeshBasicMaterial({ color: 0xfff6e8 });
    } else {
      const map = old.map; if (map) { map.anisotropy = maxAniso; map.colorSpace = THREE.SRGBColorSpace; }
      o.material = new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : old.color });
      if (n.startsWith('ceiling') || o.parent?.name?.startsWith('ceiling')) ceil.push(o); else hits.push(o);
    }
    old.dispose();
  });
  scene.add(root);
  const raw = atob(meta.grid.data), d = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) d[i] = raw.charCodeAt(i);
  const box = new THREE.Box3().setFromObject(root);
  F = { name, root, ceil, hits, FZ: meta.FZ, H: meta.H, rooms: meta.rooms, sizes: meta.sizes || {}, spots: meta.spots, grid: { ...meta.grid, d }, box };
  buildRooms(); setBook();
  // start in the living room, facing its most open direction
  startView();
  path = null; endYaw = null; ring.visible = false;
  setMode('walk', true);
  L.style.opacity = 0; setTimeout(() => { if (tok === loadToken) L.style.display = 'none'; }, 600);
}
function openYaw(x, z) {
  let best = 0, bd = -1;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, dx = -Math.sin(a), dz = -Math.cos(a);
    let d = 0; while (d < 8 && walkable(x + dx * d, z + dz * d)) d += 0.1;
    if (d > bd) { bd = d; best = a; }
  }
  return best;
}
// look the way that shows the most of the room: cast rays at eye height, keep each ray inside the room
const vray = new THREE.Raycaster();
function roomViewYaw(name, x, z) {
  const r = F.rooms[name]; if (!r) return openYaw(x, z);
  const N = 48, sc = [], o = new THREE.Vector3(x, F.FZ + EYE - 0.25, z), d = new THREE.Vector3();
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2; d.set(-Math.sin(a), 0, -Math.cos(a));
    // distance until the ray leaves the room rectangle
    let t = 20; const bx = d.x, bz = -d.z, by0 = -z;
    if (bx > 1e-6) t = Math.min(t, (r[2] + 0.3 - x) / bx); else if (bx < -1e-6) t = Math.min(t, (r[0] - 0.3 - x) / bx);
    if (bz > 1e-6) t = Math.min(t, (r[3] + 0.3 - by0) / bz); else if (bz < -1e-6) t = Math.min(t, (r[1] - 0.3 - by0) / bz);
    vray.set(o, d); vray.far = t; const h = vray.intersectObjects(F.hits, false)[0];
    sc.push(h ? h.distance : t);
  }
  let best = 0, bs = -1;
  // prefer a wide open view (average over about 60 degrees), not a slit or a corner
  for (let k = 0; k < N; k++) {
    let v = 0; for (let j = -4; j <= 4; j++) v += sc[(k + j + N) % N];
    v += 2 * Math.min(sc[(k + N - 1) % N], sc[k], sc[(k + 1) % N]);
    if (v > bs) { bs = v; best = k; }
  }
  return (best / N) * Math.PI * 2;
}
// a "photographer" spot for a room: the reachable corner farthest from its middle, looking across it
function roomShot(name) {
  const r = F.rooms[name], s = F.spots[name];
  if (!r) return { x: s[0], z: -s[1], yaw: openYaw(s[0], -s[1]) };
  const ins = Math.min(0.7, (r[2] - r[0]) / 4, (r[3] - r[1]) / 4);
  let best = null, bd = -1;
  for (const [cx, cy] of [[r[0] + ins, r[1] + ins], [r[2] - ins, r[1] + ins], [r[0] + ins, r[3] - ins], [r[2] - ins, r[3] - ins]]) {
    const c = nearestWalkable(cx, -cy, 14); if (!c) continue;
    const [x, z] = cellXZ(...c); if (x < r[0] || x > r[2] || -z < r[1] || -z > r[3]) continue;
    const mx = (r[0] + r[2]) / 2, mz = -(r[1] + r[3]) / 2;
    let d = Math.hypot(x - mx, z - mz);
    // something (a hanging lamp, a shelf) right in front of the camera? prefer another corner
    const o = new THREE.Vector3(x, F.FZ + EYE, z), dir = new THREE.Vector3(mx - x, -0.35 * d, mz - z).normalize();
    vray.set(o, dir); vray.far = d; const h = vray.intersectObjects(F.hits, false)[0];
    if (h && h.distance < d * 0.85) d *= 0.3;
    if (d > bd) { bd = d; best = [x, z]; }
  }
  const [x, z] = best || (s ? [s[0], -s[1]] : [(r[0] + r[2]) / 2, -(r[1] + r[3]) / 2]);
  const cx = (r[0] + r[2]) / 2, cz = -(r[1] + r[3]) / 2;
  return { x, z, yaw: bd > 0.4 ? Math.atan2(-(cx - x), -(cz - z)) : roomViewYaw(name, x, z) };
}
function startView() {
  const v = roomShot(F.rooms.LIVING ? 'LIVING' : Object.keys(F.spots)[0]); placeAt(v.x, v.z, v.yaw);
}
function placeAt(x, z, faceYaw) {
  pos.set(x, z); yaw = faceYaw ?? openYaw(x, z); pitch = -0.06;
}

// ---------- room chips + numbered top-view labels
const nice = (n) => n === 'W.C.' ? 'W.C.' : n.charAt(0) + n.slice(1).toLowerCase();
const num = (k) => String(k + 1).padStart(2, '0');
let labels = [], roomNo = {};
function buildRooms() {
  const box = $('#rooms'); box.innerHTML = '';
  labels.forEach((l) => l.el.remove()); labels = []; roomNo = {};
  Object.keys(F.spots).forEach((name, k) => {
    roomNo[name] = num(k);
    const b = document.createElement('button'); b.dataset.room = name;
    const bn = document.createElement('b'); bn.textContent = num(k); b.append(bn, nice(name));
    b.onclick = () => (mode === 'top' ? openCard(name) : goRoom(name)); box.appendChild(b);
    const r = F.rooms[name]; if (!r) return;
    const el = document.createElement('div'); el.className = 'label';
    const ln = document.createElement('b'); ln.textContent = num(k); el.append(ln, nice(name).toUpperCase());
    el.onclick = () => openCard(name); document.body.appendChild(el);
    labels.push({ el, p: new THREE.Vector3((r[0] + r[2]) / 2, F.FZ + 0.2, -(r[1] + r[3]) / 2) });
  });
}

// ---------- room card (tap a number in Top view)
const FLAT_NAME = { 'home-a': 'Home A 1BHK', 'home-b': 'Home B 1BHK' };
const DESC = {
  'home-a': {
    LIVING: 'TV wall, sofa and a full-width sliding window.',
    KITCHEN: 'L-shaped counter with hob, chimney and fridge space.',
    FOYER: 'Shoe cabinet with a round mirror as you walk in.',
    TOILET: 'Separate W.C., so the bath stays free.',
    BEDROOM: 'Double bed, a desk and AC.',
    BATH: 'Shower, basin and a lit mirror.',
  },
  'home-b': {
    LIVING: 'TV wall, sofa and a small round table.',
    KITCHEN: 'Counter with hob and chimney, plus fridge space.',
    BATH: 'Bath area with a window.',
    'W.C.': 'Separate W.C. next to the bath.',
    BEDROOM: 'Double bed with a door to the balcony.',
  },
};
const feet = (t) => { const m = /(\d+)'(\d+)?/.exec(t || ''); return m ? +m[1] + (+(m[2] || 0)) / 12 : 0; };
let cardRoom = null;
function openCard(name) {
  cardRoom = name; hideHint();
  const sz = F.sizes[name], img = $('#cardImg');
  img.style.display = ''; img.onerror = () => (img.style.display = 'none');
  img.src = `rooms/${F.name}-${name.toLowerCase().replace(/[^a-z]/g, '')}.jpg`;
  img.alt = `${nice(name)} of the ${FLAT_NAME[F.name] || 'flat'}`;
  $('#cardK').textContent = `${(FLAT_NAME[F.name] || '').toUpperCase()} · ROOM ${roomNo[name] || ''}`;
  $('#cardName').textContent = nice(name);
  const area = sz ? Math.round(feet(sz[0]) * feet(sz[1])) : 0;
  $('#cardSz').textContent = sz ? `${sz[0]} × ${sz[1]}${area ? ` · about ${area} sq ft` : ''}` : '';
  $('#cardP').textContent = DESC[F.name]?.[name] || '';
  $('#cardBook').href = bookLink(nice(name));
  $('#card').classList.add('on');
}
function closeCard() { $('#card').classList.remove('on'); cardRoom = null; canvas.focus(); }
$('#cardX').onclick = closeCard;
$('#card').addEventListener('click', (e) => { if (e.target.id === 'card') closeCard(); });
$('#cardWalk').onclick = () => { const n = cardRoom; closeCard(); if (n) goRoom(n); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && cardRoom) closeCard(); });

// ---------- Book a site visit (WhatsApp)
// Business number: digits only with country code, e.g. '919876543210'. Empty = the button opens the
// website's details form instead. A broker's own link can carry their number and name:
//   walk/?flat=home-a&wa=919876543210&by=Sharma%20Realty
const BUSINESS_WHATSAPP = '';
const qp = new URLSearchParams(location.search);
const BROKER_WA = /^\d{10,15}$/.test(qp.get('wa') || '') ? qp.get('wa') : '';
const BROKER_NAME = (qp.get('by') || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
const WA = BROKER_WA || BUSINESS_WHATSAPP;
function bookLink(room) {
  if (!WA) return '../preview/#order';
  const flat = F ? FLAT_NAME[F.name] || 'flat' : 'flat';
  const msg = `Hi${BROKER_NAME && BROKER_WA ? ` ${BROKER_NAME}` : ''}, I saw the 3D walkthrough of the ${flat}${room ? ` (the ${room.toLowerCase()})` : ''} and would like to book a site visit.`;
  return `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
}
function setBook() {
  $('#book').href = bookLink('');
  $('#bookBy').textContent = BROKER_NAME && BROKER_WA ? `with ${BROKER_NAME}` : '';
}
setBook();

function goRoom(name) {
  if (!F.spots[name]) return;
  const v = roomShot(name);
  if (mode === 'top') flyIn(v.x, v.z, v.yaw); else { walkTo(v.x, v.z); if (path) path.faceYaw = v.yaw; }
  hideHint();
}
let lastRoom = '';
function roomAt(x, z) {
  for (const [n, r] of Object.entries(F.rooms)) if (x >= r[0] && x <= r[2] && -z >= r[1] && -z <= r[3]) return n;
  return '';
}

// ---------- camera poses
function walkPose(out) {
  out.pos.set(pos.x, F.FZ + EYE, pos.y);
  out.q.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); out.fov = viewFov(fov); return out;
}
// on a tall phone screen keep the side-to-side view wide, like holding a camera sideways
function viewFov(f) {
  const asp = camera.aspect || 1; if (asp >= 1) return f;
  const v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f * 0.9) / 2) / asp);
  return Math.min(102, Math.max(f, THREE.MathUtils.radToDeg(v)));
}
function topPose(out) {
  const { cx, cz, theta, phi, dist } = orbit;
  out.pos.set(cx + dist * Math.sin(phi) * Math.sin(theta), F.FZ + dist * Math.cos(phi), cz + dist * Math.sin(phi) * Math.cos(theta));
  const m = new THREE.Matrix4().lookAt(out.pos, new THREE.Vector3(cx, F.FZ, cz), new THREE.Vector3(0, 1, 0));
  out.q.setFromRotationMatrix(m); out.fov = orbit.fov; return out;
}
const pose = () => ({ pos: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 60 });
function fitOrbit() {
  const c = F.box.getCenter(new THREE.Vector3()), s = F.box.getSize(new THREE.Vector3());
  orbit.cx = c.x; orbit.cz = c.z;
  const dim = Math.max(s.x, s.z), asp = Math.min(1, camera.aspect);
  orbit.baseDist = (dim / (2 * Math.tan(THREE.MathUtils.degToRad(orbit.fov / 2)))) / asp * 1.08 + 1.5;
  orbit.dist = orbit.baseDist;
}
function setMode(m, instant) {
  const from = { pos: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov };
  mode = m; document.body.classList.toggle('top', m === 'top');
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  path = null; ring.visible = false;
  if (m === 'top') { fitOrbit(); orbit.theta = yaw; orbit.phi = 0.9; F.ceil.forEach((c) => (c.visible = false)); }
  tween = instant ? null : { from, t: 0, dur: 0.9 };
}
function flyIn(x, z, faceYaw) {
  const [i, j] = nearestWalkable(x, z) || cellOf(x, z); const [cx, cz] = cellXZ(i, j);
  placeAt(cx, cz, faceYaw); fov = 68; setMode('walk');
}

// ---------- input: pointer (drag look, tap walk, pinch zoom)
const ptrs = new Map(); let pinch = null, dragged = false, downAt = 0;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(F.hits, false)[0];
}
function floorTarget(hit) {
  const p = hit.point.clone();
  const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  if (n.y > 0.6 && p.y < F.FZ + 0.35) return p;
  // clicked a wall or furniture: walk to the floor just in front of it
  const back = ray.ray.direction.clone().setY(0).normalize().multiplyScalar(-0.45);
  return p.add(back);
}
canvas.addEventListener('pointerdown', (e) => {
  if (!F || tween) return;
  canvas.setPointerCapture(e.pointerId); canvas.focus();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  if (ptrs.size === 1) { dragged = false; downAt = performance.now(); }
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), fov, dist: orbit.dist }; dragged = true;
  }
  hideHint();
});
canvas.addEventListener('pointermove', (e) => {
  if (!F) return;
  const p = ptrs.get(e.pointerId);
  if (!p) { if (!touch && mode === 'walk' && !tween) hover(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (Math.hypot(p.x - p.sx, p.y - p.sy) > 7) dragged = true;
  if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()]; const k = pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
    if (mode === 'walk') fov = THREE.MathUtils.clamp(pinch.fov * k, FOV_MIN, FOV_MAX);
    else orbit.dist = THREE.MathUtils.clamp(pinch.dist * k, orbit.baseDist * 0.35, orbit.baseDist * 1.6);
    return;
  }
  if (!dragged || ptrs.size !== 1) return;
  ring.visible = mode === 'walk' && !!path;
  if (mode === 'walk') {
    const k = THREE.MathUtils.degToRad(camera.fov) / canvas.clientHeight;
    yaw += dx * k; pitch = THREE.MathUtils.clamp(pitch + dy * k, -1.3, 1.3);
    if (path) autoTurn = false; endYaw = null;
  } else {
    orbit.theta -= dx * 0.008; orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * 0.006, 0.12, 1.35);
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 0 && !dragged && performance.now() - downAt < 450) tap(e.clientX, e.clientY);
}
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch = null; });
canvas.addEventListener('pointerleave', () => { if (!path) ring.visible = false; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); if (!F) return;
  const k = Math.exp(e.deltaY * 0.0012);
  if (mode === 'walk') fov = THREE.MathUtils.clamp(fov * k, FOV_MIN, FOV_MAX);
  else orbit.dist = THREE.MathUtils.clamp(orbit.dist * k, orbit.baseDist * 0.35, orbit.baseDist * 1.6);
}, { passive: false });
function tap(x, y) {
  const hit = pick(x, y); if (!hit) return;
  if (mode === 'walk') { const t = floorTarget(hit); walkTo(t.x, t.z); }
  else flyIn(hit.point.x, hit.point.z, orbit.theta);
}
let hoverQueued = null;
function hover(x, y) { hoverQueued = [x, y]; }
function doHover() {
  if (!hoverQueued || path) return;
  const [x, y] = hoverQueued; hoverQueued = null;
  const hit = pick(x, y);
  if (!hit) { ring.visible = false; canvas.classList.remove('walkhover'); return; }
  const t = floorTarget(hit), c = nearestWalkable(t.x, t.z, 12);
  if (!c) { ring.visible = false; canvas.classList.remove('walkhover'); return; }
  const [cx, cz] = cellXZ(...c);
  ring.position.set(cx, F.FZ + 0.012, cz); ring.visible = true; canvas.classList.add('walkhover');
}

// ---------- input: keyboard
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (cardRoom) return;
  keys.add(e.key.toLowerCase()); if (e.key.startsWith('Arrow')) e.preventDefault(); hideHint();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

// ---------- input: joystick (phones)
const joy = $('#joy'), knob = joy.querySelector('.knob'); let joyId = null; const joyV = new THREE.Vector2();
joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); hideHint(); e.stopPropagation(); });
joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId !== joyId) return; joyId = null; joyV.set(0, 0); knob.style.transform = ''; };
joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
function joyMove(e) {
  const r = joy.getBoundingClientRect(), R = r.width / 2;
  let x = e.clientX - (r.left + R), y = e.clientY - (r.top + R); const l = Math.hypot(x, y);
  if (l > R * 0.8) { x *= (R * 0.8) / l; y *= (R * 0.8) / l; }
  knob.style.transform = `translate(${x}px, ${y}px)`; joyV.set(x / (R * 0.8), y / (R * 0.8));
}

// ---------- UI buttons
document.querySelectorAll('#flats button').forEach((b) => (b.onclick = () => { if (!F || F.name !== b.dataset.flat) loadFlat(b.dataset.flat); }));
document.querySelectorAll('#modes button').forEach((b) => (b.onclick = () => {
  if (!F || b.dataset.mode === mode || tween) return;
  if (b.dataset.mode === 'top') setMode('top'); else { const c = orbitGround(); flyIn(c.x, c.z, orbit.theta); }
}));
function orbitGround() { return { x: orbit.cx, z: orbit.cz }; }
let hintOn = true;
function hideHint() { if (!hintOn) return; hintOn = false; $('#hint').style.opacity = 0; setTimeout(() => $('#hint').remove(), 600); }
setTimeout(hideHint, 9000);

// ---------- frame loop
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (F && mode === 'top') { const r = orbit.dist / orbit.baseDist; fitOrbit(); orbit.dist = orbit.baseDist * r; }
}
addEventListener('resize', resize);
const clock = new THREE.Clock(), A = pose(), B = pose();
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function tryStep(dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (F.grid.c * 0.5)));
  for (let k = 0; k < n; k++) {
    const sx = dx / n, sz = dz / n;
    if (walkable(pos.x + sx, pos.y + sz)) pos.set(pos.x + sx, pos.y + sz);
    else if (walkable(pos.x + sx, pos.y)) pos.x += sx;
    else if (walkable(pos.x, pos.y + sz)) pos.y += sz;
  }
}
function step(dt) {
  if (mode !== 'walk' || tween) return;
  // keyboard + joystick
  let f = 0, s = 0, turn = 0;
  if (keys.has('w') || keys.has('arrowup')) f += 1;
  if (keys.has('s') || keys.has('arrowdown')) f -= 1;
  if (keys.has('a')) s -= 1;
  if (keys.has('d')) s += 1;
  if (keys.has('arrowleft') || keys.has('q')) turn += 1;
  if (keys.has('arrowright') || keys.has('e')) turn -= 1;
  f -= joyV.y; s += joyV.x * 0.8;
  yaw += turn * 1.6 * dt;
  if (endYaw != null) {
    const dY = angDiff(yaw, endYaw); yaw += dY * Math.min(1, dt * 3); pitch += (endPitch - pitch) * Math.min(1, dt * 3);
    if (Math.abs(dY) < 0.01) endYaw = null;
  }
  if (f || s) {
    path = null; endYaw = null; ring.visible = false;
    const sp = WALK_SPEED * (keys.has('shift') ? 1.7 : 1) * Math.min(1, Math.hypot(f, s));
    const l = Math.hypot(f, s) || 1, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    tryStep(((fx * f) / l + (-fz * s) / l) * sp * dt, ((fz * f) / l + (fx * s) / l) * sp * dt);
  }
  // tap-to-walk glide
  if (path && path.length) {
    const tgt = path[0], dx = tgt.x - pos.x, dz = tgt.y - pos.y, d = Math.hypot(dx, dz);
    let remain = d; for (let i = 1; i < path.length; i++) remain += path[i].distanceTo(path[i - 1]);
    const v = Math.min(WALK_SPEED, 0.35 + remain * 1.8);
    if (autoTurn && remain > 0.25) {
      const want = Math.atan2(-dx, -dz);
      yaw += angDiff(yaw, want) * Math.min(1, dt * 3.5);
      pitch += (-0.06 - pitch) * Math.min(1, dt * 2);
    }
    if (d <= v * dt) { pos.set(tgt.x, tgt.y); path.shift(); }
    else pos.set(pos.x + (dx / d) * v * dt, pos.y + (dz / d) * v * dt);
    if (!path.length) { if (path.faceYaw != null && autoTurn) { endYaw = path.faceYaw; endPitch = -0.08; } path = null; setTimeout(() => { if (!path) ring.visible = false; }, 400); }
  }
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!F) return;
  step(dt);
  if (!touch && mode === 'walk' && !tween) doHover();
  const target = mode === 'walk' ? walkPose(B) : topPose(B);
  if (tween) {
    tween.t += dt / tween.dur; const t = Math.min(1, tween.t), e = t * t * (3 - 2 * t);
    camera.position.lerpVectors(tween.from.pos, target.pos, e);
    camera.quaternion.slerpQuaternions(tween.from.q, target.q, e);
    camera.fov = THREE.MathUtils.lerp(tween.from.fov, target.fov, e);
    if (t >= 1) { tween = null; if (mode === 'walk') F.ceil.forEach((c) => (c.visible = true)); }
  } else {
    camera.position.copy(target.pos); camera.quaternion.copy(target.q); camera.fov = target.fov;
    if (mode === 'walk' && !F.ceil[0]?.visible) F.ceil.forEach((c) => (c.visible = true));
  }
  camera.updateProjectionMatrix();
  // current room chip
  const here = mode === 'walk' ? roomAt(pos.x, pos.y) : '';
  if (here !== lastRoom) {
    lastRoom = here;
    document.querySelectorAll('#rooms button').forEach((b) => b.classList.toggle('here', b.dataset.room === here));
  }
  if (mode === 'top') {
    const w = canvas.clientWidth, h = canvas.clientHeight, v = new THREE.Vector3();
    for (const l of labels) {
      v.copy(l.p).project(camera);
      l.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`; l.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
    }
  }
  renderer.render(scene, camera);
}

resize();
const want = new URLSearchParams(location.search).get('flat');
loadFlat(FLATS.includes(want) ? want : 'home-a').catch((e) => {
  console.error(e); $('#load').innerHTML = '<div>Could not load the home. Please refresh.</div>';
});
requestAnimationFrame(frame);
window.__walk = { pos, camera, get yaw() { return yaw; }, get path() { return path; }, get endYaw() { return endYaw; } };
