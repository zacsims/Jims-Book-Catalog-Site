// 3D model of the library for the Shelf map tab, laid out from the overview photos.
// Sizes are estimates, not measurements. Every catalogued book is one block, in its real spine colour.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const RW = 3.7, RL = 4.5;                      // x: attic-door wall (0) to oak wall; z: window wall (0) to closet wall
const KH = 2.3, CT = 2.72, SL = 1.0;           // knee-wall height, flat ceiling height, how far in the slope runs
const C0 = 0.7, C1 = 2.4, COH = 2.0, CD = 0.8; // closet opening and depth
const CI0 = 0.55, CI1 = 2.55;                  // closet interior, a little wider than the opening
const EX0 = RW + 1.9, EZ0 = 0.5, EW = 3.3, ED = 3.3, EH = 2.45, EX1 = EX0 + EW, EZ1 = EZ0 + ED;   // Engineering library: a separate room, drawn beside the office
const AD0 = RL - 1.1, AD1 = RL - 0.35, ADH = 1.35;   // attic door on the west wall
const FALLBACK = [0xf4f1ea, 0x1d1d1f, 0xb03a2e, 0x2c5f9e, 0xd9822b, 0xe2b93b, 0x2e7d5b, 0x7f8c8d, 0x6c4a8a, 0xe8dcc4, 0x34495e];

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function init(el, books, spines, onPick) {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const tip = document.createElement("div"); tip.className = "tip3d"; tip.hidden = true; el.appendChild(tip);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(v("--panel") || "#fffdf8");
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = Math.PI / 2 - 0.02; controls.minDistance = 0.4; controls.maxDistance = 22;

  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xb7a58c, 1.55));
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.5); sun.position.set(RW / 2 + 0.9, 7, RL / 2 - 1.6); sun.target.position.set(RW / 2 - 0.3, 0, RL / 2 + 0.2);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 16 }); sun.shadow.camera.updateProjectionMatrix(); scene.add(sun, sun.target);
  const lamp = new THREE.PointLight(0xffd9a0, 5, 7, 1.6); lamp.position.set(RW / 2, CT - 0.3, RL / 2); scene.add(lamp);
  const lamp2 = new THREE.PointLight(0xfff1d8, 5, 7, 1.6); lamp2.position.set(EX0 + EW / 2, EH - 0.25, EZ0 + ED / 2); scene.add(lamp2);

  const mats = {};
  const mat = (c, o) => o ? new THREE.MeshLambertMaterial({ color: c, ...o }) : (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const rand = rng(11), bookList = [];
  const WOOD = { birch: 0xd8bf94, walnut: 0xa9814f, cherry: 0x7a2f22, oak: 0xb07a3a, black: 0x222222, white: 0xf3f1ea, chrome: 0xb8bcc0, mahogany: 0x4b1d1a };

  function box(g, x, y, z, w, h, d, material, shadow = true) {
    if (!shadow) {                                   // flat fixture on a wall: one-sided, so it vanishes with its wall when seen from behind
      const q = new THREE.Mesh(unitPlane, material); q.scale.set(w, h, 1); q.position.set(x + w / 2, y + h / 2, z + d); q.receiveShadow = true; g.add(q); return q;
    }
    const m = new THREE.Mesh(unitBox, material); m.scale.set(w, h, d); m.position.set(x + w / 2, y + h / 2, z + d / 2);
    m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
  }
  function place(x, z, turn) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); return g; }

  // books by shelf, in the order they sit (photo order, then left to right within the photo)
  const byShelf = {};
  books.forEach(b => (byShelf[b.shelf] ||= []).push(b));
  for (const s in byShelf) byShelf[s].sort((a, b) => spines.k[a.i] - spines.k[b.i]);

  // one row of books on a surface at height y between x0 and x1; zf is the front edge the spines line up on
  function row(g, list, x0, x1, y, clear, zf, depth, allFlat) {
    const perPile = Math.max(1, Math.floor(clear / 0.027)), items = [];
    for (const b of list) {
      if (allFlat || spines.f[b.i]) {
        const last = items[items.length - 1];
        if (last && last.pile && last.pile.length < perPile) last.pile.push(b); else items.push({ w: 0.19 + rand() * 0.05, pile: [b] });
      } else items.push({ w: 0.017 + rand() * 0.02, b });
    }
    const natural = items.reduce((s, it) => s + it.w, 0), W = x1 - x0, k = natural > W ? W / natural : Math.min(1.2, W / natural);
    let x = x0 + (allFlat ? (W - natural * k) / 2 : 0);
    for (const it of items) {
      const w = it.w * k;
      if (it.pile) {
        const t = Math.min(0.03, clear / it.pile.length);
        it.pile.forEach((b, n) => { const bw = w * (0.8 + rand() * 0.18), bd = Math.min(depth, 0.15 + rand() * 0.04);
          bookList.push([g, x + w / 2 + (rand() - 0.5) * 0.012, y + (it.pile.length - 1 - n) * t + t / 2, zf - bd / 2 - 0.008 - rand() * 0.01, bw, t * 0.93, bd, b.i]); });
      } else {
        const h = Math.min(clear * 0.97, 0.185 + rand() * 0.07), bd = Math.min(depth, 0.125 + rand() * 0.05);
        bookList.push([g, x + w / 2, y + h / 2, zf - bd / 2 - 0.006 - rand() * 0.012, w * 0.93, h, bd, it.b.i]);
      }
      x += w;
    }
  }
  function shelf(g, code, x0, x1, y, clear, d, allFlat = false) {
    const list = byShelf[code] || [], back = list.filter(b => b.layer === "back"), front = list.filter(b => b.layer !== "back");
    if (back.length) { row(g, front, x0, x1, y, clear, d, d / 2 - 0.01, allFlat); row(g, back, x0, x1, y, clear, d / 2, d / 2 - 0.01, allFlat); }
    else row(g, front, x0, x1, y, clear, d, d - 0.02, allFlat);
  }
  // wooden bookcase: bays side by side, each a list of shelf codes from the top down; `top` = books on top
  function bookcase(g, { w, h, d, colour, bays, top, piles }) {
    const m = mat(colour), T = 0.022, base = 0.08, bw = w / bays.length;
    box(g, -w / 2, 0, 0, w, h, 0.01, m); box(g, -w / 2, 0, 0, T, h, d, m); box(g, w / 2 - T, 0, 0, T, h, d, m); box(g, -w / 2, h - T, 0, w, T, d, m);
    box(g, -w / 2 + T, 0, d - 0.03, w - 2 * T, base - T, 0.02, m);
    for (let b = 1; b < bays.length; b++) box(g, -w / 2 + b * bw - T / 2, 0, 0, T, h, d, m);
    bays.forEach((codes, b) => {
      const step = (h - base - T) / codes.length;
      codes.forEach((code, i) => {
        const y = base + (codes.length - 1 - i) * step;
        box(g, -w / 2 + b * bw, y - T, 0, bw, T, d, m);
        shelf(g, code, -w / 2 + b * bw + T + 0.004, -w / 2 + (b + 1) * bw - T - 0.004, y, step - T - 0.008, d);
      });
    });
    if (top) shelf(g, top, -w / 2 + 0.01, w / 2 - 0.01, h, 0.3, d, !!piles);
  }
  // open metal rack: four posts and thin shelves at the given heights (top down); the top shelf is open above
  function rack(g, { w, d, colour, posts, codes, ys, top, wire }) {
    const m = mat(colour), P = 0.022;
    for (const [px, pz] of [[-w / 2, 0], [w / 2 - P, 0], [-w / 2, d - P], [w / 2 - P, d - P]]) box(g, px, 0, pz, P, posts, P, m);
    codes.forEach((code, i) => {
      const y = ys[i], clear = i === 0 ? 0.3 : ys[i - 1] - y - 0.02;
      if (wire) { box(g, -w / 2, y - 0.03, 0, w, 0.03, 0.012, m); box(g, -w / 2, y - 0.03, d - 0.012, w, 0.03, 0.012, m); box(g, -w / 2, y - 0.008, 0, w, 0.008, d, mat(0xd5d8da)); }
      else box(g, -w / 2, y - 0.015, 0, w, 0.015, d, m);
      shelf(g, code, -w / 2 + P + 0.005, w / 2 - P - 0.005, y, clear, d);
    });
    if (top) shelf(g, top, -w / 2 + 0.01, w / 2 - 0.01, posts, 0.3, d);
  }
  // white shelf high on a wall, on brackets
  function wallShelf(g, code, x0, x1, y, d = 0.26) {
    const m = mat(WOOD.white);
    box(g, x0, y - 0.03, 0, x1 - x0, 0.03, d, m);
    const n = Math.max(2, Math.round((x1 - x0) / 0.9));
    for (let i = 0; i < n; i++) { const x = x0 + 0.25 + i * ((x1 - x0 - 0.5) / (n - 1)); box(g, x, y - 0.22, 0, 0.035, 0.19, 0.03, m); box(g, x, y - 0.065, 0, 0.035, 0.035, d * 0.85, m);
      const br = box(g, x, y - 0.14, 0.02, 0.03, 0.03, 0.2, m); br.rotation.x = -0.75; }
    shelf(g, code, x0 + 0.01, x1 - 0.01, y, 0.28, d);
  }
  const seq = (u, n) => Array.from({ length: n }, (_, i) => `${u}-${i + 1}`);

  // ---- room shell: single-sided, so whichever walls and ceiling face away from you disappear ----
  const wallM = mat(0x7d8468), trimM = mat(0xf4f2ec), ceilM = mat(0xe9e6df), doorM = mat(0xfaf9f5);
  function shapeWall(pts, holes, x, z, turn, m = wallM) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const w = new THREE.Mesh(new THREE.ShapeGeometry(s), m); w.position.set(x, 0, z); w.rotation.y = turn; w.receiveShadow = true; scene.add(w); return w;
  }
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  const gable = [[0, 0], [RW, 0], [RW, KH], [RW - SL, CT], [SL, CT], [0, KH]];
  shapeWall(gable, [], 0, 0, 0);                                                                   // window wall
  shapeWall(gable, [rect(RW - C1, 0.001, RW - C0, COH)], RW, RL, Math.PI);                         // closet wall
  shapeWall(rect(0, 0, RL, KH), [rect(RL - AD1, 0.001, RL - AD0, ADH)], 0, RL, Math.PI / 2);       // attic-door wall
  shapeWall(rect(0, 0, RL, KH), [], RW, 0, -Math.PI / 2);                                          // oak wall
  const centre = new THREE.Vector3(RW / 2, 1.2, RL / 2);
  function quad(a, b, c, d, m, toward = centre) {
    const A = new THREE.Vector3(...a), n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), A).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), A));
    const flip = n.dot(new THREE.Vector3().subVectors(toward, A)) < 0, p = flip ? [a, d, c, b] : [a, b, c, d];
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3)); g.computeVertexNormals();
    const q = new THREE.Mesh(g, m); q.receiveShadow = true; scene.add(q); return q;
  }
  quad([0, KH, 0], [0, KH, RL], [SL, CT, RL], [SL, CT, 0], ceilM); quad([RW, KH, 0], [RW, KH, RL], [RW - SL, CT, RL], [RW - SL, CT, 0], ceilM);
  quad([SL, CT, 0], [SL, CT, RL], [RW - SL, CT, RL], [RW - SL, CT, 0], ceilM);
  // floor with planks, and the rug under the desk
  const fc = document.createElement("canvas"); fc.width = fc.height = 512; const fk = fc.getContext("2d"), fr = rng(3);
  for (let i = 0; i < 16; i++) { let x = -fr() * 200; while (x < 512) { const len = 150 + fr() * 220, l = 60 + fr() * 9; fk.fillStyle = `hsl(${31 + fr() * 5} ${42 + fr() * 10}% ${l}%)`; fk.fillRect(x, i * 32, len, 32); fk.fillStyle = "rgba(60,35,10,.35)"; fk.fillRect(x, i * 32, 1.5, 32); x += len; } fk.fillStyle = "rgba(60,35,10,.3)"; fk.fillRect(0, i * 32, 512, 1.2); }
  const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(2.2, 2.8); ft.colorSpace = THREE.SRGBColorSpace;
  const floorM = new THREE.MeshLambertMaterial({ map: ft });
  const flat = (x0, z0, x1, z1, y, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; scene.add(p); return p; };
  flat(0, 0, RW, RL, 0, floorM); flat(CI0, RL, CI1, RL + CD, 0, floorM);
  const rc = document.createElement("canvas"); rc.width = 256; rc.height = 384; const rk = rc.getContext("2d");
  rk.fillStyle = "#7c2a2c"; rk.fillRect(0, 0, 256, 384); rk.strokeStyle = "#1f2a44"; rk.lineWidth = 14; rk.strokeRect(14, 14, 228, 356); rk.strokeStyle = "#d9c7a0"; rk.lineWidth = 3; rk.strokeRect(28, 28, 200, 328);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) { rk.fillStyle = (i + j) % 2 ? "#a8443c" : "#293556"; rk.beginPath(); rk.ellipse(52 + i * 38, 56 + j * 39, 9, 12, 0, 0, 7); rk.fill(); }
  const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; flat(0.75, 0.75, RW - 0.75, 3.3, 0.006, new THREE.MeshLambertMaterial({ map: rt }));
  // window, white trim
  const north = place(0, 0, 0);
  box(north, 1.05, 0.95, 0, 1.6, 1.25, 0.03, trimM, false); box(north, 1.11, 1.01, 0.012, 1.48, 1.13, 0.025, mat(0xcfe4f2), false);
  box(north, 1.84, 1.01, 0.02, 0.03, 1.13, 0.025, trimM, false); box(north, 1.11, 1.56, 0.02, 1.48, 0.03, 0.025, trimM, false);
  // room door (closed) on the closet wall at the oak end, closet frame and its folded-back bifold doors
  const south = place(RW, RL, Math.PI);                                       // local x = RW - world x, local z into the room
  box(south, 0.38, 0, 0, 0.84, 2.06, 0.02, trimM, false); box(south, 0.42, 0, 0.005, 0.76, 2.02, 0.03, doorM, false);
  for (const [px, py, pw, ph] of [[0.48, 1.1, 0.27, 0.8], [0.83, 1.1, 0.27, 0.8], [0.48, 0.15, 0.27, 0.8], [0.83, 0.15, 0.27, 0.8]]) box(south, px, py, 0.03, pw, ph, 0.008, mat(0xeceae3), false);
  box(south, 0.46, 0.95, 0.035, 0.04, 0.04, 0.05, mat(0xc9a84a), false);
  box(south, RW - C1 - 0.07, 0, 0, 0.07, COH + 0.07, 0.03, trimM, false); box(south, RW - C0, 0, 0, 0.07, COH + 0.07, 0.03, trimM, false); box(south, RW - C1 - 0.07, COH, 0, C1 - C0 + 0.14, 0.09, 0.03, trimM, false);
  for (const lx of [RW - C1 - 0.09, RW - C1 - 0.045, RW - C0 + 0.01, RW - C0 + 0.055]) box(south, lx, 0.02, 0.03, 0.035, COH - 0.04, 0.42, doorM);
  // closet interior
  const cw = mat(0xeeece6);
  shapeWall(rect(0, 0, CI1 - CI0, 2.25), [], CI1, RL + CD, Math.PI, cw); shapeWall(rect(0, 0, CD, 2.25), [], CI0, RL + CD, Math.PI / 2, cw); shapeWall(rect(0, 0, CD, 2.25), [], CI1, RL, -Math.PI / 2, cw);
  quad([CI0, 2.25, RL], [CI1, 2.25, RL], [CI1, 2.25, RL + CD], [CI0, 2.25, RL + CD], cw, new THREE.Vector3(1.5, 1, RL + 0.4));
  const cl = place((CI0 + CI1) / 2, RL + CD, Math.PI), hw = (CI1 - CI0) / 2, wm = mat(WOOD.white), cd = 0.3;
  const board = (x0, x1, y) => box(cl, x0, y - 0.02, 0, x1 - x0, 0.02, cd, wm);
  board(-hw, hw, 1.8); shelf(cl, "C-TOP", -hw + 0.02, hw - 0.02, 1.8, 0.24, cd);
  box(cl, -0.012, 0.95, 0, 0.024, 0.85, cd, wm);
  [1.52, 1.235, 0.95].forEach((y, i) => { board(-hw, 0, y); shelf(cl, `CL-${i + 1}`, -hw + 0.02, -0.02, y, 0.26, cd); });
  [1.585, 1.375, 1.165, 0.95].forEach((y, i) => { board(0, hw, y); shelf(cl, `CR-${i + 1}`, 0.02, hw - 0.02, y, 0.19, cd); });
  board(-hw, hw, 0.64); shelf(cl, "CB-1", -hw + 0.02, hw - 0.02, 0.64, 0.28, cd);
  board(-hw + 0.3, hw, 0.32); shelf(cl, "CB-2", -hw + 0.32, hw - 0.02, 0.32, 0.29, cd);
  shelf(cl, "CB-3", -hw + 0.32, hw - 0.3, 0.001, 0.29, cd);
  shelf(place(CI1 - 0.02, RL + CD - 0.22, -Math.PI / 2), "CFL", -0.2, 0.2, 0, 0.62, 0.26, true);      // left corner as you face the closet
  shelf(place(CI0 + 0.24, RL + CD - 0.34, Math.PI), "CFR", -0.2, 0.2, 0, 0.45, 0.26, true);           // right, in front of the floor row
  wallShelf(south, "H3", RW - C1 - 0.15, RW - C0 + 0.15, 2.14, 0.24);

  // ---- wall with the attic door (west). Units face +x; local x runs toward the window ----
  const west = z => place(0, z, Math.PI / 2);
  rack(west(RL - 1.97), { w: 1.5, d: 0.46, colour: WOOD.chrome, posts: 1.22, codes: seq("W", 4), ys: [1.15, 0.79, 0.43, 0.08], wire: true });
  bookcase(west(RL - 3.15), { w: 0.8, h: 1.8, d: 0.29, colour: WOOD.birch, bays: [seq("B", 6)], top: "B-TOP" });
  bookcase(west(RL - 3.97), { w: 0.8, h: 1.8, d: 0.29, colour: WOOD.birch, bays: [seq("X", 6)], top: "X-TOP" });
  wallShelf(west(RL / 2), "H1", -RL / 2 + 0.55, RL / 2 - 0.08, 2.0);
  const wj = place(0, RL, Math.PI / 2);                                       // local x = RL - z
  box(wj, RL - AD1 - 0.06, 0, 0, 0.06, ADH + 0.06, 0.025, trimM, false); box(wj, RL - AD0, 0, 0, 0.06, ADH + 0.06, 0.025, trimM, false); box(wj, RL - AD1 - 0.06, ADH, 0, AD1 - AD0 + 0.12, 0.07, 0.025, trimM, false);
  box(wj, RL - AD1 - 0.035, 0.03, 0.02, 0.035, ADH - 0.05, AD1 - AD0 - 0.04, doorM);                  // door leaf, swung open toward the closet
  // ---- wall with the long oak bookcase (east). Units face -x; local x runs away from the window ----
  const east = z => place(RW, z, -Math.PI / 2);
  bookcase(east(0.5), { w: 0.76, h: 1.78, d: 0.29, colour: WOOD.walnut, bays: [seq("P", 6)], top: "P-TOP" });
  bookcase(east(1.3), { w: 0.8, h: 1.85, d: 0.3, colour: WOOD.cherry, bays: [seq("CH", 6)], top: "CH-TOP" });
  bookcase(east(2.63), { w: 1.82, h: 1.45, d: 0.3, colour: WOOD.oak, bays: [seq("OKL", 5), seq("OKR", 5)], top: "OK-TOP" });
  const bk = east(3.97);
  rack(bk, { w: 0.8, d: 0.3, colour: WOOD.black, posts: 1.6, codes: seq("BK", 5), ys: [1.3, 0.99, 0.68, 0.37, 0.06], top: "BK-TOP" });
  box(bk, -0.4, 1.585, 0, 0.8, 0.015, 0.3, mat(WOOD.black));
  wallShelf(east(RL / 2), "H2", -RL / 2 + 0.08, RL / 2 - 0.75, 2.0);
  // ---- desk, chair, and the low bookcase between the desk and the window ----
  const dk = place(RW / 2, 1.27, 0), dm = mat(0x8a4a2a);
  box(dk, -0.8, 0.72, 0, 1.6, 0.04, 0.75, dm); box(dk, -0.8, 0, 0, 0.42, 0.72, 0.72, dm); box(dk, 0.38, 0, 0, 0.42, 0.72, 0.72, dm); box(dk, -0.38, 0.3, 0, 0.76, 0.42, 0.02, dm);
  box(dk, 0.25, 0.76, 0.2, 0.32, 0.015, 0.22, mat(0x9a9da1)); const lid = box(dk, 0.25, 0.76, 0.2, 0.32, 0.21, 0.012, mat(0x2a2c30)); lid.rotation.x = 0.25; lid.position.z -= 0.03;
  box(dk, -0.62, 0.76, 0.12, 0.09, 0.02, 0.09, mat(0x333333)); box(dk, -0.585, 0.78, 0.155, 0.02, 0.3, 0.02, mat(0x333333)); box(dk, -0.66, 1.06, 0.08, 0.17, 0.11, 0.17, mat(0xf2e3bd, { emissive: 0x6b5a2a }));
  bookcase(place(RW / 2, 1.25, Math.PI), { w: 1.8, h: 0.86, d: 0.3, colour: WOOD.mahogany, bays: [seq("DL", 3), seq("DM", 3), seq("DR", 3)] });
  const ch = place(RW / 2 + 0.05, 2.32, 0.15), lm = mat(0x5a1f1c), blk = mat(0x222222);
  box(ch, -0.28, 0.4, -0.27, 0.56, 0.12, 0.54, lm); box(ch, -0.27, 0.5, 0.2, 0.54, 0.72, 0.11, lm); box(ch, -0.33, 0.5, -0.22, 0.06, 0.2, 0.42, lm); box(ch, 0.27, 0.5, -0.22, 0.06, 0.2, 0.42, lm);
  box(ch, -0.03, 0.08, -0.03, 0.06, 0.32, 0.06, blk); box(ch, -0.28, 0.03, -0.03, 0.56, 0.05, 0.06, blk); box(ch, -0.03, 0.03, -0.28, 0.06, 0.05, 0.56, blk);
  const fx = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, 7, Math.PI / 2, Math.PI / 2), mat(0xfff3d6, { emissive: 0xc9a25a })); fx.position.set(RW / 2, CT + 0.01, RL / 2); fx.scale.y = 0.55; scene.add(fx);

  // ---- attic, through the small door: shelves on the back of the wire-rack wall, under a roof that slopes down toward the window end ----
  const AW = 2.0, az0 = 0.9, osb = mat(0xc49a5c), roofY = z => 0.55 + (z - az0) * 0.62;
  flat(-AW, az0, 0, RL, 0.001, mat(0xb08a56));
  shapeWall([[0, 0], [RL - az0, 0], [RL - az0, roofY(RL)], [0, roofY(az0)]], [rect(AD0 - az0, 0.001, AD1 - az0, ADH)], 0, az0, -Math.PI / 2, osb);
  quad([-AW, roofY(az0), az0], [0, roofY(az0), az0], [0, roofY(RL), RL], [-AW, roofY(RL), RL], mat(0xa87c45), new THREE.Vector3(-1, 0.3, 3));
  quad([-AW, 0, RL], [0, 0, RL], [0, roofY(RL), RL], [-AW, roofY(RL), RL], osb, new THREE.Vector3(-1, 0.5, 3));
  const at = place(-0.001, 2.62, -Math.PI / 2);                                 // local x runs toward the closet end (viewer's right)
  for (const x of [-0.5, 0.1, 0.62]) box(at, x, 0.1, 0, 0.02, 1.4, 0.012, mat(0xb9b4a8), false);
  [[1.42, 0.05, 0.75], [1.13, -0.35, 0.75], [0.84, -0.75, 0.75], [0.55, -0.75, 0.75], [0.26, -0.75, 0.75]].forEach(([y, x0, x1], i) => {
    box(at, x0, y - 0.018, 0, x1 - x0, 0.018, 0.28, wm); shelf(at, `A-${i + 1}`, x0 + 0.01, x1 - 0.01, y, i === 0 ? 0.2 : 0.26, 0.28, i === 0); });
  shelf(place(-0.001, 2.62 - 0.75 - 0.3, -Math.PI / 2), "AF", -0.14, 0.14, 0, 0.4, 0.26, true);

  // ---- Engineering library: a separate room. Facing the three brown bookcases, the grey one is on the left wall, the window on the right ----
  {
    const ew = mat(0xf1efe9), ec = new THREE.Vector3(EX0 + EW / 2, 1.2, EZ0 + ED / 2), BROWN = 0x6a3d28, GREY = 0x6b625c;
    const CL0 = ED - 1.52, CL1 = ED - 0.92, RD0 = 0.35, RD1 = 1.17;          // closet door and room door, measured along the left wall from the front
    shapeWall(rect(0, 0, EW, EH), [], EX0, EZ0, 0, ew);                                                // front wall
    shapeWall(rect(0, 0, EW, EH), [], EX1, EZ1, Math.PI, ew);                                          // wall with the brown bookcases
    shapeWall(rect(0, 0, ED, EH), [], EX0, EZ1, Math.PI / 2, ew);                                      // window wall
    shapeWall(rect(0, 0, ED, EH), [], EX1, EZ0, -Math.PI / 2, ew);                                     // wall with the doors and the grey bookcase
    quad([EX0, EH, EZ0], [EX1, EH, EZ0], [EX1, EH, EZ1], [EX0, EH, EZ1], ceilM, ec);
    flat(EX0, EZ0, EX1, EZ1, 0, mat(0xe4ddcf));
    for (const [lx, lz] of [[0.3, 0.3], [0.7, 0.7]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), mat(0xfff6dc, { emissive: 0xd8c08a })); d.rotation.x = Math.PI / 2; d.position.set(EX0 + EW * lx, EH - 0.004, EZ0 + ED * lz); scene.add(d); }
    [["EL", 0.76], ["EM", 1.57], ["ER", 2.38]].forEach(([u, off]) =>
      bookcase(place(EX1 - off, EZ1, Math.PI), { w: 0.8, h: 1.83, d: 0.3, colour: BROWN, bays: [seq(u, 5)], top: u + "-TOP", piles: true }));
    bookcase(place(EX1, EZ1 - 0.42, -Math.PI / 2), { w: 0.76, h: 1.8, d: 0.3, colour: GREY, bays: [seq("EG", 6)] });
    const lw = place(EX1, EZ0, -Math.PI / 2);                                  // local x runs from the front wall toward the brown bookcases
    for (const [a, b, hgt] of [[CL0, CL1, 2.0], [RD0, RD1, 2.03]]) {
      box(lw, a - 0.07, 0, 0, b - a + 0.14, hgt + 0.07, 0.02, trimM, false); box(lw, a, 0, 0.005, b - a, hgt, 0.03, doorM, false);
      const pw = b - a - 0.2; box(lw, a + 0.1, 1.08, 0.03, pw, hgt - 1.2, 0.008, mat(0xeceae3), false); box(lw, a + 0.1, 0.14, 0.03, pw, 0.8, 0.008, mat(0xeceae3), false);
      box(lw, a + 0.05, 0.96, 0.035, 0.035, 0.09, 0.05, mat(0xc9a84a), false);
    }
    box(lw, CL0 - 0.07, 2.1, 0, CL1 - CL0 + 0.14, 0.33, 0.02, trimM, false);                           // louvred panel over the closet door
    for (let i = 0; i < 5; i++) box(lw, CL0 + 0.08, 2.15 + i * 0.045, 0.025, CL1 - CL0 - 0.16, 0.02, 0.008, mat(0x6f6c66), false);
    const wn = place(EX0, EZ1, Math.PI / 2);                                   // local x runs from the brown wall toward the front
    box(wn, 0.95, 0.95, 0, 1.6, 1.25, 0.03, trimM, false); box(wn, 1.01, 1.01, 0.012, 1.48, 1.13, 0.025, mat(0xcfe4f2), false); box(wn, 1.01, 1.4, 0.02, 1.48, 0.74, 0.03, mat(0xe7e5e0), false);
    const fl = place(EX0, EZ0, 0), cab = mat(0xdedbd3), frame = mat(0x1c1a1a);
    box(fl, 0.06, 0, ED - 1.3, 0.5, 0.7, 0.72, cab); box(fl, 0.06, 0.705, ED - 1.3, 0.5, 0.7, 0.72, mat(0xe9e7e1));     // two stacked white cabinets
    box(fl, 0.06, 0, ED - 2.08, 0.48, 0.74, 0.72, mat(0x7a4a2c));                                                        // wooden dresser under the window
    box(fl, 0.9, 0.24, 0.08, 1.7, 0.1, 0.8, frame); box(fl, 0.9, 0.34, 0.1, 1.7, 0.12, 0.76, mat(0x7c3b30)); box(fl, 0.9, 0.34, 0.06, 1.7, 0.5, 0.06, frame);  // futon
    for (const fx of [0.9, 2.54]) for (const fz of [0.08, 0.82]) box(fl, fx, 0, fz, 0.06, 0.24, 0.06, frame);
  }

  // ---- pennants on the office wall by the closet: Giants, 49ers, Grateful Dead, Cal ----
  function pennant(g, x, y, w, text, fill, edge, ink, dye) {
    const c = document.createElement("canvas"); c.width = 384; c.height = 144; const k = c.getContext("2d");
    k.beginPath(); k.moveTo(4, 4); k.lineTo(380, 72); k.lineTo(4, 140); k.closePath();
    if (dye) { const gr = k.createRadialGradient(110, 72, 4, 110, 72, 290); ["#f4d03f", "#e67e22", "#c0392b", "#7d3c98", "#2471a3"].forEach((col, i) => gr.addColorStop(i / 4, col)); k.fillStyle = gr; } else k.fillStyle = fill;
    k.fill(); k.save(); k.clip(); k.fillStyle = edge; k.fillRect(0, 0, 26, 144); k.restore();
    k.fillStyle = ink; k.font = `700 ${text.length > 8 ? 30 : 44}px Georgia, serif`; k.textBaseline = "middle"; k.fillText(text, 40, 74, 250);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(unitPlane, new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.5 }));
    m.scale.set(w, w * 0.375, 1); m.position.set(x + w / 2, y, 0.012); m.rotation.z = (rand() - 0.5) * 0.12; g.add(m);
  }
  pennant(south, 0.42, 2.34, 0.4, "GIANTS", "#1d1d1b", "#f4793b", "#f4793b");
  pennant(south, 0.84, 2.3, 0.4, "NINERS", "#a71930", "#b3995d", "#e6cf96");
  pennant(south, RW - 0.6, 1.82, 0.44, "GRATEFUL DEAD", "", "#f3ead2", "#fffaf0", true);
  pennant(south, RW - 0.6, 1.58, 0.44, "GO BEARS", "#041e42", "#fdb515", "#fdb515");

  // labels
  function label(text, x, y, z) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 96; const k = c.getContext("2d");
    k.font = "600 44px -apple-system, Segoe UI, Helvetica, Arial, sans-serif"; const tw = Math.min(244, k.measureText(text).width + 28);
    k.fillStyle = "rgba(28,26,22,.86)"; k.beginPath(); k.roundRect((256 - tw) / 2, 18, tw, 60, 14); k.fill();
    k.fillStyle = "#fff"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(text, 128, 50, 224);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, sizeAttenuation: false }));
    s.position.set(x, y, z); s.scale.set(0.1, 0.0375, 1); scene.add(s);
  }
  [["X", 0.35, 2.2, RL - 3.97], ["B", 0.35, 2.2, RL - 3.15], ["W", 0.52, 1.62, RL - 1.97], ["H1", 0.32, 2.42, 1.6], ["P", RW - 0.35, 2.2, 0.5], ["CH", RW - 0.36, 2.25, 1.3],
   ["OK", RW - 0.36, 1.85, 2.63], ["BK", RW - 0.36, 2.0, 3.97], ["H2", RW - 0.32, 2.42, 2.2], ["D", RW / 2, 1.0, 0.92], ["C", (CI0 + CI1) / 2, 2.12, RL + CD - 0.3], ["H3", (C0 + C1) / 2, 2.5, RL - 0.2],
   ["A", -0.2, 1.75, 3.0], ["AF", -0.2, 0.6, 1.57],
   ["EG", EX1 - 0.36, 2.0, EZ1 - 0.42], ["EL", EX1 - 0.76, 2.32, EZ1 - 0.3], ["EM", EX1 - 1.57, 2.32, EZ1 - 0.3], ["ER", EX1 - 2.38, 2.32, EZ1 - 0.3]].forEach(a => label(...a));

  // every book as one instanced mesh, in its own spine colour
  scene.updateMatrixWorld(true);
  const inst = new THREE.InstancedMesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xffffff }), bookList.length);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), col = new THREE.Color(), rowOf = [], base = [];
  bookList.forEach(([g, x, y, z, w, h, d, i], n) => {
    M.compose(P.set(x, y, z), Q.identity(), S.set(w, h, d)).premultiply(g.matrixWorld); inst.setMatrixAt(n, M);
    const c = spines.c[i] || (books[i].unread ? 0x8c8c8c : FALLBACK[Math.floor(rand() * FALLBACK.length)]);
    col.setHex(c); inst.setColorAt(n, col); rowOf.push(i); base.push(c);
  });
  inst.castShadow = inst.receiveShadow = true; scene.add(inst);

  const draw = () => renderer.render(scene, camera);
  const VIEWS = {
    all: [[RW + 0.6, 7.6, -6.2], [RW + 0.7, 0.5, RL / 2 + 0.2]],
    office: [[RW / 2 - 0.6, 5.6, -4.3], [RW / 2 - 0.5, 0.7, RL / 2 + 0.3]],
    eng: [[EX0 + EW / 2 - 0.5, 1.75, EZ0 + 0.15], [EX0 + EW / 2 + 0.25, 1.05, EZ1]],
    stand: [[RW / 2 + 0.1, 1.72, 0.25], [RW / 2 - 0.05, 1.42, RL]],
    attic: [[RW - 0.35, 1.6, 2.5], [0, 1.0, 2.2]],
    oak: [[0.4, 1.6, 2.35], [RW, 1.0, 2.3]],
    closet: [[(C0 + C1) / 2, 1.62, RL - 1.95], [(C0 + C1) / 2, 0.98, RL + 0.6]],
    nook: [[-2.7, 1.5, 3.4], [0, 0.75, 2.5]],
    top: [[RW + 0.7, 13.5, RL / 2 + 0.01], [RW + 0.7, 0, RL / 2]],
  };
  function view(name) { const [p, t] = VIEWS[name] || VIEWS.all; camera.position.set(...p); controls.target.set(...t); controls.update(); draw(); }
  function resize() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(); }
  controls.addEventListener("change", draw);

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hot = -1, down = null;
  function hit(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera);
    const h = ray.intersectObject(inst, false)[0]; return h ? h.instanceId : -1;
  }
  function hover(e) {
    const n = e ? hit(e) : -1;
    if (n !== hot) {
      if (hot >= 0) inst.setColorAt(hot, col.setHex(base[hot]));
      hot = n; if (hot >= 0) inst.setColorAt(hot, col.setHex(0xffc400));
      inst.instanceColor.needsUpdate = true; draw();
    }
    renderer.domElement.style.cursor = hot >= 0 ? "pointer" : "grab"; tip.hidden = hot < 0;
    if (hot >= 0) { const r = el.getBoundingClientRect(), b = books[rowOf[hot]];
      tip.textContent = (b.unread ? "Unreadable spine" : b.title + (b.author ? " · " + b.author : "")) + " · " + b.shelf;
      tip.style.left = Math.max(4, Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 6)) + "px"; tip.style.top = e.clientY - r.top + 16 + "px"; }
  }
  renderer.domElement.addEventListener("pointermove", e => { if (!down) hover(e); });
  renderer.domElement.addEventListener("pointerleave", () => hover(null));
  renderer.domElement.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", e => {
    const still = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5; down = null;
    if (still) { const n = hit(e); if (n >= 0) onPick(books[rowOf[n]]); }
  });
  addEventListener("resize", resize);
  view("all"); resize();
  return { view, resize, books: bookList.length };
}
