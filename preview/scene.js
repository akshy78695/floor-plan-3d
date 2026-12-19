/* Live 3D home for the hero: a furnished 1BHK diorama.
   Plain ES module. Used by the website (app.js) and by a test script that renders stills. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- small helpers ---------- */
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function dataTex(size, fn, repeat = [1, 1]) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b] = fn(x / size, y / size);
    const i = (y * size + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/* oak planks: 6 planks across, staggered joints, grain and colour variation */
function woodTexture() {
  const planks = 6;
  return dataTex(512, (u, v) => {
    const p = Math.floor(u * planks);
    const off = hash(p, 3.1);
    const vv = (v + off) % 1;
    const seg = Math.floor(vv * 2);
    const tone = 0.86 + hash(p, seg) * 0.22;
    const grain = noise(u * planks * 3 + p * 9, vv * 28) * 0.5 + noise(u * 80, vv * 4) * 0.5;
    const ring = 0.5 + 0.5 * Math.sin((u * planks * 14 + grain * 6) + p * 3);
    let k = tone * (0.84 + grain * 0.14 + ring * 0.05);
    const edgeU = Math.min(u * planks - p, 1 - (u * planks - p));
    const edgeV = Math.min(vv * 2 - seg, 1 - (vv * 2 - seg));
    if (edgeU < 0.012 || edgeV < 0.004) k *= 0.72;
    return [196 * k, 152 * k, 112 * k];
  }, [3, 3]);
}
/* tiles with grout */
function tileTexture(n, base, grout) {
  return dataTex(512, (u, v) => {
    const tx = Math.floor(u * n), ty = Math.floor(v * n);
    const fx = u * n - tx, fy = v * n - ty;
    const g = fx < 0.025 || fy < 0.025;
    if (g) return grout;
    const k = 0.95 + hash(tx, ty) * 0.08 + (noise(u * 40, v * 40) - 0.5) * 0.04;
    return [base[0] * k, base[1] * k, base[2] * k];
  });
}
/* woven rug with a border */
function rugTexture() {
  return dataTex(256, (u, v) => {
    const border = u < 0.06 || u > 0.94 || v < 0.08 || v > 0.92;
    const inner = u < 0.09 || u > 0.91 || v < 0.11 || v > 0.89;
    const weave = 0.92 + ((Math.floor(u * 128) + Math.floor(v * 128)) % 2) * 0.05 + noise(u * 60, v * 60) * 0.05;
    let c = [214, 206, 192];
    if (border) c = [72, 82, 104]; else if (inner) c = [196, 186, 170];
    return c.map(x => x * weave);
  });
}
/* soft fabric noise */
function fabricTexture(base) {
  return dataTex(128, (u, v) => {
    const k = 0.93 + noise(u * 64, v * 64) * 0.07 + ((Math.floor(u * 64) + Math.floor(v * 64)) % 2) * 0.02;
    return base.map(x => x * k);
  }, [2, 2]);
}

/* ---------- the scene ---------- */
export function createHome(opts) {
  const { renderer, envTexture = null, quality = 'high' } = opts;
  const hi = quality === 'high';
  const scene = new THREE.Scene();

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  if (envTexture) {
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(envTexture).texture;
    pm.dispose();
  }

  /* lights */
  const hemi = new THREE.HemisphereLight(0xfff8ee, 0xb9ad9c, envTexture ? 0.35 : 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe7c7, 3.2);
  sun.position.set(-4, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 32 });
  scene.add(sun);

  /* materials */
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    wall: std({ color: 0xf6f3ee, roughness: 0.92 }),
    wallTop: std({ color: 0x2b2a28, roughness: 0.7 }),
    slab: std({ color: 0xe7e2da, roughness: 0.95 }),
    wood: std({ map: woodTexture(), roughness: 0.55, color: 0xffffff }),
    tileK: std({ map: tileTexture(5, [232, 228, 220], [190, 186, 178]), roughness: 0.35 }),
    tileB: std({ map: tileTexture(8, [208, 214, 216], [170, 176, 178]), roughness: 0.3 }),
    oak: std({ color: 0xb8875a, roughness: 0.5 }),
    oakDark: std({ color: 0x7a5236, roughness: 0.5 }),
    walnut: std({ color: 0x5b3a26, roughness: 0.45 }),
    sofa: std({ map: fabricTexture([132, 146, 168]), roughness: 0.95 }),
    linen: std({ map: fabricTexture([236, 232, 224]), roughness: 1 }),
    duvet: std({ map: fabricTexture([226, 220, 208]), roughness: 1 }),
    throw: std({ map: fabricTexture([176, 112, 78]), roughness: 1 }),
    mustard: std({ map: fabricTexture([214, 168, 74]), roughness: 1 }),
    sage: std({ map: fabricTexture([150, 168, 140]), roughness: 1 }),
    rug: std({ map: rugTexture(), roughness: 1 }),
    marble: std({ color: 0xf2efea, roughness: 0.18, metalness: 0 }),
    quartz: std({ color: 0x3a3b3d, roughness: 0.25 }),
    cabinet: std({ color: 0xe9e5dd, roughness: 0.4 }),
    cabinet2: std({ color: 0x6f7f6a, roughness: 0.45 }),
    metal: std({ color: 0x2a2a2c, roughness: 0.4, metalness: 0.3 }),
    brass: std({ color: 0xc9a160, roughness: 0.35, metalness: 0.4 }),
    steel: std({ color: 0xd4d6d8, roughness: 0.35, metalness: 0.25 }),
    screen: std({ color: 0x070708, roughness: 0.08, metalness: 0.2 }),
    ceramic: std({ color: 0xfbfbfa, roughness: 0.12 }),
    potClay: std({ color: 0xb46a4a, roughness: 0.85 }),
    potWhite: std({ color: 0xeeebe6, roughness: 0.6 }),
    leaf: std({ color: 0x3f6b3c, roughness: 0.6, side: THREE.DoubleSide }),
    leaf2: std({ color: 0x5c8a4c, roughness: 0.6, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdfeef5, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 1.5 }),
    frame: std({ color: 0x2a2a2a, roughness: 0.5, metalness: 0.3 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 3 }),
    shade: std({ color: 0xf1e8da, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.25 }),
    book: [0x8b4a3c, 0x2f4a6b, 0xd8c7a3, 0x3e5c47, 0x1f1f1f].map(c => std({ color: c, roughness: 0.8 }))
  };

  const seg = hi ? 4 : 3;
  const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const rbox = (w, h, d, r, mat) => shadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), mat));
  const box = (w, h, d, mat) => shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  const cyl = (rt, rb, h, mat, s = 24) => shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat));
  const at = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };

  /* base slab and soft ground shadow */
  const base = new THREE.Group(); scene.add(base);
  at(rbox(10.9, 0.34, 7.9, 0.06, M.slab), 0, -0.17, 0, base);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.12 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; ground.receiveShadow = true; scene.add(ground);

  /* floors */
  const plane = (w, d, mat, x, z, y = 0.001) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; base.add(p); return p; };
  plane(10, 7, M.wood, 0, 0);
  plane(3.5, 3, M.tileK, -0.75, 2, 0.004);
  plane(2.5, 3, M.tileB, -3.75, 2, 0.004);

  /* walls with doors and windows. opening: [from, to, sill, head, kind] along the wall */
  const H = 2.5, T = 0.12;
  const walls = new THREE.Group(); scene.add(walls);
  function wall(x1, z1, x2, z2, openings = []) {
    const len = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / len, dz = (z2 - z1) / len;
    const along = (s, w, y, h) => {
      if (w <= 0.001 || h <= 0.001) return;
      const g = new THREE.Group();
      const m = box(w, h, T, M.wall); m.position.y = h / 2; g.add(m);
      const cap = box(w, 0.006, T + 0.002, M.wallTop); cap.position.y = h + 0.003; cap.castShadow = false; g.add(cap);
      g.position.set(x1 + dx * (s + w / 2), y, z1 + dz * (s + w / 2));
      g.rotation.y = -Math.atan2(dz, dx);
      g.userData.h = y + h; walls.add(g);
    };
    let cur = -T / 2; const end = len + T / 2;
    openings.sort((a, b) => a[0] - b[0]).forEach(([a, b, sill, head, kind]) => {
      along(cur, a - cur, 0, H);
      if (sill > 0) along(a, b - a, 0, sill);
      along(a, b - a, head, H - head);
      if (kind === 'win') {
        const w = b - a, h = head - sill, cx = x1 + dx * (a + w / 2), cz = z1 + dz * (a + w / 2), ry = -Math.atan2(dz, dx);
        const g = new THREE.Group(); g.position.set(cx, sill, cz); g.rotation.y = ry; walls.add(g);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), M.glass); glass.position.y = h / 2; g.add(glass);
        const f = 0.04;
        [[w, f, 0, 0], [w, f, 0, h], [f, h, -w / 2, h / 2], [f, h, w / 2, h / 2], [f * 0.7, h, 0, h / 2]].forEach(([fw, fh, fx, fy], i) => {
          const fr = box(fw, fh, 0.06, M.frame); fr.position.set(fx, i < 2 ? fy : fy, 0); if (i < 2) fr.position.y = fy; g.add(fr);
        });
        const sillM = box(w + 0.1, 0.03, T + 0.08, M.marble); sillM.position.y = 0.015; g.add(sillM);
        g.userData.h = head; g.userData.win = true;
      }
      cur = b;
    });
    along(cur, end - cur, 0, H);
  }
  /* outer */
  wall(-5, -3.5, 5, -3.5, [[1, 3, 0.9, 2.2, 'win'], [5.6, 8.8, 0.45, 2.25, 'win']]);
  wall(-5, 3.5, 5, 3.5, [[3.6, 5.0, 0.9, 2.1, 'win'], [8.3, 9.3, 0, 2.15, 'door']]);
  wall(-5, -3.5, -5, 3.5, [[1.2, 2.8, 0.9, 2.2, 'win']]);
  wall(5, -3.5, 5, 3.5, [[4.6, 6.2, 0.9, 2.2, 'win']]);
  /* inner */
  wall(-1, -3.5, -1, 0.5, [[2.2, 3.1, 0, 2.15, 'door']]);
  wall(-5, 0.5, 1, 0.5, [[0.7, 1.5, 0, 2.15, 'door'], [4.2, 5.4, 0, 2.15, 'open']]);
  wall(-2.5, 0.5, -2.5, 3.5);
  wall(1, 0.5, 1, 3.5, [[0.5, 2.1, 0, 2.15, 'open']]);

  /* door leaves (open) */
  const door = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; walls.add(g); const d = box(0.85, 2.1, 0.04, M.oak); d.position.set(0.425, 1.05, 0); g.add(d); const h = cyl(0.015, 0.015, 0.12, M.brass, 8); h.rotation.z = Math.PI / 2; h.position.set(0.75, 1.0, 0.04); g.add(h); g.userData.h = 2.1; return g; };

  /* ---------- furniture (each item grows in on its own) ---------- */
  const items = [];
  const item = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); items.push(g); return g; };

  /* living: L sofa */
  let g = item(2.1, -2.75);
  at(rbox(2.8, 0.42, 0.95, 0.06, M.sofa), 0, 0.27, 0, g);
  [-0.9, 0, 0.9].forEach(x => at(rbox(0.88, 0.16, 0.8, 0.07, M.sofa), x, 0.55, 0.06, g));
  [-0.9, 0, 0.9].forEach(x => { const c = at(rbox(0.86, 0.46, 0.22, 0.09, M.sofa), x, 0.78, -0.33, g); c.rotation.x = -0.12; });
  at(rbox(0.18, 0.62, 0.95, 0.07, M.sofa), -1.49, 0.37, 0, g); at(rbox(0.18, 0.62, 0.95, 0.07, M.sofa), 1.49, 0.37, 0, g);
  [-1.3, 1.3].forEach(x => [-0.4, 0.4].forEach(z => at(cyl(0.025, 0.02, 0.08, M.walnut, 10), x, 0.04, z, g)));
  { const p = at(rbox(0.42, 0.42, 0.13, 0.06, M.mustard), -1.05, 0.78, -0.12, g); p.rotation.set(-0.25, 0.3, 0.08); }
  { const p = at(rbox(0.4, 0.4, 0.13, 0.06, M.sage), 1.05, 0.77, -0.12, g); p.rotation.set(-0.25, -0.35, -0.06); }
  { const t = at(rbox(0.5, 0.05, 0.9, 0.02, M.throw), 1.15, 0.64, 0.1, g); t.rotation.z = 0.05; }
  /* armchair */
  g = item(4.25, -1.25, -Math.PI / 2 + 0.35);
  at(rbox(0.85, 0.36, 0.8, 0.06, M.linen), 0, 0.3, 0, g); at(rbox(0.85, 0.5, 0.16, 0.07, M.linen), 0, 0.68, -0.33, g);
  at(rbox(0.12, 0.3, 0.8, 0.05, M.linen), -0.4, 0.55, 0, g); at(rbox(0.12, 0.3, 0.8, 0.05, M.linen), 0.4, 0.55, 0, g);
  [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]].forEach(([x, z]) => at(cyl(0.02, 0.015, 0.14, M.walnut, 8), x, 0.07, z, g));
  /* rug + round coffee table */
  g = item(2.1, -1.45);
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.9), M.rug); r.rotation.x = -Math.PI / 2; r.position.y = 0.006; r.receiveShadow = true; g.add(r); }
  at(cyl(0.5, 0.5, 0.04, M.marble, 48), -0.15, 0.4, 0, g);
  at(cyl(0.06, 0.12, 0.38, M.metal, 24), -0.15, 0.19, 0, g);
  at(cyl(0.22, 0.24, 0.02, M.metal, 32), -0.15, 0.01, 0, g);
  { const v = at(cyl(0.05, 0.07, 0.2, M.potWhite, 20), 0.05, 0.52, 0.1, g); }
  { const b1 = at(box(0.28, 0.04, 0.2, M.book[1]), -0.3, 0.44, -0.12, g); b1.rotation.y = 0.3; const b2 = at(box(0.24, 0.035, 0.18, M.book[2]), -0.3, 0.478, -0.12, g); b2.rotation.y = 0.15; }
  /* TV wall unit */
  g = item(2.1, 0.33, Math.PI);
  at(rbox(2.4, 0.42, 0.42, 0.02, M.oak), 0, 0.32, 0, g);
  [-0.8, 0, 0.8].forEach(x => at(box(0.76, 0.36, 0.005, M.oakDark), x, 0.32, 0.211, g));
  [-1.1, 1.1].forEach(x => at(cyl(0.02, 0.015, 0.11, M.metal, 8), x, 0.055, 0, g));
  at(box(1.55, 0.88, 0.035, M.screen), 0, 1.25, -0.12, g);
  at(box(0.6, 0.06, 0.12, M.metal), 0, 0.56, 0.05, g);
  { const pl = item(3.6, 0.15); plant(pl, 0.9); }
  /* floor lamp */
  g = item(0.35, -3.0);
  at(cyl(0.16, 0.18, 0.02, M.metal, 24), 0, 0.01, 0, g); at(cyl(0.012, 0.012, 1.55, M.metal, 8), 0, 0.78, 0, g);
  { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 32, 1, true), M.shade); s.position.y = 1.62; g.add(s); at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.bulb), 0, 1.56, 0, g); }
  const lampLight = new THREE.PointLight(0xffd29a, hi ? 3 : 2, 4.5, 2); lampLight.position.set(0.35, 1.5, -3.0); scene.add(lampLight);
  /* plant by the window */
  { const pl = item(4.4, -3.05); plant(pl, 1.25); }

  /* dining */
  g = item(3.0, 2.1);
  at(cyl(0.6, 0.6, 0.045, M.oak, 48), 0, 0.75, 0, g);
  at(cyl(0.05, 0.05, 0.72, M.oakDark, 16), 0, 0.37, 0, g);
  at(cyl(0.3, 0.32, 0.03, M.oakDark, 32), 0, 0.015, 0, g);
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(a => {
    const c = new THREE.Group(); c.position.set(Math.sin(a) * 0.82, 0, Math.cos(a) * 0.82); c.rotation.y = a + Math.PI; g.add(c);
    at(rbox(0.44, 0.05, 0.42, 0.02, M.oak), 0, 0.46, 0, c);
    const back = at(rbox(0.42, 0.28, 0.04, 0.02, M.oak), 0, 0.72, -0.2, c); back.rotation.x = -0.1;
    at(rbox(0.38, 0.04, 0.36, 0.02, M.linen), 0, 0.5, 0.01, c);
    [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(([x, z]) => at(cyl(0.017, 0.013, 0.44, M.oakDark, 8), x, 0.22, z, c));
  });
  { const vase = at(cyl(0.06, 0.05, 0.18, M.potClay, 20), 0.1, 0.86, -0.05, g); const fl = at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), M.leaf2), 0.1, 1.0, -0.05, g); fl.castShadow = true; }
  /* pendant over dining */
  g = item(3.0, 2.1);
  at(cyl(0.004, 0.004, 0.9, M.metal, 6), 0, 2.05, 0, g);
  { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.brass); s.position.y = 1.6; s.rotation.x = 0; g.add(s); s.castShadow = true; at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), M.bulb), 0, 1.58, 0, g); }
  const pendant = new THREE.PointLight(0xffd29a, hi ? 4 : 3, 4, 2); pendant.position.set(3.0, 1.45, 2.1); scene.add(pendant);
  /* sideboard */
  g = item(4.72, 2.1, -Math.PI / 2);
  at(rbox(1.5, 0.75, 0.42, 0.02, M.walnut), 0, 0.42, 0, g);
  [-0.37, 0.37].forEach(x => at(box(0.7, 0.62, 0.005, M.oakDark), x, 0.44, 0.211, g));
  [-0.55, -0.45, -0.38].forEach((x, i) => at(box(0.05, 0.28 - i * 0.03, 0.2, M.book[i]), x, 0.94 - i * 0.015, 0, g));
  at(cyl(0.08, 0.06, 0.24, M.ceramic, 20), 0.45, 0.92, 0, g);

  /* kitchen */
  g = item(-0.75, 3.13);
  for (let i = 0; i < 5; i++) { at(box(0.62, 0.78, 0.58, i % 2 ? M.cabinet2 : M.cabinet2), -1.32 + i * 0.66, 0.45, 0, g); at(box(0.16, 0.012, 0.012, M.brass), -1.32 + i * 0.66, 0.78, 0.295, g); }
  at(box(3.38, 0.08, 0.06, M.metal), 0, 0.04, 0.02, g);
  at(box(3.38, 0.04, 0.64, M.quartz), 0, 0.86, 0, g);
  at(box(0.56, 0.02, 0.4, M.steel), -0.55, 0.875, 0, g);
  { const tap = at(cyl(0.012, 0.012, 0.3, M.steel, 8), -0.55, 1.03, -0.2, g); const sp = at(cyl(0.01, 0.01, 0.18, M.steel, 8), -0.55, 1.17, -0.12, g); sp.rotation.x = Math.PI / 2; }
  at(box(0.6, 0.01, 0.5, M.screen), 0.75, 0.885, 0, g);
  [[0.62, -0.1], [0.88, -0.1], [0.62, 0.12], [0.88, 0.12]].forEach(([x, z]) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.006, 6, 24), M.steel); r.rotation.x = Math.PI / 2; r.position.set(x, 0.892, z); g.add(r); });
  { const pot = at(cyl(0.11, 0.1, 0.12, M.steel, 20), 0.75, 0.95, -0.1, g); }
  { const pl = new THREE.Group(); pl.position.set(-1.45, 0.88, -0.05); g.add(pl); plant(pl, 0.35, true); }
  /* fridge */
  g = item(-2.1, 0.9, Math.PI / 2);
  at(rbox(0.68, 1.85, 0.66, 0.03, M.steel), 0, 0.925, 0, g);
  at(box(0.02, 0.5, 0.03, M.metal), -0.2, 1.3, 0.34, g); at(box(0.02, 0.3, 0.03, M.metal), -0.2, 0.55, 0.34, g);
  at(box(0.66, 0.006, 0.01, M.metal), 0, 0.85, 0.333, g);

  /* bedroom */
  g = item(-3.0, -2.35);
  at(rbox(1.9, 0.32, 2.05, 0.05, M.linen), 0, 0.2, 0.08, g);
  at(rbox(2.05, 1.05, 0.14, 0.06, M.linen), 0, 0.6, -0.98, g);
  at(rbox(1.82, 0.22, 1.95, 0.08, M.duvet), 0, 0.46, 0.1, g);
  { const d = at(rbox(1.86, 0.08, 1.35, 0.04, M.duvet), 0, 0.59, 0.4, g); }
  { const t = at(rbox(1.9, 0.07, 0.45, 0.03, M.throw), 0, 0.64, 0.78, g); }
  [-0.45, 0.45].forEach(x => { const p = at(rbox(0.7, 0.16, 0.42, 0.08, M.linen), x, 0.67, -0.65, g); p.rotation.x = -0.35; });
  [-1.25, 1.25].forEach(x => {
    at(rbox(0.48, 0.5, 0.4, 0.02, M.oak), x, 0.25, -0.75, g);
    at(cyl(0.07, 0.09, 0.08, M.ceramic, 20), x, 0.54, -0.8, g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.18, 24, 1, true), M.shade); sh.position.set(x, 0.72, -0.8); g.add(sh);
  });
  const bedLight = new THREE.PointLight(0xffd29a, hi ? 1.2 : 0.8, 2.5, 2); bedLight.position.set(-1.75, 0.75, -3.15); scene.add(bedLight);
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4), M.rug); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.006, 1.35); r.receiveShadow = true; g.add(r); }
  /* wardrobe */
  g = item(-1.85, 0.26, Math.PI);
  at(rbox(1.4, 0.8, 0.45, 0.015, M.oak), 0, 0.46, 0, g);
  [0.16, 0.42, 0.68].forEach(y => at(box(1.32, 0.005, 0.005, M.oakDark), 0, y, 0.226, g));
  [-0.55, 0.55].forEach(x => at(cyl(0.02, 0.015, 0.06, M.walnut, 8), x, 0.03, 0, g));
  at(cyl(0.09, 0.07, 0.22, M.ceramic, 20), -0.4, 0.97, 0, g);
  { const f = at(box(0.5, 0.36, 0.02, M.frame), 0.25, 1.1, -0.18, g); f.rotation.x = -0.12; const art = at(box(0.42, 0.28, 0.005, M.mustard), 0.25, 1.1, -0.165, g); art.rotation.x = -0.12; }
  /* desk corner */
  g = item(-4.55, -0.6, Math.PI / 2);
  at(rbox(1.1, 0.04, 0.55, 0.01, M.oak), 0, 0.74, 0, g);
  [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]].forEach(([x, z]) => at(cyl(0.015, 0.015, 0.72, M.metal, 8), x, 0.36, z, g));
  at(box(0.36, 0.02, 0.26, M.metal), 0.1, 0.77, 0, g);
  { const s = at(box(0.36, 0.24, 0.01, M.screen), 0.1, 0.89, -0.13, g); s.rotation.x = -0.25; }
  { const pl = item(-4.6, -1.65); plant(pl, 0.8); }

  /* bathroom */
  g = item(-3.75, 3.05);
  at(rbox(0.9, 0.5, 0.48, 0.02, M.walnut), 0, 0.55, 0, g);
  at(rbox(0.94, 0.04, 0.5, 0.01, M.marble), 0, 0.82, 0, g);
  { const basin = at(cyl(0.2, 0.16, 0.12, M.ceramic, 32), 0, 0.9, 0, g); }
  at(cyl(0.01, 0.01, 0.2, M.brass, 8), 0, 1.0, -0.2, g);
  at(rbox(0.7, 0.85, 0.02, 0.02, M.glass), 0, 1.55, -0.23, g);
  g = item(-4.6, 1.75, Math.PI / 2);
  at(rbox(0.38, 0.4, 0.55, 0.12, M.ceramic), 0, 0.2, 0, g); at(rbox(0.38, 0.35, 0.16, 0.04, M.ceramic), 0, 0.55, -0.24, g);
  g = item(-2.95, 1.25);
  { const sg = at(box(0.012, 2.0, 1.2, M.glass), -0.35, 1.0, 0.2, g); at(box(0.9, 0.04, 1.1, M.ceramic), 0, 0.02, 0.2, g); at(cyl(0.12, 0.12, 0.01, M.steel, 20), 0, 2.1, 0.2, g); }

  /* plants: pot + soft clusters of leaves */
  function plant(gp, h, small) {
    const pot = cyl(small ? 0.07 : 0.17, small ? 0.06 : 0.13, small ? 0.1 : 0.32, small ? M.potWhite : M.potClay, 20);
    pot.position.y = small ? 0.05 : 0.16; gp.add(pot);
    const n = small ? 9 : 26, top = small ? 0.1 : 0.32;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = rnd() * (small ? 0.08 : 0.32), y = top + (0.25 + rnd() * 0.75) * h * (small ? 0.4 : 0.85);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), rnd() > 0.5 ? M.leaf : M.leaf2);
      const s = small ? 0.05 : 0.11 + rnd() * 0.07;
      leaf.scale.set(s * 0.45, s * 0.08, s * 1.6);
      leaf.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      leaf.rotation.set(-0.5 + rnd() * 0.6, -a + Math.PI / 2, (rnd() - 0.5) * 0.6);
      leaf.castShadow = true; gp.add(leaf);
      if (!small && i % 3 === 0) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, y - top, 5), M.leaf); st.position.set(Math.cos(a) * r * 0.5, top + (y - top) / 2, Math.sin(a) * r * 0.5); gp.add(st); }
    }
  }

  /* start hidden; the page animates walls and furniture in */
  walls.children.forEach(w => { w.userData.base = w.position.y; w.userData.cut = 1; w.updateMatrixWorld(); w.userData.c = new THREE.Vector3().setFromMatrixPosition(w.matrixWorld); });
  const state = { build: 1, furnish: 1 };
  const e = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function applyWalls() {
    walls.children.forEach((w, i) => { const k = e(state.build * 1.25 - (i % 9) * 0.02) * w.userData.cut; w.scale.y = Math.max(0.002, k); w.position.y = w.userData.base * k; });
  }
  /* lower the walls that stand between the camera and what it looks at */
  const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
  function cutaway(camPos, target, rate = 1) {
    dir.set(camPos.x - target.x, 0, camPos.z - target.z); const dist = dir.length(); dir.normalize();
    walls.children.forEach(w => {
      tmp.copy(w.userData.c).sub(target); tmp.y = 0;
      const along = tmp.dot(dir), side = Math.abs(tmp.x * dir.z - tmp.z * dir.x);
      const block = along > 0.05 && along < dist && side < 3.4 + along * 0.35;
      const goal = block ? 0.16 : 1;
      w.userData.cut += (goal - w.userData.cut) * rate;
    });
    applyWalls();
  }
  function setBuild(b, f) {
    state.build = b; state.furnish = f;
    applyWalls();
    items.forEach((it, i) => {
      const k = e(f * 1.6 - i * 0.025);
      it.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * k)); it.visible = k > 0.01;
      it.position.y = (1 - k) * 0.6;
    });
    [lampLight, pendant, bedLight].forEach(l => { l.visible = f > 0.6; });
  }

  return { scene, sun, setBuild, cutaway, items, walls };
}

/* camera path: p = 0 is the whole home from above, p = 1 is close inside the living room */
export function cameraFor(p, az, aspect) {
  const fov = 30, halfV = fov / 2 * Math.PI / 180, halfW = Math.atan(Math.tan(halfV) * aspect);
  const e = p * p * (3 - 2 * p);
  const R0 = Math.min(44, (aspect > 1 ? 7.4 : 6.9) / Math.tan(Math.min(halfW, halfV)));
  const R = R0 + (Math.min(R0, 13) * 0.6 - R0) * e;
  const el = 0.98 + (0.55 - 0.98) * e;
  const target = new THREE.Vector3(0 + 2.0 * e, 0.2 + 0.45 * e, 0.25 - 2.15 * e);
  const pos = new THREE.Vector3(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R).add(target);
  return { pos, target, fov };
}
