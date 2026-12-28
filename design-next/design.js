/* ===== Settings ===== */
const CONFIG = {
  backend: "", /* test copy: never saves */ _live: "https://script.google.com/macros/s/AKfycbxzdANJptGJ2DMBSPmYHhAHPK-11Y99F_20dHCL1cB0PG-bOVid6l5ljDlGOmqI-MlzTg/exec", // Google Apps Script web app URL (ends with /exec), same one the order form uses. Empty = answers go by Instagram.
  instagram: "dwellwalk"
};
/* ==================== */

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const IMG = id => `img/${id}.webp`;
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const NONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg>';

const COLOURS = [
  ["Ivory", "#f4efe4"], ["Beige", "#e3d3bb"], ["Caramel", "#c18f5c"], ["Walnut", "#6b4429"],
  ["Sage", "#a9b5a1"], ["Olive", "#6f7445"], ["Dusty blue", "#8ea4b5"], ["Navy", "#26344f"],
  ["Terracotta", "#b9623e"], ["Blush", "#e7c3b8"], ["Charcoal", "#36383a"], ["Gold", "#c9a25a"]
];

/* Each step: id, kind, q (question), sub, options. Images are img/<option id>.webp */
const STEPS = [
  { id: "intro", kind: "intro" },
  { id: "home", kind: "single", kicker: "Your home", q: "How big is it?", opts: [
    { id: "1bhk", t: "1 BHK", big: "1", d: "bedroom" }, { id: "2bhk", t: "2 BHK", big: "2", d: "bedrooms" },
    { id: "3bhk", t: "3 BHK", big: "3", d: "bedrooms" }, { id: "4bhk", t: "4 BHK or more", big: "4+", d: "bedrooms" }] },
  { id: "people", kind: "people", kicker: "Your family", q: "Who lives here?" },
  { id: "style", kind: "multi", max: 2, kicker: "Style", q: "Which room feels like home?", sub: "Pick one or two.", opts: [
    { id: "style_warm", t: "Warm & golden" }, { id: "style_minimal", t: "Calm minimal" }, { id: "style_japandi", t: "Japandi" },
    { id: "style_luxe", t: "Dark luxe" }, { id: "style_indian", t: "Modern Indian" }, { id: "style_scandi", t: "Light & airy" }] },
  { id: "colours", kind: "colours", max: 4, kicker: "Colours", q: "Colours you love", sub: "Up to four." },
  { id: "floor", short: "Floor", kind: "single", kicker: "Floor", q: "Under your feet", opts: [
    { id: "floor_white_marble", t: "White marble" }, { id: "floor_beige_marble", t: "Beige marble" }, { id: "floor_wood", t: "Warm wood" },
    { id: "floor_grey_tile", t: "Grey tiles" }, { id: "floor_terrazzo", t: "Terrazzo" }, { id: "floor_keep", t: "Keep the current floor", none: true }] },
  { id: "light", short: "Light", kind: "single", kicker: "Light", q: "Evenings at home", opts: [
    { id: "light_warm", t: "Warm glow" }, { id: "light_neutral", t: "Soft white" }, { id: "light_cool", t: "Cool white" }] },
  { id: "sofa", short: "Seating", kind: "single", kicker: "Living room", q: "Where everyone sits", opts: [
    { id: "sofa_3plus2", t: "Sofa set" }, { id: "sofa_l", t: "L-shaped" }, { id: "sofa_cumbed", t: "Sofa-cum-bed", d: "Opens for guests" },
    { id: "sofa_recliners", t: "Recliners" }] },
  { id: "tv", short: "TV wall", kind: "single", kicker: "Living room", q: "The TV wall", opts: [
    { id: "tv_simple", t: "Simple & floating" }, { id: "tv_panel", t: "Wood slats & glow" }, { id: "tv_stone", t: "Marble wall" }],
    extra: { id: "tvSize", label: "TV size", chips: ['43"', '55"', '65"', '75"', "Not sure"] } },
  { id: "mandir", short: "Mandir", kind: "single", kicker: "Living room", q: "A place for the mandir", opts: [
    { id: "mandir_wall", t: "Wall shelf" }, { id: "mandir_floor", t: "Cabinet mandir" }, { id: "mandir_open", t: "Backlit & open" },
    { id: "mandir_none", t: "No mandir", none: true }] },
  { id: "dining", short: "Dining", kind: "single", kicker: "Dining", q: "Meals together", opts: [
    { id: "dine_folding", t: "Fold-down table", d: "Saves space" }, { id: "dine_round4", t: "Round, 4 seats" },
    { id: "dine_rect6", t: "Six seats" }, { id: "dine_extend", t: "Extendable" },
    { id: "dine_floor", t: "No dining table", d: "We sit together on the floor", skipExtra: true }],
    extra: { id: "seats", label: "Seats you need", chips: ["2", "4", "6", "8"] } },
  { id: "kitchen", short: "Kitchen", kind: "single", kicker: "Kitchen", q: "Your kitchen", opts: [
    { id: "kit_white", t: "Bright white" }, { id: "kit_twotone", t: "Wood & cream" }, { id: "kit_sage", t: "Sage green" },
    { id: "kit_dark", t: "Charcoal & brass" }],
    extra: { id: "appliances", label: "Show these", multi: true, chips: ["Chimney", "Built-in oven", "Microwave", "Dishwasher", "Double-door fridge", "Water purifier", "Washing machine"] } },
  { id: "kids", short: "Kids", kind: "multi", max: 2, kicker: "Kids' room", q: "Beds for the kids", sub: "Pick one or two.", when: a => (a.people && a.people.kids > 0), opts: [
    { id: "kid_single", t: "Single bed" }, { id: "kid_twin", t: "Two single beds" }, { id: "kid_bunk", t: "Bunk bed" },
    { id: "kid_bunk_double", t: "Bunk, double below", d: "Sleeps two or three" }, { id: "kid_double", t: "Double bed", d: "Kids share" },
    { id: "kid_trundle", t: "Pull-out bed" }, { id: "kid_loft", t: "Loft bed + desk" },
    { id: "kid_cot", t: "Baby cot", show: a => ((a.people && a.people.ages) || []).includes("0-3") }] },
  { id: "kidstudy", short: "Study", kind: "single", kicker: "Kids' room", q: "A place to study", when: a => (a.people && a.people.kids > 0), opts: [
    { id: "study_one", t: "Desk for one" }, { id: "study_two", t: "Desk for two", d: "Side by side" },
    { id: "study_wall", t: "Fold-down desk", d: "Saves floor space" }, { id: "study_none", t: "No study table yet", none: true }] },
  { id: "kidextras", kind: "chipsets", optional: true, kicker: "Kids' room", q: "A few more things", when: a => (a.people && a.people.kids > 0), sets: [
    { id: "kidAlso", label: "Also in the room", multi: true, chips: ["Wardrobe", "Toy storage", "Bookshelf", "Play corner", "Pin-up board", "Bed safety rail", "Night light"] },
    { id: "kidFeel", label: "Room feel", chips: ["Calm & neutral", "Soft pastels", "Bright & fun", "A theme they love"] },
    { id: "kidShare", label: "Who sleeps here", chips: ["Only the kids", "Kids + a parent", "Kids + grandparent"] }] },
  { id: "bedwall", short: "Bed wall", kind: "single", kicker: "Main bedroom", q: "Behind your bed", opts: [
    { id: "bw_upholstered", t: "Soft panels" }, { id: "bw_wave", t: "Sand waves" }, { id: "bw_slats", t: "Wood slats" },
    { id: "bw_simple", t: "Simple & tall" }] },
  { id: "shower", short: "Shower", kind: "single", kicker: "Bathroom", q: "The shower", opts: [
    { id: "bath_glass", t: "Glass partition", d: "Rain shower" }, { id: "bath_walkin", t: "Walk-in glass" }, { id: "bath_tub", t: "Bathtub", d: "If it fits" },
    { id: "bath_curtain", t: "Curtain" }] },
  { id: "wc", short: "Toilet", kind: "single", kicker: "Bathroom", q: "The toilet", grid: "two", opts: [
    { id: "wc_wall", t: "Wall-hung" }, { id: "wc_floor", t: "Floor-standing" }] },
  { id: "btile", short: "Tiles", kind: "single", kicker: "Bathroom", q: "Bathroom tiles", opts: [
    { id: "btile_white", t: "White marble" }, { id: "btile_dark", t: "Dark stone" }, { id: "btile_beige", t: "Warm beige" },
    { id: "btile_green", t: "Sage green" }] },
  { id: "details", kind: "details", kicker: "Details", q: "A few details", optional: true },
  { id: "deliver", kind: "deliver", kicker: "What you get", q: "What should we make?" },
  { id: "you", kind: "you", kicker: "Last step", q: "Who is this for?" },
  { id: "done", kind: "done" }
];

const KEY = "dwellwalk-design-v1";
const params = new URLSearchParams(location.search);
let S = { i: 0, a: {}, ref: "", files: [] };
try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.a) S = Object.assign(S, s, { files: [] }); } catch (e) {}
if (params.get("c")) S.ref = params.get("c").replace(/[^\w-]/g, "").slice(0, 24);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ i: S.i, a: S.a, ref: S.ref, done: S.done, code: S.code, sent: S.sent })); } catch (e) {} };

const live = () => STEPS.filter(s => !s.when || s.when(S.a));
const cur = () => live()[Math.min(S.i, live().length - 1)];

/* ---------- image loading ---------- */
function img(id, alt = "") {
  return `<img alt="${esc(alt)}" src="${IMG(id)}" decoding="async" onload="this.classList.add('ld')" onerror="this.closest('.ph')&&this.closest('.ph').classList.add('noimg')">`;
}
function preload(step) {
  if (!step || !step.opts) return;
  step.opts.forEach(o => { if (!o.none && !o.big) { const im = new Image(); im.src = IMG(o.id); } });
}

/* ---------- renderers ---------- */
function tile(o, on) {
  if (o.big) return `<button class="tile txt" type="button" data-v="${o.id}" aria-pressed="${on}"><span class="ph"><span><em>${esc(o.big)}</em><small>${esc(o.d || "")}</small></span><span class="ck">${CHECK}</span></span><span class="nm">${esc(o.t)}</span></button>`;
  if (o.none) return `<button class="tile none" type="button" data-v="${o.id}" aria-pressed="${on}"><span class="ph" style="display:grid;place-items:center">${NONE}<span class="ck">${CHECK}</span></span><span class="nm">${esc(o.t)}</span></button>`;
  return `<button class="tile" type="button" data-v="${o.id}" aria-pressed="${on}"><span class="ph">${img(o.id, o.t)}<span class="ck">${CHECK}</span></span><span class="nm">${esc(o.t)}</span>${o.d ? `<span class="ds">${esc(o.d)}</span>` : ""}</button>`;
}
function chips(ex) {
  const v = S.a[ex.id] || (ex.multi ? [] : "");
  const on = c => ex.multi ? v.includes(c) : v === c;
  return `<div class="block"><span class="lab">${esc(ex.label)}</span><div class="chips" data-ex="${ex.id}" data-multi="${ex.multi ? 1 : 0}">${ex.chips.map(c => `<button class="chip" type="button" data-c="${esc(c)}" aria-pressed="${on(c)}">${esc(c)}</button>`).join("")}</div></div>`;
}
function head(st) {
  return `<p class="kicker">${esc(st.kicker || "")}</p><h2 class="q">${esc(st.q)}</h2>${st.sub ? `<p class="sub">${esc(st.sub)}</p>` : ""}`;
}
const stepper = (k, label, hint, icon, min = 0) => {
  const n = (S.a.people && S.a.people[k]) || 0;
  return `<div class="prow"><span class="ic">${icon}</span><span class="t"><b>${label}</b><small>${hint}</small></span>
  <span class="stp" data-k="${k}"><button type="button" data-d="-1" aria-label="Fewer ${label}" ${n <= min ? "disabled" : ""}>−</button><output>${n}</output><button type="button" data-d="1" aria-label="More ${label}">+</button></span></div>`;
};
const ICONS = {
  adult: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  senior: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="6.5" r="3"/><path d="M5 20c.6-3.6 2.8-6 6-6 1.6 0 3 .6 4 1.6M18 13v8M18 13c1.2 0 2 .8 2 2"/></svg>',
  kid: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="9" r="3"/><path d="M7 20c.6-3 2.4-5 5-5s4.4 2 5 5"/></svg>',
  ig: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>',
  up: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>'
};

function render(dir = 1) {
  const st = cur(), list = live(), idx = list.indexOf(st);
  const qs = list.filter(s => !["intro", "done"].includes(s.kind));
  const qi = qs.indexOf(st);
  document.body.classList.toggle("on-q", qi >= 0);
  $("progFill").style.width = qi >= 0 ? ((qi + 1) / qs.length * 100) + "%" : (st.kind === "done" ? "100%" : "0");
  $("count").textContent = qi >= 0 ? `${qi + 1} / ${qs.length}` : "";
  $("bar").hidden = !(qi >= 0);
  $("backBtn").disabled = idx <= 1;

  let h = "";
  if (st.kind === "intro") {
    const pics = ["style_warm", "kit_sage", "bw_wave", "bath_glass", "style_japandi", "kid_bunk"];
    h = `<section class="intro"><div><h1>Design your home.</h1>
      <p>Tap what you love. We build it in 3D, room by room.</p>
      <button class="btn" type="button" id="startBtn">${S.resume > 0 ? "Continue" : "Start"}
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      <div class="meta"><span>◷ About 3 minutes</span><span>No typing needed</span></div></div>
      <div class="mosaic">${pics.map((p, i) => `<span style="animation-delay:${.08 * i}s">${img(p)}</span>`).join("")}</div></section>`;
  } else if (st.kind === "single" || st.kind === "multi") {
    const v = S.a[st.id];
    const on = id => st.kind === "multi" ? (v || []).includes(id) : v === id;
    h = head(st) + `<div class="grid ${st.grid || ""}" data-step="${st.id}">${st.opts.filter(o => !o.show || o.show(S.a)).map(o => tile(o, on(o.id))).join("")}</div>` + (st.extra ? chips(st.extra) : "");
  } else if (st.kind === "chipsets") {
    h = head(st) + st.sets.map(chips).join("");
  } else if (st.kind === "colours") {
    const v = S.a.colours || [];
    h = head(st) + `<div class="sw">${COLOURS.map(([n, c]) => `<button type="button" data-col="${n}" aria-pressed="${v.includes(n)}"><span class="dot" style="background:${c}"></span><span class="n">${n}</span></button>`).join("")}</div>`;
  } else if (st.kind === "people") {
    const p = S.a.people || (S.a.people = { adults: 2, seniors: 0, kids: 0, ages: [] });
    h = head(st) + `<div class="people">${stepper("adults", "Adults", "18 to 59", ICONS.adult, 1)}${stepper("seniors", "Seniors", "60 and above", ICONS.senior)}${stepper("kids", "Kids", "Under 18", ICONS.kid)}</div>`
      + (p.kids > 0 ? `<div class="ages">${Array.from({ length: Math.min(p.kids, 4) }, (_, k) => chips({ id: "age" + k, label: `Kid ${k + 1}, age`, chips: ["0-3", "4-7", "8-12", "13-17"] })).join("")}</div>` : "");
  } else if (st.kind === "details") {
    h = head(st)
      + chips({ id: "ceiling", label: "Ceiling height", chips: ["9 ft", "10 ft", "11 ft", "Not sure"] })
      + chips({ id: "sizes", label: "Room sizes on the floor plan", chips: ["All correct", "Some are off", "Not sure"] })
      + `<div class="field"><input id="sizeNote" type="text" maxlength="300" placeholder="Anything we should fix? e.g. hall is 11 x 14 ft" value="${esc(S.a.sizeNote || "")}"></div>`
      + `<label class="drop"><input id="pics" type="file" accept="image/*,application/pdf,.pdf" multiple><span class="ic">${ICONS.up}</span><span><b>Add pictures or PDFs</b><small>Floor plan, a room you saw, anything. Optional.</small></span></label><p class="err" id="fileErr"></p><div class="thumbs" id="thumbs"></div>`;
  } else if (st.kind === "deliver") {
    const v = S.a.deliver || [];
    const D = [["video", "Video walkthrough", "Full HD, room by room"], ["walk", "3D walk link", "Walk around on your phone"], ["pics", "Room pictures", "Sharp stills of each room"]];
    h = head(st) + `<div class="chips block" data-ex="deliver" data-multi="1">${D.map(([k, t]) => `<button class="chip" type="button" data-c="${k}" aria-pressed="${v.includes(k)}">${t}</button>`).join("")}</div>`
      + chips({ id: "when", label: "Needed by", chips: ["This week", "In 2 weeks", "This month", "No rush"] });
  } else if (st.kind === "you") {
    h = head(st) + `
      <div class="field"><input id="nm" type="text" autocomplete="name" maxlength="80" placeholder="Your name" value="${esc(S.a.name || "")}"></div>
      <div class="field"><input id="ct" type="text" maxlength="80" placeholder="Instagram @, phone or email" value="${esc(S.a.contact || "")}"></div>
      <div class="plan" id="planBox"><span class="lab">Floor plan</span>
        <div class="two">
          <label class="pick" id="upPick" aria-pressed="${S.files.length > 0}"><input id="pics" type="file" accept="image/*,application/pdf,.pdf" multiple><span class="ic">${ICONS.up}</span><b>Upload</b></label>
          <button class="pick" type="button" id="laterBtn" aria-pressed="${!!S.a.planLater && !S.files.length}"><span class="ic">${ICONS.ig}</span><b>On Instagram</b></button>
        </div>
        <p class="err" id="fileErr"></p><div class="thumbs" id="thumbs"></div>
      </div>
      <div class="field"><textarea id="nt" maxlength="1200" placeholder="Notes (optional)">${esc(S.a.notes || "")}</textarea></div><p class="err" id="err"></p>`;
  } else if (st.kind === "done") {
    h = board();
  }
  const stage = $("stage");
  stage.innerHTML = `<div class="step ${dir < 0 ? "back-in" : dir === 0 ? "still" : ""}">${h}</div>`;
  if (dir !== 0) window.scrollTo(0, 0);
  stage.querySelectorAll("img").forEach(im => { if (im.complete && im.naturalWidth) im.classList.add("ld"); });
  bind(st);
  updateNext();
  preload(list[idx + 1]);
}

/* ---------- interaction ---------- */
function bind(st) {
  const stage = $("stage");
  if (st.kind === "intro") $("startBtn").onclick = () => { const r = S.resume; S.resume = 0; go(r > 0 ? r : 1, true); };
  stage.querySelectorAll(".grid .tile").forEach(b => b.onclick = () => {
    const id = b.dataset.v;
    if (st.kind === "multi") {
      let v = S.a[st.id] || [];
      v = v.includes(id) ? v.filter(x => x !== id) : [...v, id];
      if (v.length > st.max) v = v.slice(-st.max);
      S.a[st.id] = v;
      stage.querySelectorAll(".grid .tile").forEach(t => t.setAttribute("aria-pressed", v.includes(t.dataset.v)));
    } else {
      S.a[st.id] = id;
      stage.querySelectorAll(".grid .tile").forEach(t => t.setAttribute("aria-pressed", t.dataset.v === id));
      const o = st.opts.find(x => x.id === id);
      if (st.extra && o && o.skipExtra) { S.a[st.extra.id] = st.extra.multi ? [] : ""; stage.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", "false")); }
      if (!st.extra || (o && o.skipExtra)) setTimeout(() => cur() === st && next(), 380);
    }
    save(); updateNext();
  });
  stage.querySelectorAll(".chips").forEach(box => box.querySelectorAll(".chip").forEach(c => c.onclick = () => {
    const k = box.dataset.ex, multi = box.dataset.multi === "1", val = c.dataset.c;
    if (multi) { let v = S.a[k] || []; v = v.includes(val) ? v.filter(x => x !== val) : [...v, val]; S.a[k] = v; c.setAttribute("aria-pressed", v.includes(val)); }
    else { S.a[k] = S.a[k] === val ? "" : val; box.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x.dataset.c === S.a[k])); }
    if (/^age\d$/.test(k)) { S.a.people.ages[+k.slice(3)] = S.a[k]; }
    save(); updateNext();
  }));
  stage.querySelectorAll(".sw button").forEach(b => b.onclick = () => {
    let v = S.a.colours || []; const n = b.dataset.col;
    v = v.includes(n) ? v.filter(x => x !== n) : [...v, n];
    if (v.length > st.max) v = v.slice(-st.max);
    S.a.colours = v; stage.querySelectorAll(".sw button").forEach(x => x.setAttribute("aria-pressed", v.includes(x.dataset.col)));
    save(); updateNext();
  });
  stage.querySelectorAll(".stp").forEach(sp => sp.querySelectorAll("button").forEach(b => b.onclick = () => {
    const p = S.a.people, k = sp.dataset.k, min = k === "adults" ? 1 : 0;
    p[k] = Math.max(min, Math.min(12, (p[k] || 0) + +b.dataset.d));
    if (k === "kids") { p.ages = (p.ages || []).slice(0, p.kids); for (let j = p.kids; j < 4; j++) delete S.a["age" + j]; save(); render(0); return; }
    sp.querySelector("output").textContent = p[k];
    sp.querySelector("[data-d='-1']").disabled = p[k] <= min;
    save(); updateNext();
  }));
  if (st.kind === "details") $("sizeNote").oninput = e => { S.a.sizeNote = e.target.value; save(); };
  if (st.kind === "details" || st.kind === "you") {
    $("pics").onchange = e => {
      let big = 0;
      [...e.target.files].slice(0, 8 - S.files.length).forEach(f => {
        const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
        if (pdf && f.size > 20 * 1048576) { big++; return; }
        if (/^image\//.test(f.type) || pdf) S.files.push(f);
      });
      $("fileErr").textContent = big ? "That PDF is over 20 MB. Please send a smaller one." : "";
      e.target.value = ""; thumbs(); updateNext(); youCheck();
    };
    thumbs();
  }
  if (st.kind === "you") {
    $("nm").oninput = e => { S.a.name = e.target.value; save(); updateNext(); };
    $("ct").oninput = e => { S.a.contact = e.target.value; save(); youCheck(); };
    $("laterBtn").onclick = () => { S.a.planLater = true; S.files = []; thumbs(); save(); youCheck(); };
    $("nt").oninput = e => { S.a.notes = e.target.value; save(); };
  }
  if (st.kind === "done") bindDone();
}
function thumbs() {
  const t = $("thumbs"); if (!t) return;
  const isPdf = f => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
  t.innerHTML = S.files.map((f, i) => `<span>${isPdf(f) ? `<b class="pdf">PDF</b>` : `<img alt="" src="${URL.createObjectURL(f)}">`}<button type="button" data-x="${i}" aria-label="Remove file">×</button></span>`).join("");
  t.querySelectorAll("button").forEach(b => b.onclick = () => { S.files.splice(+b.dataset.x, 1); thumbs(); youCheck(); });
  if (S.files.length) S.a.planLater = false;
  const lb = $("laterBtn"), up = $("upPick");
  if (lb) lb.setAttribute("aria-pressed", !!S.a.planLater && !S.files.length);
  if (up) up.setAttribute("aria-pressed", S.files.length > 0);
}
/* a way to reach them: an Instagram name, an email, or a phone number */
function contactOk(v) {
  v = (v || "").trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
  if ((v.match(/\d/g) || []).length >= 8 && /^[\d\s+()-]+$/.test(v)) return true;
  return /^@?[A-Za-z0-9._]{3,30}$/.test(v) && /[A-Za-z]/.test(v);
}
function youMissing() {
  const a = S.a, m = [];
  if ((a.name || "").trim().length < 2) m.push("name");
  if (!contactOk(a.contact)) m.push("contact");
  if (!S.files.length && !a.planLater) m.push("floor plan");
  return m;
}
let youTried = false;
function youCheck() {
  const e = $("err"); if (!e || cur().kind !== "you") return;
  const m = youMissing();
  e.textContent = youTried && m.length ? "Add your " + m.join(", ").replace(/, ([^,]*)$/, " and $1") + "." : "";
}
function answered(st) {
  const a = S.a;
  switch (st.kind) {
    case "single": return !!a[st.id];
    case "multi": return (a[st.id] || []).length > 0;
    case "colours": return (a.colours || []).length > 0;
    case "people": return true;
    case "deliver": return (a.deliver || []).length > 0;
    case "you": return youMissing().length === 0;
    default: return true;
  }
}
function updateNext() {
  const st = cur(), b = $("nextBtn");
  const optional = st.kind === "colours" || st.optional;
  const ok = answered(st);
  const isLast = st.kind === "you";
  b.disabled = !ok && !optional && !isLast;
  b.firstChild.textContent = isLast ? "Submit " : (!ok && optional ? "Skip " : "Next ");
}
function go(i, fwd) {
  const step = $("stage").firstElementChild;
  const doIt = () => { S.i = Math.max(0, Math.min(i, live().length - 1)); save(); render(fwd ? 1 : -1); };
  if (step && !matchMedia("(prefers-reduced-motion: reduce)").matches) { step.classList.add("out"); setTimeout(doIt, 200); } else doIt();
}
function next() {
  const st = cur();
  if (st.kind === "you" && !answered(st)) { youTried = true; youCheck(); const m = youMissing()[0] || ""; (m === "name" ? $("nm") : m === "contact" ? $("ct") : $("planBox")).scrollIntoView({ block: "center", behavior: "smooth" }); return; }
  if (!answered(st) && !(st.kind === "colours" || st.optional)) return;
  if (st.kind === "you") { S.done = true; S.code = S.code || briefCode(); if (igMode()) copyText(igText()); }
  go(live().indexOf(st) + 1, true);
}
$("nextBtn").onclick = next;
$("backBtn").onclick = () => go(live().indexOf(cur()) - 1, false);
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && !/TEXTAREA|BUTTON/.test(document.activeElement.tagName) && !$("bar").hidden) next();
});

/* ---------- the finished brief ---------- */
function briefCode() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  const r = Array.from(crypto.getRandomValues(new Uint8Array(4)), x => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
  return `DW-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${r}`;
}
const label = (stepId, optId) => { const s = STEPS.find(x => x.id === stepId); const o = s && s.opts && s.opts.find(x => x.id === optId); return o ? o.t : (optId || ""); };
function picks() {
  const a = S.a, out = [];
  (a.style || []).forEach(id => out.push(["Style", id]));
  ["floor", "light", "sofa", "tv", "mandir", "dining", "kitchen", "kids", "kidstudy", "bedwall", "shower", "wc", "btile"].forEach(k => {
    const st = STEPS.find(s => s.id === k);
    if (st.when && !st.when(a)) return;
    [].concat(a[k] || []).forEach(v => out.push([st.short || st.q, v]));
  });
  return out;
}
function briefText() {
  const a = S.a, p = a.people || {};
  const L = [];
  L.push(`Dwellwalk home brief ${S.code}`);
  if (S.ref) L.push(`Link code: ${S.ref}`);
  L.push(`Name: ${a.name || "-"}`, `Contact: ${a.contact || "-"}`);
  L.push(`Home: ${label("home", a.home)}`);
  L.push(`People: ${p.adults || 0} adults, ${p.seniors || 0} seniors, ${p.kids || 0} kids${(p.ages || []).filter(Boolean).length ? " (ages " + p.ages.filter(Boolean).join(", ") + ")" : ""}`);
  L.push(`Style: ${(a.style || []).map(s => label("style", s)).join(" + ") || "-"}`);
  L.push(`Colours: ${(a.colours || []).join(", ") || "-"}`);
  const row = (n, k) => L.push(`${n}: ${label(k, a[k]) || "-"}`);
  row("Floor", "floor"); row("Light", "light"); row("Seating", "sofa");
  L.push(`TV wall: ${label("tv", a.tv) || "-"}${a.tvSize ? ", TV " + a.tvSize : ""}`);
  row("Mandir", "mandir");
  L.push(`Dining: ${label("dining", a.dining) || "-"}${a.seats && a.dining !== "dine_floor" ? ", " + a.seats + " seats" : ""}`);
  L.push(`Kitchen: ${label("kitchen", a.kitchen) || "-"}${(a.appliances || []).length ? "; " + a.appliances.join(", ") : ""}`);
  if ((p.kids || 0) > 0) {
    L.push(`Kids' beds: ${[].concat(a.kids || []).map(v => label("kids", v)).join(" + ") || "-"}`);
    row("Kids' study", "kidstudy");
    if ((a.kidAlso || []).length) L.push(`Kids' room also: ${a.kidAlso.join(", ")}`);
    if (a.kidFeel) L.push(`Kids' room feel: ${a.kidFeel}`);
    if (a.kidShare) L.push(`Who sleeps in the kids' room: ${a.kidShare}`);
  }
  row("Behind the bed", "bedwall"); row("Shower", "shower"); row("Toilet", "wc"); row("Bathroom tiles", "btile");
  L.push(`Ceiling: ${a.ceiling || "-"}`, `Plan sizes: ${a.sizes || "-"}${a.sizeNote ? " (" + a.sizeNote + ")" : ""}`);
  const dv = { video: "Video walkthrough", walk: "3D walk link", pics: "Room pictures" };
  L.push(`Make: ${(a.deliver || []).map(x => dv[x]).join(", ") || "-"}`, `Needed by: ${a.when || "-"}`);
  L.push(`Floor plan: ${S.files.length ? S.files.length + " file(s) attached" : a.planLater ? "will send on Instagram" : "-"}`);
  if (a.notes) L.push(`Notes: ${a.notes}`);
  return L.join("\n");
}
const igMode = () => !!S.a.planLater && !S.files.length;
const igText = () => `Hi Dwellwalk, my code is ${S.code || ""}. Here is my floor plan:`;
function copyText(t) { try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {} }
function board() {
  const a = S.a, p = a.people || {};
  if (igMode()) return `<section class="sent ig" id="sent" data-state="sending">
      <span class="tick" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <h2 class="q" id="sentH">Sending…</h2>
      <p class="sub" id="sentP"></p>
      <div class="ctas" id="ctas"></div>
    </section>
    <p class="igcode">${esc(S.code || "")}</p>
    <div class="ctas igedit"><button class="btn skip" type="button" id="editBtn">Change answers</button></div>
    <div class="toast" id="toast"></div>`;
  const cols = (a.colours || []).map(n => (COLOURS.find(c => c[0] === n) || [, "#ddd"])[1]);
  const figs = picks().map(([k, id], i) => {
    const st = STEPS.find(s => s.opts && s.opts.some(o => o.id === id));
    const o = st && st.opts.find(x => x.id === id);
    if (!o || o.none) return "";
    return `<figure style="animation-delay:${.05 * i}s">${img(id, o.t)}<figcaption><small>${esc(k)}</small>${esc(o.t)}</figcaption></figure>`;
  }).join("");
  const pal = cols.length ? `<figure class="pal" style="animation-delay:0s"><div>${cols.map(c => `<i style="background:${c}"></i>`).join("")}</div><figcaption style="position:static;margin-top:10px;background:none;padding:0"><small>Colours</small>${esc((a.colours || []).join(", "))}</figcaption></figure>` : "";
  const dv = { video: "Video", walk: "3D walk", pics: "Pictures" };
  return `<section class="sent" id="sent" data-state="sending">
      <span class="tick" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <h2 class="q" id="sentH">Sending…</h2>
      <p class="sub" id="sentP">Saving your answers.</p>
      <div class="ctas" id="ctas"></div>
    </section>
    <div class="done-h"><div><p class="kicker">Your answers</p><h2 class="q small">${a.name ? esc(a.name.split(" ")[0]) + "'s home" : "Your home"}</h2></div><span class="code">${esc(S.code || "")}</span></div>
    <div class="facts">
      <div><small>Home</small><b>${esc(label("home", a.home) || "-")}</b></div>
      <div><small>Family</small><b>${(p.adults || 0) + (p.seniors || 0) + (p.kids || 0)} people</b></div>
      <div><small>We'll make</small><b>${esc((a.deliver || []).map(x => dv[x]).join(" + ") || "-")}</b></div>
      <div><small>Needed by</small><b>${esc(a.when || "No rush")}</b></div>
    </div>
    <div class="board">${pal}${figs}</div>
    <div class="ctas"><button class="btn skip" type="button" id="editBtn">Change answers</button></div>
    <div class="toast" id="toast"></div>`;
}
function toast(t) { const el = $("toast"); if (!el) return; el.textContent = t; el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 2600); }
async function copyBrief() {
  const txt = briefText();
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
    const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove(); return ok;
  }
}
const IG = `https://ig.me/m/${CONFIG.instagram}`;
function setSent(state, h, p, ctas) {
  const box = $("sent"); if (!box) return;
  box.dataset.state = state; $("sentH").textContent = h; $("sentP").textContent = p; $("ctas").innerHTML = ctas || "";
}
const doneText = first => igMode()
  ? "Now send us a photo of your plan."
  : `Thank you${first ? ", " + first : ""}. We have your answers. We'll send your price soon, and your first look comes within 3 days of your first payment.`;
const sayHiBtn = () => igMode()
  ? `<a class="btn ig" id="igBtn" href="${IG}" target="_blank" rel="noopener">${ICONS.ig} Open Instagram</a>`
  : `<a class="btn light" href="${IG}" target="_blank" rel="noopener">Say hi on Instagram</a>`;
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#igBtn"); if (b) { copyText(igText()); toast("Code copied. Paste it with your plan."); } });
function bindDone() {
  $("editBtn").onclick = () => { S.done = false; S.code = null; go(1, false); };
  if (params.has("demo")) {   /* test run: shows the real Submitted screen, saves nothing */
    setSent("sending", "Sending…", "Saving your answers.");
    const first = (S.a.name || "").trim().split(" ")[0];
    return setTimeout(() => setSent("ok", igMode() ? "One last tap" : "Submitted", doneText(first), sayHiBtn()), 1200);
  }
  if (CONFIG.backend) return sendBrief();
  /* sending isn't switched on yet: never pretend it went, offer a copy instead */
  setSent("off", "Almost done", "Sending isn't switched on yet. Copy your answers and send them to us on Instagram.",
    `<button class="btn" type="button" id="copyBtn">Copy my answers</button>` + sayHiBtn());
  $("copyBtn").onclick = () => copyBrief().then(ok => toast(ok ? "Copied" : "Couldn't copy on this phone"));
}

/* ---------- saving to the Google sheet ---------- */
function post(body) {
  return fetch(CONFIG.backend, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
    .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || "Not saved"); return j; });
}
async function shrink(file, maxSide = 2000, q = .85) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", q));
    return blob ? new File([blob], "picture.jpg", { type: "image/jpeg" }) : file;
  } catch (e) { return file; }
}
const toB64 = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
let sending = false;
async function sendBrief() {
  const first = (S.a.name || "").trim().split(" ")[0];
  const okMsg = () => setSent("ok", igMode() ? "One last tap" : "Submitted", doneText(first), sayHiBtn());
  if (S.sent && S.sent === S.code) return okMsg();
  if (sending) return;
  sending = true; setSent("sending", "Sending…", "Saving your answers.");
  try {
    await post({ action: "brief_start", brief: S.code, ref: S.ref, answers: S.a, text: briefText() });
    for (let i = 0; i < S.files.length; i++) {
      setSent("sending", "Sending…", `Sending file ${i + 1} of ${S.files.length}.`);
      const raw = S.files[i], pdf = raw.type === "application/pdf" || /\.pdf$/i.test(raw.name);
      const f = pdf ? raw : await shrink(raw);
      await post({ action: "brief_file", brief: S.code, label: `${pdf ? "File" : "Picture"} ${i + 1}`, mime: pdf ? "application/pdf" : (f.type || "image/jpeg"), data: await toB64(f) });
    }
    await post({ action: "brief_finish", brief: S.code, files: S.files.length });
    S.sent = S.code; save(); okMsg();
  } catch (e) {
    setSent("bad", "Not sent yet", "Please check your internet and try again.", `<button class="btn" type="button" id="retryBtn">Try again</button><p class="why">${esc(String(e && e.message || e)).slice(0, 160)}</p>`);
    $("retryBtn").onclick = () => sendBrief();
  } finally { sending = false; }
}

/* start: a finished brief opens on its board, otherwise on the intro (with Continue if they left halfway) */
if (params.has("jump")) {   /* test copy only */
  S.a = { home: "1bhk", people: { adults: 2, seniors: 0, kids: 0, ages: [] }, style: ["style_warm"], colours: ["Ivory", "Gold"], floor: "floor_wood", deliver: ["video", "walk"], when: "No rush" };
  S.done = false; S.code = null; S.sent = null; S.i = live().findIndex(s => s.kind === "you"); save(); render(1);
} else
if (S.done && S.code) S.i = live().length - 1;
else { S.done = false; S.resume = Math.min(S.i, live().length - 2); S.i = 0; }
if (!params.has("jump")) render(1);
