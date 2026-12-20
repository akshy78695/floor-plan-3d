// Photo-like 3D test: one room as a Gaussian splat (Spark renderer on three.js).
// Splat is in Blender coordinates (Z up, metres); three.js is Y up: (x, y, z)blender -> (x, z, -y)three.
import * as THREE from 'three';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) ? parseFloat(q.get(k)) : d);
const EYE = num('z', 1.55);
const BOX = { x0: 1.0, x1: 3.9, y0: 0.5, y1: 3.15 };   // area the capture views covered (Blender x, y)
const SPEED = 1.2;

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: q.has('shot') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);
const camera = new THREE.PerspectiveCamera(num('fov', 70), 1, 0.05, 60);
camera.rotation.order = 'YXZ';
const spark = new SparkRenderer({ renderer });
scene.add(spark);

let px = num('x', 3.45), py = num('y', 3.0);               // Blender floor position
let yaw = THREE.MathUtils.degToRad(num('yaw', 132)), pitch = THREE.MathUtils.degToRad(num('pitch', -8));
function place() {
  camera.position.set(px, EYE, -py);
  camera.rotation.set(pitch, yaw, 0);
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize(); place();

const bar = document.querySelector('#bar i'), msg = document.getElementById('msg');
const t0 = performance.now();
const room = new SplatMesh({
  url: q.get('file') || './living.spz',
  onProgress: (e) => { if (e.lengthComputable) bar.style.width = (100 * e.loaded / e.total).toFixed(0) + '%'; },
});
room.rotation.x = -Math.PI / 2;   // Z-up -> Y-up
scene.add(room);
room.initialized.then(() => {
  document.getElementById('load').classList.add('gone');
  window.__ready = { ms: Math.round(performance.now() - t0), splats: room.numSplats };
  document.getElementById('stats').textContent = (room.numSplats / 1000).toFixed(0) + 'k splats';
}).catch((e) => { msg.textContent = 'This phone could not open the 3D room.'; console.error(e); });

// ---- controls: drag to look, stick / keys to move ----
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (e.target === canvas) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = 0.0045 * (camera.fov / 70);
  yaw += (e.clientX - drag.x) * k; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * k, -1.2, 1.2);
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => { camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, 35, 85); camera.updateProjectionMatrix(); }, { passive: true });

if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
const joy = document.getElementById('joy'), knob = joy.querySelector('.knob');
let jv = { x: 0, y: 0 }, jid = null;
function joyMove(e) {
  const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), R = r.width / 2;
  if (m > R) { dx *= R / m; dy *= R / m; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`; jv = { x: dx / R, y: dy / R };
}
joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(jid); joyMove(e); e.stopPropagation(); });
joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId === jid) { jid = null; jv = { x: 0, y: 0 }; knob.style.transform = ''; } };
joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
const keys = new Set();
addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

let last = performance.now(), frames = 0, fpsT = last;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let f = -jv.y, s = jv.x;
  if (keys.has('w') || keys.has('arrowup')) f += 1;
  if (keys.has('s') || keys.has('arrowdown')) f -= 1;
  if (keys.has('a')) s -= 1;
  if (keys.has('d')) s += 1;
  if (keys.has('arrowleft')) yaw += 1.6 * dt;
  if (keys.has('arrowright')) yaw -= 1.6 * dt;
  if (f || s) {
    // three: forward = (-sin yaw, 0, -cos yaw); Blender (x, y) = (three x, -three z)
    const fx = -Math.sin(yaw), fy = Math.cos(yaw), sx = Math.cos(yaw), sy = Math.sin(yaw);
    const m = Math.min(1, Math.hypot(f, s)) * SPEED * dt / Math.max(1, Math.hypot(f, s));
    px = THREE.MathUtils.clamp(px + (fx * f + sx * s) * m, BOX.x0, BOX.x1);
    py = THREE.MathUtils.clamp(py + (fy * f + sy * s) * m, BOX.y0, BOX.y1);
  }
  place();
  renderer.render(scene, camera);
  frames++; if (now - fpsT > 1000) { window.__fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
