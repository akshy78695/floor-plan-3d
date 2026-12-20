/* Your Blender sample homes (Home A, Home B, both 1BHK) on the page.
   The model is one GLB per flat. Walls are cut at a height that follows the camera,
   with dark wall tops, and the flat "builds" from the floor up when it first shows. */
import * as THREE from 'three';

export function createFlat({ renderer, gltf, info, quality = 'high' }) {
  const hi = quality === 'high';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const root = gltf.scene;

  /* centre the flat on the origin, floor at y = 0 */
  const bb = new THREE.Box3().setFromObject(root);
  const c = bb.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -bb.min.y, -c.z);
  const holder = new THREE.Group(); holder.add(root); scene.add(holder);
  const size = bb.getSize(new THREE.Vector3());
  const H = (info && info.H) || 2.8;

  /* cut plane: keeps everything below `clip.constant` */
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), H + 0.5);
  const caps = [];
  const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(o => {
    o.castShadow = true; o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(m => {
      m.clippingPlanes = [clip]; m.clipShadows = true;
      /* Blender marks every material two-sided; the meshes are closed, so one side is enough and stops faces fighting */
      m.side = THREE.FrontSide; m.shadowSide = THREE.FrontSide;
      if (m.transmission > 0 || /glass/i.test(m.name)) { m.transmission = 0; m.transparent = true; m.opacity = 0.14; m.roughness = 0.05; m.color.set(0xeef4f6); m.metalness = 0; m.depthWrite = false; o.castShadow = false; }
      if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) m.emissiveIntensity = Math.min(m.emissiveIntensity, 2);
    });
    /* soft grey tops where the walls are cut: the inside faces, drawn in one flat colour */
    const cap = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: 0xa39a8d, side: THREE.BackSide, clippingPlanes: [clip], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    cap.matrixAutoUpdate = false; o.add(cap); caps.push(cap);
  });

  /* lights */
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xa89a88, 1.1));
  const sun = new THREE.DirectionalLight(0xffe4bf, 3.1);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const ext = Math.max(size.x, size.z) * 0.75 + 1;
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 40 });
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55); fill.position.set(7, 6, -6); scene.add(fill);

  /* base slab and soft ground shadow */
  const slab = new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.5, 0.25, size.z + 0.5), new THREE.MeshStandardMaterial({ color: 0xe5e0d7, roughness: 0.95 }));
  slab.position.y = -0.15; slab.receiveShadow = true; scene.add(slab);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);

  /* rooms from the Blender script, in page coordinates */
  const rooms = Object.entries((info && info.rooms) || {}).map(([name, [x0, y0, x1, y1]]) => ({
    name, size: info.sizes && info.sizes[name],
    x: (x0 + x1) / 2 - c.x, z: -(y0 + y1) / 2 - c.z, w: x1 - x0, d: y1 - y0
  }));
  const living = rooms.find(r => r.name === 'LIVING') || { x: 0, z: 0 };

  let build = 1, cutH = H * 0.7;
  function setBuild(b) { build = b; apply(); }
  function apply() { clip.constant = Math.min(build * (H + 0.5), cutH); slab.scale.setScalar(1); }
  /* lower the walls as the camera comes down into the rooms */
  function update(camPos, target, p, rate = 1) {
    const top = H * 0.7, goal = p < 0.12 ? top : top + (1.3 - top) * Math.min(1, (p - 0.12) / 0.45);
    cutH += (goal - cutH) * rate;
    apply();
  }
  const radius = Math.hypot(size.x, size.z) / 2 + H;
  return { scene, setBuild, update, size, rooms, living, H, radius };
}

/* camera path: p = 0 whole flat from above, p = 1 low over the living room */
export function flatCamera(flat, p, az, aspect) {
  const fov = 30, halfV = fov / 2 * Math.PI / 180, halfW = Math.atan(Math.tan(halfV) * aspect);
  const e = p * p * (3 - 2 * p);
  const span = Math.hypot(flat.size.x, flat.size.z) / 2 + 0.4;
  const R0 = Math.min(48, span * (aspect > 1 ? 1.18 : 0.98) / Math.tan(Math.min(halfW, halfV)));
  const R1 = Math.min(R0, 12) * 0.72;
  const R = R0 + (R1 - R0) * e;
  const el = 1.05 + (0.62 - 1.05) * e;
  const target = new THREE.Vector3(flat.living.x * e, 0.15 + 0.45 * e, flat.living.z * e);
  az += e * 2.3;
  const pos = new THREE.Vector3(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R).add(target);
  return { pos, target, fov };
}
