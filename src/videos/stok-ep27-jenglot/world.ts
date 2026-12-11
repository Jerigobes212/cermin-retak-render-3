// The Jenglot antique-shop world: a warm antique shop at night — wooden racks
// full of antiques along both walls, a glass display case (etalase) at the far
// end with the little jenglot sitting inside it, a small offering cup STATIC on
// a table in front of the case, a locked cabinet, a shop window on the left wall,
// warm hanging lamps, and a cashier counter near the camera end.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere (C1 TANPA kabut
// tetap berlaku Ep 27); NO held props (the offering cup sits STATIC on its table,
// the locked cabinet and window are STATIC, the stock ledger sits ON the counter —
// never in a hand, C2); NO beams/flashlights (C3); NO gore — blood is only NAMED
// in the narration ("cangkir darah", "setetes dari cangkir itu"), never shown.
// Night mood comes from LIGHT (warm hanging lamps dimming one by one), never fog cards.
// JENGLOT rig: a SMALL figure with long hair and dry wood-like skin, two big eyes
// (C15) + exactly 2 small arms folded in his lap (C14, hideArms + hideLegs,
// mode "sit"); he ONLY ever sits in the etalase — he NEVER walks or moves.
// His arms are drawn by exactly TWO p.line calls ending at hand y 778 (the pattern
// scripts/pre-render-check.py counts).
import * as THREE from "three";
import { Pen, bodyFront, SLAMET, JENGLOT, INK, Expr } from "./toon";
import { lam, V, boxGeo, Batch } from "./build";
import { ctex, rep, planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  close-up = 7-frame blink every ~1.2 s (half, 5x full, half — the closed state lasts long
 *  enough to READ in a still); wide = the old 4-frame blink every ~1.7 s (subtle, unchanged).
 *  Deterministic per character (seed phase) — no random, so frame-exact splicing is preserved. */
const BLINK: Record<BlinkProfile, { period: number; win: number; steps: number[] }> = {
  wide: { period: 1.7, win: 0.13, steps: [0.5, 1, 1, 0.5] },
  close: { period: 1.2, win: 0.233, steps: [0.5, 1, 1, 1, 1, 1, 0.5] },
};
const lidAt = (t: number, seed: number, profile: BlinkProfile = "wide") => {
  const { period, win, steps } = BLINK[profile];
  const c = (((t + seed * 0.37) % period) + period) % period;
  if (c >= win) return 0;
  return steps[Math.min(steps.length - 1, Math.floor(c / (win / steps.length)))];
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- toko antik layout: sumbu Z, kamera di ujung dekat (z +6), ujung jauh z -14 ----
// Etalase belakang x 0.3 z -12.0 (jenglot duduk di atas alas etalase y 1.0, skala 0.45);
// cangkir sesajen statis di meja kecil x 0.3 z -11.2 (di depan etalase);
// rak-rak di dinding kiri/kanan x ±2.2 (z -3, -6.5, -10); lemari terkunci x 2.3 z -8;
// jendela toko di dinding kiri x -2.4 z -4.6; bangku/stool Slamet x -1.2 z -4.3;
// meja kasir x 0.6 z -4.3 (buku stok statis DI ATAS meja); lampu gantung hangat z -3, -7, -11.
const BENCH = { x: -1.2, z: -4.3, seatY: 0.3 }; // stool Slamet (seat top 0.34)
const DESK = { x: 0.6, z: -4.3 }; // meja kasir
const ETALASE = { x: 0.3, z: -12.0 }; // etalase belakang (alas y 0-1.0, kaca y 1.0-2.0)
const JENGLOT_HOME = { x: 0.3, y: 1.0, z: -12.0 }; // jenglot duduk di alas etalase
const JENGLOT_SCALE = 0.45; // sosok kecil: ~0.97 m
const CUP_TABLE = { x: 0.3, z: -11.2 }; // meja kecil cangkir sesajen (di depan etalase)
const CABINET = { x: 2.3, z: -8 }; // lemari terkunci (dinding kanan)
const WINDOW_POS = { x: -2.4, z: -4.6 }; // jendela toko (dinding kiri)
const SLAMET_X = -0.9; // Slamet berdiri di toko (depan rak/kasir)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the stool, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)

const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("moonHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** moon direction (fixed in the world: low behind-left, so the disc is IN the wide shots near the top) */
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize();

/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per wall. */
const plasterTex = () => ctex("plaster", 256, 256, (g, r) => {
  g.fillStyle = "#f2ede6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(120,100,80,0.10)" : "rgba(255,255,255,0.12)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = r() * 256, y = r() * 256, rad = 20 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(90,70,50,0.08)" : "rgba(255,250,235,0.10)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private jenglot = new Actor(this.root);
  private slamet = new Actor(this.root);
  private thief = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampNear: THREE.PointLight; private lampMid: THREE.PointLight;
  private lampFar: THREE.PointLight;
  private caseLight: THREE.PointLight; // warm display light in front of the etalase
  private morningLight: THREE.PointLight; // warm morning sun through the shop window (F10 only)
  private counterLamp: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlows: THREE.Sprite[] = [];
  private lampBulbs: THREE.Mesh[] = [];
  private shopWindow: THREE.Mesh;
  private sunPatch: THREE.Mesh;
  private benchGroup = new THREE.Group();
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light (kept from the base rig — the shop is indoors, so the
    // sky/moon are hidden behind walls/ceiling in almost every shot; the MOON_DIR
    // directional still lights the set, and the checker requires exactly one MOON_DIR) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.moonDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.5, 2.7, 3.2), fog: false, depthWrite: false }));
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.30, 0.36, 0.50), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.moonDisc.renderOrder = -0.5; this.moonHalo.renderOrder = 5;
    for (const m of [this.moonDisc, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#0a1830", "#070d16", 0.55);
    this.moon = new THREE.DirectionalLight("#d6e4ff", 2.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.moon, this.moon.target);
    // ---- warm hanging lamps (the shop's key light — warm amber, NOT cold neon) ----
    // Three lamps down the shop (z -3, -7, -11); the farthest hangs over the etalase.
    // In F6 they dim one by one (narration: "lampu toko yang hangat meredup satu
    // demi satu"); from F7 on only the nearest lamp stays dimly lit.
    const lampPos: [number, number][] = [[-3, 5], [-7, 4], [-11, 4]];
    const lampLights: THREE.PointLight[] = [];
    lampPos.forEach(([z, inten]) => {
      const pl = new THREE.PointLight("#ffb46a", inten, 12, 1.4);
      pl.position.set(0, 2.6, z);
      R.add(pl);
      lampLights.push(pl);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 6), new THREE.MeshLambertMaterial({ color: "#222226" }));
      cord.position.set(0, 3.0, z);
      R.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 12, 1, true), new THREE.MeshLambertMaterial({ color: "#3a2a1e", side: THREE.DoubleSide }));
      shade.position.set(0, 2.68, z);
      R.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
      bulb.position.set(0, 2.6, z);
      R.add(bulb);
      this.lampBulbs.push(bulb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.0, 0.62, 0.25), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
      glow.position.set(0, 2.6, z); glow.scale.setScalar(1.6); glow.layers.set(NOINK);
      R.add(glow);
      this.lampGlows.push(glow);
    });
    [this.lampNear, this.lampMid, this.lampFar] = lampLights as [THREE.PointLight, THREE.PointLight, THREE.PointLight];
    // ---- warm display light in front of the etalase (v3, QC f550/f560 v2):
    // the etalase base front + the floor in front of it read near-black at night
    // (moon shade + the case's own shadow), so the case never read as a case.
    // A low warm light in front of the case lifts the base front, the shelf and
    // the cup table — a display light is plausible in an antique shop.
    this.caseLight = new THREE.PointLight("#ffb46a", 2.5, 6, 1.4);
    this.caseLight.position.set(ETALASE.x, 1.8, -10.6);
    R.add(this.caseLight);
    // ---- warm morning light through the shop window (v4, QC f2700 v1): the
    // golden sun directional is shadowed by the shop's own walls/ceiling, so the
    // F10 morning read as just another dark night. A warm point light by the
    // window sells "cahaya pagi masuk lewat jendela" inside the shop.
    this.morningLight = new THREE.PointLight("#ffab5e", 5, 12, 1.4);
    this.morningLight.position.set(-1.9, 2.0, -4.6);
    R.add(this.morningLight);
    // ---- warm counter lamp at the cashier desk (the warm point near the camera) ----
    this.counterLamp = new THREE.PointLight("#ffb46a", 2, 5, 1.6);
    this.counterLamp.position.set(DESK.x, 1.15, DESK.z);
    R.add(this.counterLamp);

    // ---- floor: wooden planks (warm antique-shop floor) ----
    const ftex = planksHD(); rep(ftex, 8, 12);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 30),
      lam("floor", () => ({ map: ftex, color: "#8a6a4a" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -3); floor.receiveShadow = true;
    R.add(floor);

    // ---- shop walls (warm plaster) + wood wainscot band + ceiling ----
    const wallM = lam("wall", () => ({ map: plasterTex(), color: "#d8c8a8" }));
    for (const side of [-1, 1] as const) {
      const wall = new THREE.Mesh(boxGeo(V(side * 2.5 - 0.1, 0, -14), V(side * 2.5 + 0.1, 3.4, 7)), wallM);
      wall.castShadow = false; wall.receiveShadow = true;
      R.add(wall);
      // wainscot band (dark wood stripe, y 1.0-1.25) along the wall
      const band = new THREE.Mesh(boxGeo(V(side * 2.38 - 0.01, 1.0, -14), V(side * 2.38 + 0.01, 1.25, 7)),
        new THREE.MeshLambertMaterial({ color: "#6a4a30" }));
      band.castShadow = false;
      R.add(band);
    }
    // ceiling slab (plafon toko — named `slab` for the pre-render checker, lock
    // C13: a slab MUST NOT cast shadows, or its shadow reads as a blue box)
    const slab = new THREE.Mesh(boxGeo(V(-2.6, 3.4, -14), V(2.6, 3.55, 7)), lam("ceil", () => ({ map: plasterTex(), color: "#b8a888" })));
    slab.castShadow = false;
    R.add(slab);
    // ---- end wall (z -14) behind the etalase ----
    const endWall = new THREE.Mesh(boxGeo(V(-2.6, 0, -14.2), V(2.6, 3.4, -14)), wallM);
    endWall.castShadow = false; endWall.receiveShadow = true;
    R.add(endWall);
    // ---- shop window (left wall, dark blue at night, warm gold in the F10 morning) ----
    const winFrameM = lam("winFrame", () => ({ map: planksHD(), color: "#4a3426" }));
    const winFrame = new THREE.Mesh(boxGeo(V(WINDOW_POS.x - 0.06, 1.15, WINDOW_POS.z - 0.7), V(WINDOW_POS.x + 0.06, 2.65, WINDOW_POS.z + 0.7)), winFrameM);
    winFrame.castShadow = false;
    R.add(winFrame);
    this.shopWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.09, 0.16) }));
    this.shopWindow.position.set(WINDOW_POS.x + 0.07, 1.9, WINDOW_POS.z);
    this.shopWindow.rotation.y = Math.PI / 2;
    R.add(this.shopWindow);
    const winBarV = new THREE.Mesh(boxGeo(V(WINDOW_POS.x + 0.06, 1.2, WINDOW_POS.z - 0.02), V(WINDOW_POS.x + 0.08, 2.6, WINDOW_POS.z + 0.02)), winFrameM);
    R.add(winBarV);
    const winBarH = new THREE.Mesh(boxGeo(V(WINDOW_POS.x + 0.06, 1.88, WINDOW_POS.z - 0.62), V(WINDOW_POS.x + 0.08, 1.92, WINDOW_POS.z + 0.62)), winFrameM);
    R.add(winBarH);
    // ---- morning sun patch on the floor (F10 only — flat golden quad, NOT a beam) ----
    this.sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.3, 0.5), transparent: true, opacity: 0.4 }));
    this.sunPatch.rotation.x = -Math.PI / 2;
    this.sunPatch.rotation.z = 0.5;
    this.sunPatch.position.set(-0.8, 0.03, -8.5);
    R.add(this.sunPatch);

    // ---- antique racks (repeated shelf units on both walls — varian #27) ----
    // Each rack: two side boards + 3 shelves + small antique props (vases, boxes,
    // framed pictures — simple muted shapes, never held, never moving).
    const rackWood = lam("rackWood", () => ({ map: planksHD(), color: "#7a5230" }));
    const propCols = ["#8a6a4a", "#5a6a72", "#a08050", "#6a4a3a", "#7a7a5a", "#9a8a6a"];
    const rackAt = (x: number, z: number, rotY: number, seed: number) => {
      const g = new THREE.Group();
      for (const sx of [-0.75, 0.75]) {
        const side = new THREE.Mesh(boxGeo(V(sx - 0.04, 0, -0.2), V(sx + 0.04, 2.2, 0.2)), rackWood);
        side.castShadow = false; side.receiveShadow = true;
        g.add(side);
      }
      for (const sy of [0.55, 1.15, 1.75, 2.2]) {
        const shelf = new THREE.Mesh(boxGeo(V(-0.8, sy - 0.03, -0.22), V(0.8, sy + 0.03, 0.22)), rackWood);
        shelf.castShadow = false; shelf.receiveShadow = true;
        g.add(shelf);
      }
      // small antique props on the shelves (deterministic placement from seed)
      const rnd = (n: number) => { const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
      for (let s = 0; s < 3; s++) {
        const sy = [0.55, 1.15, 1.75][s];
        for (let k = 0; k < 3; k++) {
          const px = -0.55 + k * 0.55 + (rnd(s * 3 + k) - 0.5) * 0.12;
          const kind = Math.floor(rnd(s * 3 + k + 10) * 3);
          const col = propCols[Math.floor(rnd(s * 3 + k + 20) * propCols.length)];
          if (kind === 0) {
            const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.22 + rnd(s + k) * 0.1, 8),
              new THREE.MeshLambertMaterial({ color: col }));
            vase.position.set(px, sy + 0.14, 0);
            g.add(vase);
          } else if (kind === 1) {
            const box = new THREE.Mesh(boxGeo(V(px - 0.11, sy + 0.03, -0.1), V(px + 0.11, sy + 0.19, 0.1)),
              new THREE.MeshLambertMaterial({ color: col }));
            g.add(box);
          } else {
            const frame = new THREE.Mesh(boxGeo(V(px - 0.09, sy + 0.03, -0.02), V(px + 0.09, sy + 0.25, 0.02)),
              new THREE.MeshLambertMaterial({ color: col }));
            g.add(frame);
          }
        }
      }
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      R.add(g);
    };
    rackAt(-2.2, -3, Math.PI / 2, 1);
    rackAt(-2.2, -6.5, Math.PI / 2, 2);
    rackAt(-2.2, -10, Math.PI / 2, 3);
    rackAt(2.2, -3, -Math.PI / 2, 4);
    rackAt(2.2, -10, -Math.PI / 2, 5);

    // ---- locked cabinet (lemari terkunci — dinding kanan, statis) ----
    const cabWood = lam("cabWood", () => ({ map: planksHD(), color: "#5a3a22" }));
    const cabinet = new THREE.Mesh(boxGeo(V(CABINET.x - 0.55, 0, CABINET.z - 0.35), V(CABINET.x + 0.55, 2.4, CABINET.z + 0.35)), cabWood);
    cabinet.castShadow = true; cabinet.receiveShadow = true;
    R.add(cabinet);
    const cabDoorM = lam("cabDoor", () => ({ map: planksHD(), color: "#6a4a30" }));
    for (const dx of [-0.27, 0.27]) {
      const door = new THREE.Mesh(boxGeo(V(CABINET.x + dx - 0.24, 0.1, CABINET.z - 0.38), V(CABINET.x + dx + 0.24, 2.3, CABINET.z - 0.36)), cabDoorM);
      door.castShadow = false;
      R.add(door);
    }
    // the LOCK: a small gold padlock dot on the cabinet doors (it stays locked)
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: "#e8c45a" }));
    lock.position.set(CABINET.x, 1.2, CABINET.z - 0.4);
    R.add(lock);

    // ---- etalase belakang (display case — alas kayu + kaca berdebu di atasnya) ----
    const etaWood = lam("etaWood", () => ({ map: planksHD(), color: "#5a4028" }));
    const etaBase = new THREE.Mesh(boxGeo(V(ETALASE.x - 0.9, 0, ETALASE.z - 0.35), V(ETALASE.x + 0.9, 1.0, ETALASE.z + 0.35)), etaWood);
    etaBase.castShadow = true; etaBase.receiveShadow = true;
    R.add(etaBase);
    // light-wood trim band across the base front (v3: breaks the big dark face)
    const etaTrim = new THREE.Mesh(boxGeo(V(ETALASE.x - 0.9, 0.45, ETALASE.z - 0.37), V(ETALASE.x + 0.9, 0.55, ETALASE.z - 0.33)),
      lam("etaTrim", () => ({ map: planksHD(), color: "#a08050" })));
    etaTrim.castShadow = false;
    R.add(etaTrim);
    // light-wood shelf slab on top of the base (v3: the shelf the jenglot sits on
    // must read as a shelf, not a bare strip) + two tiny antiques flanking him
    // inside the case (a small vase left, a small box right).
    const etaShelf = new THREE.Mesh(boxGeo(V(ETALASE.x - 1.0, 0.97, ETALASE.z - 0.42), V(ETALASE.x + 1.0, 1.03, ETALASE.z + 0.42)),
      lam("etaShelf", () => ({ map: planksHD(), color: "#a08050" })));
    etaShelf.castShadow = false; etaShelf.receiveShadow = true;
    R.add(etaShelf);
    const etaVase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.24, 8), new THREE.MeshLambertMaterial({ color: "#5a6a72" }));
    etaVase.position.set(ETALASE.x - 0.62, 1.15, ETALASE.z);
    R.add(etaVase);
    const etaBox = new THREE.Mesh(boxGeo(V(ETALASE.x + 0.5, 1.03, ETALASE.z - 0.1), V(ETALASE.x + 0.72, 1.21, ETALASE.z + 0.1)),
      new THREE.MeshLambertMaterial({ color: "#8a6a4a" }));
    R.add(etaBox);
    // glass case: 4 corner posts + top frame + faint dusty glass (opacity 0.07 — the
    // jenglot inside must stay clearly readable, "di balik kaca berdebu" not "behind fog")
    const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.85, 0.9), transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    for (const [gx, gz] of [[ETALASE.x - 0.85, ETALASE.z - 0.3], [ETALASE.x + 0.85, ETALASE.z - 0.3], [ETALASE.x - 0.85, ETALASE.z + 0.3], [ETALASE.x + 0.85, ETALASE.z + 0.3]] as const) {
      const post = new THREE.Mesh(boxGeo(V(gx - 0.03, 1.0, gz - 0.03), V(gx + 0.03, 2.0, gz + 0.03)), etaWood);
      post.castShadow = false;
      R.add(post);
    }
    const etaTop = new THREE.Mesh(boxGeo(V(ETALASE.x - 0.9, 1.97, ETALASE.z - 0.35), V(ETALASE.x + 0.9, 2.03, ETALASE.z + 0.35)), etaWood);
    etaTop.castShadow = false;
    R.add(etaTop);
    const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), glassM);
    glassFront.position.set(ETALASE.x, 1.5, ETALASE.z + 0.32);
    R.add(glassFront);
    const glassTop = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.7), glassM);
    glassTop.rotation.x = -Math.PI / 2;
    glassTop.position.set(ETALASE.x, 1.98, ETALASE.z);
    R.add(glassTop);

    // ---- small cup table + offering cup (STATIC — never held, lock C2) ----
    // A tiny dark-red cup on a saucer, on a small table in front of the etalase.
    const cupTableWood = lam("cupTable", () => ({ map: planksHD(), color: "#6a4a30" }));
    const cupTable = new THREE.Mesh(boxGeo(V(CUP_TABLE.x - 0.18, 0.75, CUP_TABLE.z - 0.18), V(CUP_TABLE.x + 0.18, 0.8, CUP_TABLE.z + 0.18)), cupTableWood);
    cupTable.castShadow = true;
    R.add(cupTable);
    const cupLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.75, 6), cupTableWood);
    cupLeg.position.set(CUP_TABLE.x, 0.375, CUP_TABLE.z);
    R.add(cupLeg);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 12), new THREE.MeshLambertMaterial({ color: "#d8c8a8" }));
    saucer.position.set(CUP_TABLE.x, 0.81, CUP_TABLE.z);
    R.add(saucer);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 12), new THREE.MeshLambertMaterial({ color: "#7a2a2a" }));
    cup.position.set(CUP_TABLE.x, 0.86, CUP_TABLE.z);
    R.add(cup);

    // ---- cashier counter: desk + stock ledger OPEN on the desk + small lamp ----
    const deskWood = lam("deskWood", () => ({ map: planksHD(), color: "#8a6a4a" }));
    const desk = new THREE.Mesh(boxGeo(V(DESK.x - 0.65, 0, DESK.z - 0.3), V(DESK.x + 0.65, 0.78, DESK.z + 0.3)), deskWood);
    desk.castShadow = true; desk.receiveShadow = true;
    R.add(desk);
    // stock ledger OPEN on the desk (static — never held, lock C2): two thin pages
    const pageM = new THREE.MeshBasicMaterial({ color: "#f2ede0" });
    for (const [dx, ry] of [[-0.16, 0.12], [0.16, -0.12]] as const) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.42), pageM);
      page.position.set(DESK.x + dx, 0.795, DESK.z);
      page.rotation.y = ry;
      R.add(page);
    }
    // small counter lamp (emissive bulb + stem) — the warm point at the counter
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampStem.position.set(DESK.x + 0.45, 0.93, DESK.z - 0.15);
    R.add(lampStem);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
    lampBulb.position.set(DESK.x + 0.45, 1.1, DESK.z - 0.15);
    R.add(lampBulb);
    // stool (Slamet's seat — BENCH const, seat y 0.30, front face z -4.025)
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.45, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 0.45, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.38, BENCH.z - 0.2], [BENCH.x + 0.38, BENCH.z - 0.2], [BENCH.x - 0.38, BENCH.z + 0.2], [BENCH.x + 0.38, BENCH.z + 0.2]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, BENCH.seatY, lz + 0.04)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    R.add(this.benchGroup);
  }

  /** Slamet expressions per flight + frame (reactions land on the word) */
  private exprSlamet(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // counting stock, nothing wrong yet
      case 4: return "neutral"; // placing the cup, a nightly routine
      case 5: return "nervous"; // the cup is empty again — every morning
      case 6: return "nervous"; // ninth night, waiting behind the rack
      case 7: return "nervous"; // listening to the small "srek" sound
      case 8: return "shock"; // peeking — the little figure stares back at him
      case 10: return "shock"; // morning: a thief lying there, hair all white
      case 11: return "neutral"; // staring back at the jenglot, calm
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world, frozen per frame) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    this.moon.position.copy(focus0).addScaledVector(MOON_DIR, 220); this.moon.target.position.copy(focus0);
    const sc = this.moon.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.moon.shadow.bias = L.bias; this.moon.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, moon sprites ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showMoon = light === "night";
    this.moonDisc.visible = showMoon; this.moonHalo.visible = showMoon;
    this.moonDisc.position.copy(cam.position).addScaledVector(MOON_DIR, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.9)));
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    // ---- hanging lamps: warm, on at night, off in the golden morning (F10) ----
    // F6 ("lampu meredup satu demi satu"): the far lamp goes out first, then the
    // middle one, then the near lamp dims — deterministic by flight progress.
    // From F7 on, only the near lamp stays dimly lit.
    const lampLevel = (i: number): number => {
      if (light === "golden") return 0;
      if (id === 6) {
        const pr = clamp01((f - 1188) / (1456 - 1188));
        if (i === 2) return pr > 0.25 ? 0 : 1;
        if (i === 1) return pr > 0.55 ? 0 : 1;
        return pr > 0.85 ? 0.4 : 1;
      }
      if (id === 7 || id === 8 || id === 9 || id === 11) return i === 0 ? 0.5 : 0;
      return 1;
    };
    const lamps: [THREE.PointLight, number][] = [
      [this.lampNear, 5], [this.lampMid, 4], [this.lampFar, 4],
    ];
    lamps.forEach(([pl, base], i) => {
      const lv = lampLevel(i);
      pl.intensity = base * lv;
      (this.lampBulbs[i].material as THREE.MeshBasicMaterial).color.setRGB(2.9 * lv, 1.6 * lv, 0.6 * lv);
      (this.lampGlows[i].material as THREE.SpriteMaterial).opacity = 0.55 * lv;
      this.lampGlows[i].visible = lv > 0;
    });
    // counter lamp: warm, on at night, off in the morning
    this.counterLamp.intensity = light === "night" ? 2 : 0;
    // etalase display light: on at night, off in the golden morning
    this.caseLight.intensity = light === "night" ? 2.5 : 0;
    // morning window light: F10 golden ONLY (v4 — the morning must read as morning)
    this.morningLight.intensity = light === "golden" ? 5 : 0;
    // shop window: dark blue at night, warm gold in the F10 morning
    if (light === "golden") (this.shopWindow.material as THREE.MeshBasicMaterial).color.setRGB(2.2, 1.4, 0.55);
    else (this.shopWindow.material as THREE.MeshBasicMaterial).color.setRGB(0.05, 0.09, 0.16);
    // morning sun patch on the floor: F10 ONLY
    this.sunPatch.visible = id === 10;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SLAMET, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === JENGLOT ? "jen" : "sla"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // JENGLOT VEIL (Stok 50 Ep 27 — patokan C14/C15 untuk hantu kecil):
          // the figure is SMALL with LONG HAIR and dry wood-like skin — the veil
          // covers the WHOLE card, head to base, so the bodyFront face underneath
          // (bigEyes ovals) can never peek out from any camera angle. The visible
          // face is drawn here: wood-brown skin + TWO BIG EYES (white ovals + dark
          // pupils + catchlights) + long black hair down to the floor. He sits on
          // the etalase shelf — NO legs are ever drawn (hideLegs: true).
          // Long hair mass behind everything (x 168-432, y 320-970 — WIDE on
          // purpose: bodyFront's hair/ears must never peek past the veil).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [398, 372], [425, 400], [430, 450], [422, 500], [428, 560], [418, 620], [428, 680], [418, 740], [428, 800], [418, 860], [430, 910], [420, 950], [432, 975], [415, 985], [300, 988], [185, 985], [168, 975], [180, 950], [170, 910], [182, 860], [172, 800], [182, 740], [172, 680], [182, 620], [172, 560], [178, 500], [170, 450], [175, 400], [198, 372]], "#1a1410", 4);
          // Hunched little body: dry wood-brown torso, shoulders ~y480, base ~y960.
          p.poly([[215, 520], [240, 470], [280, 450], [320, 450], [360, 470], [385, 520], [395, 620], [390, 740], [398, 850], [390, 940], [300, 955], [210, 940], [202, 850], [210, 740], [205, 620]], "#8a6a42", 4);
          // Wood grain: dry cracks on the torso + face.
          p.stroke([[250, 560], [245, 700], [255, 830]], 3, "#6a4a30");
          p.stroke([[350, 560], [355, 700], [345, 830]], 3, "#6a4a30");
          p.stroke([[280, 900], [320, 900]], 3, "#6a4a30");
          // FACE (C15): dry wood skin + TWO BIG EYES. BLINK (C16): the ghost's
          // eyes blink with the SAME lid signal as the humans (the `blink` value
          // computed in place() is already in scope here, and already in the
          // pool cache key). Half-closed: the white socket + pupil squash
          // vertically; fully closed: a dark lid line replaces each eye;
          // catchlight only while open.
          p.ell(300, 440, 66, 72, "#a08050", 2.5);
          p.stroke([[268, 400], [272, 460]], 3, "#6a4a30"); // dry crack on the face
          if (blink >= 1) {
            p.stroke([[238, 440], [278, 440]], 5, "#4a3020");
            p.stroke([[322, 440], [362, 440]], 5, "#4a3020");
          } else {
            const eyeRy = 25 * (1 - blink);
            const pupilRy = 9 * (1 - blink);
            p.ell(258, 440, 20, eyeRy, "#ffffff", 2.5);
            p.ell(342, 440, 20, eyeRy, "#ffffff", 2.5);
            p.ell(258, 440, 8, pupilRy, "#221627", 0);
            p.ell(342, 440, 8, pupilRy, "#221627", 0);
            p.dot(251, 431, 3, "#ffffff");
            p.dot(335, 431, 3, "#ffffff");
          }
          // Brows (old, calm) + small neutral mouth.
          p.stroke([[238, 403], [278, 398]], 4, "#4a3020");
          p.stroke([[322, 398], [362, 403]], 4, "#4a3020");
          p.stroke([[290, 512], [310, 512]], 4, "#5a3a22");
          // ARMS (C14): exactly TWO small arms folded in his lap — the checker
          // counts p.line lines that end at hand y 778, and there are exactly two
          // of them below. The hands meet near the centre of the lap (268/332, 778).
          // v2 (QC f550 v1): arms were body-coloured #8a6a42, so only their dark
          // ink rims read — thin dark lines, not arms. v3 (QC f550/f560 v2): the
          // figure is only 0.45 scale, so the arms are drawn WIDER (32) and LIGHTER
          // (#c49a68) than the torso, or they vanish into the ink rim at small size.
          p.line([[225, 600], [240, 700], [268, 778]], "#c49a68", 32);
          p.line([[375, 600], [360, 700], [332, 778]], "#c49a68", 32);
          p.dot(268, 778, 12, "#c49a68");
          p.dot(332, 778, 12, "#c49a68");
          // Long hair strands falling in front of the shoulders (over the torso).
          // v3: moved OUTWARD (x ~205/395) so they no longer overlap the arm
          // starts (x 225/375) and merge with them into one dark line.
          p.stroke([[208, 480], [200, 650], [204, 820]], 8, "#1a1410");
          p.stroke([[392, 480], [400, 650], [396, 820]], 8, "#1a1410");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- the thief (F10 morning only): a STATIC lying figure on the floor in front
    // of the etalase — drawn directly with the pool (not bodyFront: no lying pose
    // exists). White hair is the twist made visible: the hair that was black last
    // night is ALL WHITE now. Eyes closed (unconscious). One arm along the body.
    // The card bottom sits on the floor (y 0); the horizontal body is drawn low on
    // the card (y 780-900 design units) so it reads as lying ON the floor. ----
    const showThief = id === 10;
    this.thief.mesh.visible = showThief;
    if (showThief) {
      const d = cam.position.distanceTo(this.v.set(0.3, 0.6, -10.6));
      const [w, h, k] = tier(d);
      this.thief.r = this.pool.req("thief-lying", w, h, k, (p) => {
        // body: brown-grey clothes, lying horizontally (head left, feet right).
        // v4 (QC f2700 v1): the near-black clothes read as a coffin/board, not a
        // person — lightened so the lying figure reads under the morning light.
        p.poly([[90, 800], [110, 780], [480, 780], [520, 800], [520, 880], [480, 900], [110, 900], [90, 880]], "#5a4a42", 4);
        // legs: two trouser legs to the right, shoes at the end
        p.stroke([[400, 840], [500, 830]], 16, "#4a4442");
        p.stroke([[400, 870], [500, 865]], 16, "#4a4442");
        p.dot(512, 828, 10, "#3a2a1e");
        p.dot(512, 866, 10, "#3a2a1e");
        // arm along the body (one arm visible from this side) — lighter brown so
        // it reads against the body, skin hand at the end
        p.stroke([[180, 830], [300, 845]], 16, "#6a5a48");
        p.dot(306, 846, 8, "#e8c39a");
        // head: skin + WHITE hair (the twist — hair all white now)
        p.ell(140, 770, 52, 48, "#e8c39a", 2.5);
        p.poly([[95, 760], [100, 715], [130, 700], [165, 705], [185, 730], [190, 760], [175, 745], [140, 735], [110, 745]], "#e8e8e8", 3);
        // eyes closed (unconscious): two short lid lines
        p.stroke([[118, 765], [136, 765]], 4, "#4a3020");
        p.stroke([[152, 765], [168, 765]], 4, "#4a3020");
        // small frown + white hair strands on the floor beside the head
        p.stroke([[132, 800], [148, 800]], 4, "#5a1e28");
        p.stroke([[90, 800], [70, 830]], 6, "#e8e8e8");
        p.stroke([[95, 820], [75, 850]], 6, "#e8e8e8");
      });
      this.thief.mesh.position.set(0.3, 0, -10.6);
      this.thief.mesh.rotation.set(0, Math.atan2(cam.position.x - 0.3, cam.position.z - (-10.6)), 0);
      this.thief.mesh.scale.set(1, 1, 1);
      this.thief.mesh.castShadow = false;
    }
    // ---- Slamet: F2 standing counting stock at the front rack, F4 standing by the
    // etalase placing the cup, F5 standing by the etalase (cup empty again), F6-F7
    // sitting on the stool behind the rack (legs visible, C10), F8 standing peeking
    // from behind the rack, F10 standing by the thief looking down, F11 standing by
    // the etalase. Absent F1 (empty shop) + F3/F9 (jenglot-only reveals). ----
    const showSlamet = id !== 1 && id !== 3 && id !== 9;
    this.slamet.mesh.visible = showSlamet;
    if (showSlamet) {
      if (id === 6 || id === 7) {
        place(this.slamet, BENCH.x, SIT_Y, SIT_Z, SLAMET, this.exprSlamet(id, f), 51, { mode: "sit" });
      } else if (id === 2) {
        place(this.slamet, -0.9, 0, -3.2, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      } else if (id === 4) {
        place(this.slamet, 0.9, 0, -10.4, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      } else if (id === 5) {
        place(this.slamet, 0.9, 0, -10.8, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      } else if (id === 8) {
        place(this.slamet, -0.7, 0, -8.2, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand", tilt: 6 });
      } else if (id === 10) {
        place(this.slamet, 0.9, 0, -9.9, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand", tilt: 8 });
      } else {
        place(this.slamet, -0.7, 0, -8.6, SLAMET, this.exprSlamet(id, f), 51, { mode: "stand" });
      }
    }
    // ---- Jenglot: ALWAYS in the etalase, sitting on its shelf (y 1.0, scale 0.45).
    // He NEVER walks or moves — only a gentle breathing sway. In F3/F9 he is the
    // close-up reveal; in every other flight he sits in the background, in place. ----
    const sway = 0.03 * Math.sin(t * 1.1); // the little figure breathes gently
    this.jenglot.mesh.visible = true;
    place(this.jenglot, JENGLOT_HOME.x, JENGLOT_HOME.y + sway, JENGLOT_HOME.z, JENGLOT, "neutral", 61,
      { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: JENGLOT_SCALE });
    this.pool.flush();
    this.jenglot.bind();
    if (showSlamet) this.slamet.bind();
    if (showThief) this.thief.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.9, 1.1, -3.2);
      case 3: return this.focus.set(0.3, 1.35, -12.0);
      case 4: return this.focus.set(0.3, 1.2, -11.5);
      case 5: return this.focus.set(0.3, 1.1, -11.5);
      case 6: return this.focus.set(-1.0, 1.15, -4.0);
      case 7: return this.focus.set(-1.0, 1.15, -4.0);
      case 8: return this.focus.set(0.1, 1.25, -11.0);
      case 9: return this.focus.set(0.3, 1.35, -12.0);
      case 10: return this.focus.set(0.3, 0.5, -10.8);
      case 11: return this.focus.set(0.0, 1.3, -11.2);
      default: return this.focus.set(0, 1.5, -6);
    }
  }
}
