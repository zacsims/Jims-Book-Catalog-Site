// 3D model of the library for the Shelf map tab. Sizes are estimates, not measurements.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const RW = 4.0, RL = 4.7, RH = 2.6;                       // room: x = attic-door wall to oak wall, z = window to closet
const WOOD = { light: 0xd9b98a, cherry: 0x8a3b2a, oak: 0xb5803f, black: 0x2b2b2b, white: 0xf2efe8, wire: 0x9aa0a6 };
const SPINES = [0xf4f1ea, 0x1d1d1f, 0xc0392b, 0x2c5f9e, 0xe67e22, 0xf1c40f, 0x2e7d5b, 0x7f8c8d, 0x8e44ad, 0xe8dcc4, 0x16a085, 0x34495e, 0xd35400, 0xecf0f1];

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function init(el, counts, onPick) {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(renderer.domElement);
  const tip = document.createElement("div"); tip.className = "tip3d"; tip.hidden = true; el.appendChild(tip);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(v("--panel") || "#fffdf8");
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.minDistance = 1.5; controls.maxDistance = 16;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8170, dark ? 1.5 : 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(3, 6, -2); scene.add(sun);

  const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const picks = [], bookList = [];
  const rand = rng(7);

  // box in a group's local frame, given by its min corner and size
  function box(g, x, y, z, w, h, d, material) {
    const m = new THREE.Mesh(unitBox, material); m.scale.set(w, h, d); m.position.set(x + w / 2, y + h / 2, z + d / 2); g.add(m); return m;
  }
  // a row of books standing on a surface at height y, between x0 and x1, in a unit of depth d (z = 0 is the wall)
  function shelf(g, code, x0, x1, y, clear, d, rows = 1, lying = false) {
    const n = counts[code] || 0, w = x1 - x0;
    const p = new THREE.Mesh(unitBox, new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0, depthWrite: false }));
    p.scale.set(w, Math.max(clear, 0.05), d); p.position.set((x0 + x1) / 2, y + clear / 2, d / 2); p.userData.code = code; g.add(p); picks.push(p);
    if (lying) {                                              // piles of books lying flat
      const piles = Math.max(1, Math.ceil(n * 0.03 / Math.max(clear, 0.3))), per = Math.ceil(n / piles), pw = Math.min(0.24, w / piles);
      for (let i = 0; i < n; i++) {
        const pile = Math.floor(i / per), k = i % per, t = Math.min(0.03, clear / per);
        bookList.push([g, x0 + (pile + 0.5) * (w / piles) + (rand() - 0.5) * 0.02, y + k * t + t / 2, d / 2 + (rand() - 0.5) * 0.02, pw * (0.8 + rand() * 0.2), t * 0.94, 0.17 + rand() * 0.04]);
      }
      return;
    }
    const per = Math.ceil(n / rows), t = Math.min(0.032, w / Math.max(per, 1)), rd = d / rows;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per), k = i % per;
      const h = Math.min(0.27, clear * 0.96) * (0.68 + rand() * 0.32), bd = Math.min(rd * 0.82, 0.2) * (0.85 + rand() * 0.15);
      bookList.push([g, x0 + k * t + t / 2, y + h / 2, d - row * rd - bd / 2 - 0.01, t * 0.9, h, bd]);
    }
  }
  function place(x, z, turn) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); return g; }
  // a bookcase: bays side by side, each a list of shelf codes from the top down; `top` = books on top of it
  function bookcase(g, { w, h, d, colour, bays, top, wire, rows }) {
    const m = mat(colour), T = 0.025, base = wire ? 0.12 : 0.07, bw = w / bays.length;
    if (wire) {
      for (const [px, pz] of [[-w / 2, 0], [w / 2 - T, 0], [-w / 2, d - T], [w / 2 - T, d - T]]) box(g, px, 0, pz, T, h, T, m);
    } else {
      box(g, -w / 2, 0, 0, w, h, 0.012, m); box(g, -w / 2, 0, 0, T, h, d, m); box(g, w / 2 - T, 0, 0, T, h, d, m); box(g, -w / 2, h - T, 0, w, T, d, m);
      for (let b = 1; b < bays.length; b++) box(g, -w / 2 + b * bw - T / 2, 0, 0, T, h, d, m);
    }
    bays.forEach((codes, b) => {
      const step = (h - base - (wire ? 0.25 : T)) / codes.length;
      codes.forEach((code, i) => {
        const y = base + (codes.length - 1 - i) * step;
        box(g, -w / 2 + b * bw, y - T, 0, bw, wire ? 0.012 : T, d, m);
        shelf(g, code, -w / 2 + b * bw + T, -w / 2 + (b + 1) * bw - T, y, step - T - 0.01, d, rows);
      });
    });
    if (top) shelf(g, top, -w / 2 + T, w / 2 - T, h, 0.26, d);
  }
  // a shelf fixed high on a wall
  function wallShelf(g, code, x0, x1, y, d = 0.25) {
    box(g, x0, y - 0.025, 0, x1 - x0, 0.025, d, mat(WOOD.white));
    for (let x = x0 + 0.3; x < x1; x += 0.8) box(g, x, y - 0.2, 0, 0.02, 0.18, d * 0.8, mat(0xb9b4a8));
    shelf(g, code, x0 + 0.02, x1 - 0.02, y, 0.26, d);
  }
  const seq = (u, n) => Array.from({ length: n }, (_, i) => `${u}-${i + 1}`);
  const labels = [];
  function label(text, x, y, z) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 96; const k = c.getContext("2d");
    k.font = "600 44px -apple-system, Segoe UI, Helvetica, Arial, sans-serif"; const tw = Math.min(240, k.measureText(text).width + 28);
    k.fillStyle = dark ? "rgba(236,231,220,.92)" : "rgba(36,33,28,.88)"; k.beginPath(); k.roundRect((256 - tw) / 2, 18, tw, 60, 14); k.fill();
    k.fillStyle = dark ? "#1b1916" : "#fff"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(text, 128, 50, 220);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, sizeAttenuation: false }));
    s.position.set(x, y, z); s.scale.set(0.105, 0.0394, 1); scene.add(s); labels.push(s);
  }

  // Room shell. Walls only show from the inside, so the near walls never block the view.
  const wallM = mat(dark ? 0x5a564d : 0xe9e4d8), floorM = mat(dark ? 0x4a3c2c : 0xc9a676);
  function wall(x, y, z, w, h, turn, m = wallM) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = turn; scene.add(p); return p; }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(RW, RL), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(RW / 2, 0, RL / 2); scene.add(fl);
  wall(RW / 2, RH / 2, 0, RW, RH, 0);                                                    // window wall
  wall(RW / 2, 1.45, 0.01, 1.6, 1.2, 0, mat(0xbfdcf0));                                  // window
  wall(RW, RH / 2, RL / 2, RL, RH, -Math.PI / 2);                                        // oak wall
  const AD0 = 3.45, AD1 = 4.15, ADH = 1.35;                                              // attic door opening on the west wall
  wall(0, RH / 2, AD0 / 2, AD0, RH, Math.PI / 2); wall(0, RH / 2, (AD1 + RL) / 2, RL - AD1, RH, Math.PI / 2);
  wall(0, (ADH + RH) / 2, (AD0 + AD1) / 2, AD1 - AD0, RH - ADH, Math.PI / 2);
  const C0 = 0.5, C1 = 2.7, CH = 2.0, CD = 1.0;                                          // closet opening on the south wall
  wall(C0 / 2, RH / 2, RL, C0, RH, Math.PI); wall((C1 + RW) / 2, RH / 2, RL, RW - C1, RH, Math.PI);
  wall((C0 + C1) / 2, (CH + RH) / 2, RL, C1 - C0, RH - CH, Math.PI);
  wall(3.3, 1.0, RL - 0.01, 0.8, 2.0, Math.PI, mat(dark ? 0x8a7a62 : 0xf7f3ea));         // room door
  wall((C0 + C1) / 2, CH / 2, RL + CD, C1 - C0, CH, Math.PI); wall(C0, CH / 2, RL + CD / 2, CD, CH, Math.PI / 2); wall(C1, CH / 2, RL + CD / 2, CD, CH, -Math.PI / 2);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(C1 - C0, CD), floorM); cf.rotation.x = -Math.PI / 2; cf.position.set((C0 + C1) / 2, 0, RL + CD / 2); scene.add(cf);

  // Wall with the attic door (west, x = 0). Units face +x.
  const west = z => place(0, z, Math.PI / 2);
  bookcase(west(0.5), { w: 0.8, h: 1.8, d: 0.3, colour: WOOD.light, bays: [seq("X", 6)], top: "X-TOP" });
  bookcase(west(1.4), { w: 0.8, h: 1.8, d: 0.3, colour: WOOD.light, bays: [seq("B", 6)], top: "B-TOP" });
  bookcase(west(2.6), { w: 1.3, h: 1.85, d: 0.45, colour: WOOD.wire, bays: [seq("W", 4)], wire: true, rows: 2 });
  wallShelf(west(RL / 2), "H1", -RL / 2 + 0.1, RL / 2 - 0.1, 2.12);
  // Wall with the long oak bookcase (east). Units face -x.
  const east = z => place(RW, z, -Math.PI / 2);
  bookcase(east(0.5), { w: 0.8, h: 1.85, d: 0.3, colour: WOOD.light, bays: [seq("P", 6)], top: "P-TOP" });
  bookcase(east(1.4), { w: 0.9, h: 1.8, d: 0.32, colour: WOOD.cherry, bays: [seq("CH", 6)], top: "CH-TOP" });
  bookcase(east(2.78), { w: 1.75, h: 1.55, d: 0.32, colour: WOOD.oak, bays: [seq("OKL", 5), seq("OKR", 5)], top: "OK-TOP" });
  bookcase(east(4.15), { w: 0.85, h: 1.55, d: 0.3, colour: WOOD.black, bays: [seq("BK", 5)], top: "BK-TOP" });
  wallShelf(east(RL / 2), "H2", -RL / 2 + 0.1, RL / 2 - 0.1, 2.12);
  // Desk and the low bookcase in front of it
  const desk = place(2.0, 2.0, 0), dm = mat(dark ? 0x6b5a45 : 0x9c7a55);
  box(desk, -0.75, 0.72, 0, 1.5, 0.04, 0.75, dm); for (const [px, pz] of [[-0.73, 0.02], [0.68, 0.02], [-0.73, 0.68], [0.68, 0.68]]) box(desk, px, 0, pz, 0.05, 0.72, 0.05, dm);
  bookcase(place(2.0, 1.97, Math.PI), { w: 1.6, h: 0.95, d: 0.3, colour: WOOD.cherry, bays: [seq("DL", 3), seq("DM", 3), seq("DR", 3)] });
  // Closet wall (south). Units face -z.
  wallShelf(place((C0 + C1) / 2, RL, Math.PI), "H3", -(C1 - C0) / 2, (C1 - C0) / 2, 2.14, 0.22);
  const cl = place((C0 + C1) / 2, RL + CD, Math.PI), cw = (C1 - C0) / 2, wm = mat(WOOD.white), cd = 0.42;
  const board = (x0, x1, y) => box(cl, x0, y - 0.02, 0, x1 - x0, 0.02, cd, wm);
  board(-cw, cw, 1.72); shelf(cl, "C-TOP", -cw + 0.02, cw - 0.02, 1.72, 0.26, cd);
  box(cl, -0.01, 0.84, 0, 0.02, 0.88, cd, wm);
  [1.42, 1.13, 0.84].forEach((y, i) => { board(-cw, 0, y); shelf(cl, `CL-${i + 1}`, -cw + 0.02, -0.02, y, 0.26, cd); });
  [1.5, 1.28, 1.06, 0.84].forEach((y, i) => { board(0, cw, y); shelf(cl, `CR-${i + 1}`, 0.02, cw - 0.02, y, 0.19, cd); });
  [0.56, 0.28, 0.0].forEach((y, i) => { if (y) board(-cw, cw, y); shelf(cl, `CB-${i + 1}`, -cw + 0.02, cw - 0.02, y + 0.001, 0.25, cd, 2); });
  shelf(place(C0 + 0.2, RL + CD - cd - 0.03, Math.PI), "CFL", -0.16, 0.16, 0, 0.5, 0.3, 1, true);
  shelf(place(C1 - 0.2, RL + CD - cd - 0.03, Math.PI), "CFR", -0.16, 0.16, 0, 0.5, 0.3, 1, true);
  // Attic, through the small door
  const AW = 2.3, az0 = 1.3, az1 = RL;
  const af = new THREE.Mesh(new THREE.PlaneGeometry(AW, az1 - az0), mat(dark ? 0x57493a : 0xb89b74)); af.rotation.x = -Math.PI / 2; af.position.set(-AW / 2, 0, (az0 + az1) / 2); scene.add(af);
  wall(-AW / 2, 0.8, az0, AW, 1.6, 0, mat(dark ? 0x6a5a45 : 0xcdb38b)); wall(-AW, 0.5, (az0 + az1) / 2, az1 - az0, 1.0, Math.PI / 2, mat(dark ? 0x6a5a45 : 0xcdb38b));
  const at = place(0, 2.65, -Math.PI / 2);          // on the back of the wall the wire rack stands against
  [1.3, 1.02, 0.74, 0.46, 0.18].forEach((y, i) => { box(at, -0.75, y - 0.02, 0, 1.5, 0.02, 0.3, wm); shelf(at, `A-${i + 1}`, -0.73, 0.73, y, 0.25, 0.3, i === 0 ? 1 : 1, i === 0); });
  for (const x of [-0.75, 0.73]) box(at, x, 0, 0, 0.02, 1.58, 0.02, mat(0xb9b4a8));
  shelf(place(-0.02, 1.65, -Math.PI / 2), "AF", -0.14, 0.14, 0, 0.4, 0.3, 1, true);

  [["X", 0.25, 2.5, 0.5], ["B", 0.25, 2.5, 1.4], ["W", 0.3, 2.5, 2.6], ["H1", 0.2, 2.75, 3.3], ["P", RW - 0.25, 2.5, 0.5], ["CH", RW - 0.25, 2.5, 1.4],
   ["OK", RW - 0.25, 2.5, 2.78], ["BK", RW - 0.25, 2.5, 4.15], ["H2", RW - 0.2, 2.75, 3.4], ["D", 2.0, 1.25, 1.8], ["C", 1.6, 2.02, RL + CD - 0.3], ["H3", 1.6, 2.75, RL - 0.1],
   ["Attic · A", -0.2, 1.85, 2.65], ["AF", -0.2, 0.7, 1.65], ["Window", RW / 2, 2.25, 0.08], ["Door", 3.3, 2.2, RL - 0.08]].forEach(a => label(...a));

  // all the books as one instanced mesh
  scene.updateMatrixWorld(true);
  const inst = new THREE.InstancedMesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xffffff }), bookList.length);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), col = new THREE.Color();
  bookList.forEach(([g, x, y, z, w, h, d], i) => {
    M.compose(P.set(x, y, z), Q.identity(), S.set(w, h, d)).premultiply(g.matrixWorld); inst.setMatrixAt(i, M);
    inst.setColorAt(i, col.setHex(SPINES[Math.floor(rand() * SPINES.length)]).offsetHSL(0, 0, (rand() - 0.5) * 0.08));
  });
  scene.add(inst);

  const draw = () => renderer.render(scene, camera);
  const VIEWS = {
    all: [[RW / 2 - 0.5, 5.4, -4.6], [RW / 2 - 0.5, 0.7, RL / 2 + 0.3]],
    attic: [[3.5, 1.75, 2.3], [0, 1.05, 2.3]],
    oak: [[0.5, 1.75, 2.35], [RW, 1.05, 2.35]],
    closet: [[1.6, 1.9, 1.6], [1.6, 0.85, RL + 0.6]],
    nook: [[-2.9, 2.0, 3.2], [0, 0.7, 2.4]],
    top: [[RW / 2 - 0.6, 11, RL / 2 + 0.01], [RW / 2 - 0.6, 0, RL / 2]],
  };
  function view(name) { const [p, t] = VIEWS[name] || VIEWS.all; camera.position.set(...p); controls.target.set(...t); controls.update(); draw(); }
  function resize() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(); }
  controls.addEventListener("change", draw);

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hot = null, down = null;
  function hit(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera);
    const h = ray.intersectObjects(picks, false)[0]; return h ? h.object : null;
  }
  function hover(e) {
    const p = e ? hit(e) : null;
    if (p !== hot) { if (hot) hot.material.opacity = 0; hot = p; if (hot) hot.material.opacity = 0.45; draw(); }
    renderer.domElement.style.cursor = hot ? "pointer" : "grab"; tip.hidden = !hot;
    if (hot) { const r = el.getBoundingClientRect(), c = hot.userData.code; tip.textContent = `${c} · ${counts[c] || 0} books`;
      tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 150) + "px"; tip.style.top = e.clientY - r.top + 14 + "px"; }
  }
  renderer.domElement.addEventListener("pointermove", e => { if (!down) hover(e); });
  renderer.domElement.addEventListener("pointerleave", () => hover(null));
  renderer.domElement.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", e => {
    const still = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5; down = null;
    if (still) { const p = hit(e); if (p) onPick(p.userData.code); }
  });
  addEventListener("resize", resize);
  view("all"); resize();
  return { view, resize, shelves: picks.length, books: bookList.length };
}
