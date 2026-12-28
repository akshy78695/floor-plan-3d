/* ===== Settings: change these before going live ===== */
const CONFIG = {
  name: "Dwellwalk",            // business name shown on the site
  backend: "",                   // Google Apps Script web app URL (ends with /exec). Empty = orders closed.
  whatsapp: "",                  // WhatsApp number with country code, digits only, e.g. "919876543210"
  doneText: "We'll confirm your price with you before we start.",
  maxVideoMB: 35,
  maxFileMB: 25
};
/* ==================================================== */

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PREVIEW = !!window.claude || /\/preview\//.test(location.pathname);

/* ---------- names and WhatsApp ---------- */
document.title = CONFIG.name + " | Floor plan to 3D walkthrough";
$("brandName").textContent = CONFIG.name;
$("footName").textContent = `© ${new Date().getFullYear()} ${CONFIG.name}`;
if (CONFIG.whatsapp) {
  const link = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hi, I'd like a 3D walkthrough of my floor plan.")}`;
  $("waBtn").href = link; $("waBtn").hidden = false;
  $("footContact").innerHTML = ` · WhatsApp <a href="${link}" target="_blank" rel="noopener">+${esc(CONFIG.whatsapp)}</a>`;
}

/* ---------- form ---------- */
const ROLES = ["Broker", "Builder", "Home buyer"];
const TYPES = {
  "1RK": { bed: 0, hall: 1, kitchen: 1, bath: 1, balcony: 0 },
  "1BHK": { bed: 1, hall: 1, kitchen: 1, bath: 1, balcony: 0 },
  "2BHK": { bed: 2, hall: 1, kitchen: 1, bath: 2, balcony: 1 },
  "3BHK": { bed: 3, hall: 1, kitchen: 1, bath: 3, balcony: 1 },
  "4BHK+": { bed: 4, hall: 1, kitchen: 1, bath: 4, balcony: 2 }
};
const KINDS = [["bed", "Bedroom"], ["hall", "Hall"], ["kitchen", "Kitchen"], ["bath", "Bathroom"], ["balcony", "Balcony"]];
let S = { name: "", phone: "", role: "", type: "1BHK", plansizes: "", sizes: {}, notes: "" };
const F = { plan: [], rooms: {} };

function chipGroup(el, name, items, getVal, onPick) {
  el.innerHTML = items.map((t, i) => `<label><input type="radio" name="${name}" id="${name}-${i}" value="${esc(t)}"><span>${esc(t)}</span></label>`).join("");
  el.querySelectorAll("input").forEach(inp => { inp.checked = getVal() === inp.value; inp.addEventListener("change", () => onPick(inp.value)); });
}
function roomList() {
  const c = TYPES[S.type], out = [];
  for (const [k, one] of KINDS) { const n = c[k] || 0; for (let i = 1; i <= n; i++) out.push({ key: `${k}-${i}`, name: n > 1 ? `${one} ${i}` : one }); }
  return out;
}
const mb = b => b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
const fileItems = (arr, where) => arr.map((f, i) => `<li><span>${esc(f.name)}</span><em>${mb(f.size)}</em><button type="button" aria-label="Remove ${esc(f.name)}" data-rm="${where}" data-i="${i}">×</button></li>`).join("");

function drawRooms() {
  const need = S.plansizes === "No";
  $("moreSum").textContent = need ? "Room sizes (needed) and photos" : "Room sizes and photos (optional)";
  if (need) $("more").open = true;
  $("rooms").innerHTML = roomList().map(r => {
    const sz = S.sizes[r.key] || { l: "", w: "" };
    const fr = F.rooms[r.key] || { photos: [], video: null };
    return `<div class="room" id="w-room-${r.key}"><h3>${esc(r.name)}</h3>
      <div class="size"><input type="number" inputmode="decimal" min="1" max="99" step="0.5" id="l-${r.key}" data-sz="${r.key}" data-p="l" value="${esc(sz.l)}" placeholder="10" aria-label="${esc(r.name)} length in feet">×<input type="number" inputmode="decimal" min="1" max="99" step="0.5" id="w-${r.key}" data-sz="${r.key}" data-p="w" value="${esc(sz.w)}" placeholder="12" aria-label="${esc(r.name)} width in feet">ft</div>
      <p class="err">Please add this room's size.</p>
      <label class="add">+ Photos<input type="file" accept="image/*" multiple data-room="${r.key}" data-kind="photos" aria-label="Add photos of ${esc(r.name)}"></label><label class="add">+ Video<input type="file" accept="video/*" data-room="${r.key}" data-kind="video" aria-label="Add a video of ${esc(r.name)}"></label>
      <ul class="files">${fileItems(fr.photos.concat(fr.video ? [fr.video] : []), "room:" + r.key)}</ul></div>`;
  }).join("") + `<p class="note">Keep each video under ${CONFIG.maxVideoMB} MB, about 20 seconds.</p>`;
}
const drawPlan = () => { $("planList").innerHTML = fileItems(F.plan, "plan"); };
function drawAll() {
  ["name", "phone", "notes"].forEach(id => { $(id).value = S[id] || ""; });
  chipGroup($("roleChips"), "role", ROLES, () => S.role, v => { S.role = v; });
  chipGroup($("typeChips"), "htype", Object.keys(TYPES), () => S.type, v => { S.type = v; drawRooms(); });
  chipGroup($("sizeChips"), "plansizes", ["Yes", "No"], () => S.plansizes, v => { S.plansizes = v; $("w-sizes").classList.remove("bad"); drawRooms(); });
  drawRooms(); drawPlan();
}
const setErr = (id, on) => { const el = $(id); if (el) el.classList.toggle("bad", !!on); };
function showFormErr(t) { const e = $("formErr"); e.textContent = t; e.style.display = t ? "block" : "none"; }
function addFiles(list, files, kind) {
  const tooBig = [];
  for (const f of files) {
    const lim = (kind === "video" ? CONFIG.maxVideoMB : CONFIG.maxFileMB) * 1048576;
    if (!f.type.startsWith("image/") && f.size > lim) { tooBig.push(f.name); continue; }
    list.push(f);
  }
  showFormErr(!tooBig.length ? "" : kind === "video"
    ? `This video is too big (over ${CONFIG.maxVideoMB} MB): ${tooBig.join(", ")}. Please send a shorter clip, or send it on WhatsApp after this form.`
    : `This file is too big (over ${CONFIG.maxFileMB} MB): ${tooBig.join(", ")}.`);
}
function bindForm() {
  const form = $("form");
  form.addEventListener("input", e => {
    const t = e.target;
    if (["name", "phone", "notes"].includes(t.id)) { S[t.id] = t.value; setErr("w-" + t.id, false); }
    if (t.dataset.sz) { const k = t.dataset.sz; S.sizes[k] = S.sizes[k] || { l: "", w: "" }; S.sizes[k][t.dataset.p] = t.value; setErr("w-room-" + k, false); }
  });
  form.addEventListener("click", e => {
    const b = e.target.closest("button[data-rm]"); if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.rm === "plan") { F.plan.splice(i, 1); drawPlan(); }
    else { const fr = F.rooms[b.dataset.rm.slice(5)]; if (i < fr.photos.length) fr.photos.splice(i, 1); else fr.video = null; drawRooms(); }
  });
  form.addEventListener("change", e => {
    const t = e.target;
    if (t.id === "planFile") { addFiles(F.plan, t.files, "plan"); t.value = ""; drawPlan(); setErr("w-plan", false); }
    if (t.dataset.room) {
      const key = t.dataset.room; F.rooms[key] = F.rooms[key] || { photos: [], video: null };
      if (t.dataset.kind === "photos") addFiles(F.rooms[key].photos, t.files, "photos");
      else { const tmp = []; addFiles(tmp, t.files, "video"); if (tmp[0]) F.rooms[key].video = tmp[0]; }
      t.value = ""; drawRooms();
    }
  });
  const drop = $("planDrop");
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { addFiles(F.plan, e.dataTransfer.files, "plan"); drawPlan(); setErr("w-plan", false); });
  form.addEventListener("submit", e => { e.preventDefault(); if (validate()) send(); });
  $("again").addEventListener("click", () => {
    S = { name: S.name, phone: S.phone, role: S.role, type: "1BHK", plansizes: "", sizes: {}, notes: "" };
    F.plan = []; F.rooms = {};
    $("formBody").hidden = false; $("done").classList.remove("on"); $("sendBtn").disabled = false; $("prog").classList.remove("on");
    drawAll();
  });
}
function phoneDigits(p) { let d = String(p).replace(/\D/g, ""); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return d; }
function validate() {
  const bad = [];
  if (!S.name.trim()) bad.push("w-name");
  if (!/^[6-9]\d{9}$/.test(phoneDigits(S.phone))) bad.push("w-phone");
  if (!F.plan.length) bad.push("w-plan");
  if (!S.plansizes) bad.push("w-sizes");
  if (S.plansizes === "No") for (const r of roomList()) { const s = S.sizes[r.key] || {}; if (!(Number(s.l) > 0 && Number(s.w) > 0)) bad.push("w-room-" + r.key); }
  ["w-name", "w-phone", "w-plan", "w-sizes"].forEach(id => setErr(id, bad.includes(id)));
  roomList().forEach(r => setErr("w-room-" + r.key, bad.includes("w-room-" + r.key)));
  if (bad.length) {
    if (bad.some(b => b.startsWith("w-room"))) $("more").open = true;
    const el = $(bad[0]); el.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
    const f = el.querySelector("input"); if (f && f.type !== "file") f.focus({ preventScroll: true });
    showFormErr("Please fill in the marked parts."); return false;
  }
  showFormErr(""); return true;
}
function orderId() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  const r = Array.from(crypto.getRandomValues(new Uint8Array(4)), x => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
  return `FP-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${r}`;
}
async function shrink(file, maxSide, q) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (s === 1 && file.size < 2.5 * 1048576) return file;
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", q));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (e) { return file; }
}
const toB64 = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
function post(body, onProg) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open("POST", CONFIG.backend);
    x.setRequestHeader("Content-Type", "text/plain;charset=utf-8");
    x.upload.onprogress = e => { if (e.lengthComputable && onProg) onProg(e.loaded / e.total); };
    x.onload = () => { try { const j = JSON.parse(x.responseText); j.ok ? res(j) : rej(new Error(j.error || "Upload failed")); } catch (e) { rej(new Error("The server didn't answer properly.")); } };
    x.onerror = () => rej(new Error("No internet connection, or the server is busy."));
    x.timeout = 300000; x.ontimeout = () => rej(new Error("The upload took too long."));
    x.send(JSON.stringify(body));
  });
}
function summary() {
  const rooms = roomList().map(r => { const s = S.sizes[r.key] || {}; const fr = F.rooms[r.key] || { photos: [], video: null }; return { name: r.name, size: (s.l && s.w) ? `${s.l} x ${s.w} ft` : "", photos: fr.photos.length, video: !!fr.video }; });
  return { name: S.name.trim(), phone: phoneDigits(S.phone), email: "", city: "", role: S.role, homeType: S.type, counts: TYPES[S.type], planShowsSizes: S.plansizes, rooms, styles: [], notes: S.notes.trim() };
}
async function send() {
  const id = orderId(), jobs = [];
  F.plan.forEach((f, i) => jobs.push({ f, label: `Floor plan ${i + 1}`, side: 3000, q: .92 }));
  for (const r of roomList()) { const fr = F.rooms[r.key]; if (!fr) continue; fr.photos.forEach((f, i) => jobs.push({ f, label: `${r.name} photo ${i + 1}`, side: 2000, q: .85 })); if (fr.video) jobs.push({ f: fr.video, label: `${r.name} video` }); }
  const total = jobs.length + 2; let step = 0;
  const bar = p => { $("barFill").style.width = Math.round(((step + p) / total) * 100) + "%"; };
  const say = t => { $("progText").textContent = t; };
  $("sendBtn").disabled = true; $("prog").classList.add("on"); showFormErr(""); bar(0);
  if (!CONFIG.backend) {
    for (step = 0; step < total; step++) { say(step < jobs.length ? `Sending file ${step + 1} of ${jobs.length}…` : "Finishing…"); bar(0); await new Promise(r => setTimeout(r, 300)); }
    return finish(id, true);
  }
  try {
    say("Starting…");
    await post({ action: "start", order: id, details: summary() }); step++; bar(0);
    for (let i = 0; i < jobs.length; i++) {
      const j = jobs[i]; say(`Sending file ${i + 1} of ${jobs.length}: ${j.label}`);
      const file = j.side ? await shrink(j.f, j.side, j.q) : j.f;
      await post({ action: "file", order: id, label: j.label, name: file.name, mime: file.type || "application/octet-stream", data: await toB64(file) }, p => bar(p));
      step++; bar(0);
    }
    say("Finishing…"); await post({ action: "finish", order: id, files: jobs.length }); step++; bar(0);
    finish(id, false);
  } catch (err) {
    $("sendBtn").disabled = false; $("prog").classList.remove("on");
    showFormErr(`Sorry, it didn't send: ${err.message} Please try again${CONFIG.whatsapp ? ", or send your plan on WhatsApp" : ""}.`);
  }
}
function finish(id, demo) {
  $("formBody").hidden = true; $("done").classList.add("on");
  $("orderId").textContent = "Order " + id; $("doneText").textContent = CONFIG.doneText; $("demoNote").hidden = !demo;
  $("done").scrollIntoView({ block: "center" });
}

const hot = window.claude && window.claude.hot;
if (hot) hot.snapshot(() => S);
if (!CONFIG.backend && !PREVIEW) {
  /* orders go through the design questions page, which saves to the owner's sheet */
  $("formBody").innerHTML = `<div class="closed"><h3>Tell us about your home</h3><p>Pick the looks you love and add your floor plan. It takes about 3 minutes.</p>`
    + `<a class="btn" href="design/">Start <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`
    + `<p class="from">Walkthroughs start from ₹2,199: ₹699 to begin, the rest after you approve. We confirm your price before you pay.</p></div>`;
} else {
  bindForm();
  const start = d => { if (d && d.type) S = Object.assign(S, d); drawAll(); };
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
}

/* ---------- scroll and pointer ---------- */
const hero = $("hero"), stick = $("stick"), copy = $("copy"), end = $("end");
let progress = 0, px = 0, py = 0;
function onScroll() {
  const r = hero.getBoundingClientRect(), span = r.height - innerHeight;
  progress = Math.min(1, Math.max(0, -r.top / span));
  const a = Math.min(1, progress / 0.45);
  copy.style.opacity = String(1 - a);
  copy.style.transform = `translate3d(${-px * 8}px, ${-a * 60 - py * 6}px, 0)`;
  const b = Math.min(1, Math.max(0, (progress - 0.72) / 0.2));
  end.style.opacity = String(b); end.style.transform = `translateY(${(1 - b) * 20}px)`;
  end.classList.toggle("show", b > 0.5); $("endBtn").tabIndex = b > 0.5 ? 0 : -1;
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; onScroll(); }, { passive: true });
addEventListener("deviceorientation", e => { if (e.gamma == null) return; px = Math.max(-0.5, Math.min(0.5, e.gamma / 40)); py = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)); }, { passive: true });
onScroll();

/* ---------- the live 3D flats (from the Blender walkthrough scenes) ---------- */
const FLATS = { "home-a": "Home A 1BHK", "home-b": "Home B 1BHK" };
const nice = n => n === "W.C." ? "W.C." : n.charAt(0) + n.slice(1).toLowerCase();
async function boot3D() {
  const test = document.createElement("canvas");
  if (!(test.getContext("webgl2") || test.getContext("webgl"))) return;
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js");
  const { createFlat, flatCamera } = await import("./live.js");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 2));
  renderer.setClearColor(0x000000, 0);
  stick.insertBefore(renderer.domElement, $("copy"));
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 160);
  let w = 1, h = 1;
  const resize = () => {
    w = stick.clientWidth; h = stick.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h;
    if (w / h > 1.25) cam.setViewOffset(w, h, -w * 0.14, h * 0.03, w, h); else cam.setViewOffset(w, h, 0, h * 0.13, w, h);
    cam.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stick); resize();

  /* load a flat; keep each one once loaded */
  const cache = {}; let flat = null, labels = [], t0 = performance.now(), current = "";
  const loadMsg = $("load");
  async function show(key) {
    if (key === current) return; current = key;
    $("fA").setAttribute("aria-pressed", key === "home-a"); $("fB").setAttribute("aria-pressed", key === "home-b");
    if (!cache[key]) {
      loadMsg.textContent = "Loading " + FLATS[key] + "…"; loadMsg.classList.add("on");
      const [gltf, info] = await Promise.all([
        new Promise((res, rej) => loader.load(`models/${key}.glb`, res, e => { if (e.total) loadMsg.textContent = `Loading ${FLATS[key]} ${Math.round(e.loaded / e.total * 100)}%`; }, rej)),
        fetch(`models/${key}.json`).then(r => r.json())
      ]);
      cache[key] = createFlat({ renderer, gltf, info, quality: small ? "medium" : "high" });
      loadMsg.classList.remove("on");
    }
    if (key !== current) return;
    flat = cache[key]; t0 = performance.now();
    labels.forEach(l => l.el.remove());
    labels = flat.rooms.map(r => { const el = document.createElement("div"); el.className = "rl"; el.textContent = nice(r.name); if (r.size) { const sp = document.createElement("span"); sp.textContent = `${r.size[0]} × ${r.size[1]}`; el.appendChild(sp); } stick.appendChild(el); return { el, v: new THREE.Vector3(r.x, 0.2, r.z) }; });
    cv.classList.add("on"); $("poster").classList.add("off");
  }
  $("fA").addEventListener("click", () => show("home-a").catch(() => {}));
  $("fB").addEventListener("click", () => show("home-b").catch(() => {}));

  /* drag to turn (horizontal only, so the page still scrolls) */
  let az = -0.6, dragAz = 0, drag = null, lastInput = 0;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, a: dragAz }; lastInput = performance.now(); });
  addEventListener("pointermove", e => { if (drag) { dragAz = drag.a - (e.clientX - drag.x) / w * 3.2; lastInput = performance.now(); } });
  addEventListener("pointerup", () => { drag = null; });
  addEventListener("pointercancel", () => { drag = null; });

  let visible = true, running = false;
  const smooth = { p: progress, px: 0, py: 0, az: az };
  const v = new THREE.Vector3();
  function frame(now) {
    if (!visible) { running = false; return; }
    if (flat) {
      const t = (now - t0) / 1000;
      const build = REDUCED ? 1 : Math.min(1, Math.max(0, (t - 0.1) / 2.0));
      flat.setBuild(1 - Math.pow(1 - build, 3));
      if (!drag && !REDUCED && now - lastInput > 4000) dragAz += 0.0006;
      const k = REDUCED ? 1 : 0.08;
      smooth.p += (progress - smooth.p) * k; smooth.px += (px - smooth.px) * k; smooth.py += (py - smooth.py) * k;
      smooth.az += (az + dragAz + smooth.px * 0.35 - smooth.az) * k;
      const c = flatCamera(flat, smooth.p, smooth.az, w / h);
      c.pos.y += smooth.py * 0.8 * (1 - smooth.p * 0.5);
      cam.position.copy(c.pos); cam.lookAt(c.target);
      /* keep the depth range tight around the flat so close surfaces don't flicker on phones */
      const dd = cam.position.distanceTo(c.target), nr = Math.max(0.3, dd - flat.radius - 1), fr = dd + flat.radius + 4;
      if (Math.abs(cam.near - nr) > 0.05 || Math.abs(cam.far - fr) > 0.5) { cam.near = nr; cam.far = fr; cam.updateProjectionMatrix(); }
      flat.update(c.pos, c.target, smooth.p, REDUCED ? 1 : 0.1);
      renderer.render(flat.scene, cam);
      const showL = build > 0.95 && smooth.p < 0.22;
      labels.forEach(l => {
        v.copy(l.v).project(cam);
        l.el.classList.toggle("on", showL && v.z < 1);
        l.el.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px) translate(-50%,-50%)`;
      });
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(frame); } }).observe(stick);
  await show("home-a");
}
(window.requestIdleCallback ? (f => requestIdleCallback(f, { timeout: 1200 })) : (f => setTimeout(f, 300)))(() => { boot3D().catch(() => { $("load").classList.remove("on"); /* keep the still picture */ }); });
