// The Suster Ngesot Rumah Sakit world: a hospital corridor at night — pale green
// walls, repeated ward doors, white neon tubes on the ceiling, a guard post
// (desk + bench + logbook) near the camera end, a static wheelchair parked at the
// side, and the nurse ghost who drags herself along the floor at the far end.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere (C1 TANPA kabut
// tetap berlaku Ep 24); NO held props (logbook sits ON the desk, wheelchair is STATIC,
// never in a hand — C2); NO beams/flashlights (Budi carries NO flashlight — the
// narration uses "lampu-lampu koridor padam/berkedip" instead, C3). Night mood comes
// from LIGHT (cold white neon), never fog cards.
// SUSTER rig: white uniform veil + two big eyes (C15) + exactly 2 thick arms (C14,
// hideArms + hideLegs, mode "sit"); NO legs — she drags herself (kodrat ngesot).
// Her arms are drawn by exactly TWO p.line calls ending at hand y 778 (the pattern
// scripts/pre-render-check.py counts); the F8 pointing pose raises the RIGHT arm
// with p.stroke (not p.line) and guards the down-right p.line with `pose !== "point"`,
// so the static count stays 2 in every pose — there ARE exactly 2 arms in every pose.
import * as THREE from "three";
import { Pen, bodyFront, BUDI_RS, SUSTER, INK, Expr } from "./toon";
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
/** neon flicker (F3/F4 — "lampu yang berkedip"): deterministic step function of time,
 *  no random — the same frame always flickers the same way. */
const flickAt = (t: number) => {
  const n = Math.sin(Math.floor(t * 9) * 12.9898) * 43758.5453;
  const fr = n - Math.floor(n);
  return fr > 0.35 ? 1 : 0.15;
};
/** drawing resolution by camera distance (sized for the 1080x1920 final) */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---- koridor RS layout: sumbu Z, kamera di ujung dekat (z +6), ujung jauh z -14 ----
// Dinding x ±2.4 (satu vanishing point di ujung koridor); pintu-pintu kamar diulang
// di kedua dinding (z -3, -6.5, -10, -13); neon putih di langit-langit (z -2, -5.5,
// -9, -12.5 — yang paling redup di ujung jauh, tempat suster muncul); pos satpam
// di ujung dekat (meja x 0.6 z -4.3, bangku x -1.2 z -4.3); kursi roda statis
// x 1.8 z -7.5; suster di ujung jauh x 0.3 z -11.5.
const BENCH = { x: -1.2, z: -4.3, seatY: 0.3 }; // bangku pos satpam (seat top 0.34)
const DESK = { x: 0.6, z: -4.3 }; // meja pos satpam
const WHEELCHAIR = { x: 1.8, z: -7.5 };
const SUSTER_HOME = { x: 0.3, z: -11.5 }; // suster di bawah neon paling redup
const BUDI_X = -0.9; // Budi berdiri di koridor (depan pos)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)

/** jejak seretan kain (F11 pagi — twist): marka lantai gelap, panjang lurus dari
 *  ujung koridor sampai tepat di depan pos satpam. BUKAN kabut/asap — bidang datar
 *  di lantai (y 0.025), tiga strip sejajar (tengah lebar + dua tepi lebih tipis). */
const TRAIL = { x: 0.3, z0: -11.5, z1: -2.2, w: 0.70 }; // v2 (QC f2580/f2700): lebar 0.55 -> 0.70, warna digelapkan — v1 pudar di cahaya pagi emas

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
/** pale hospital floor tiles: light grey-green base + tile grid + faint mottling. */
const tileTex = () => ctex("floorTile", 512, 512, (g, r) => {
  g.fillStyle = "#c3d2c9"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) {
    const x = r() * 512, y = r() * 512, rad = 30 + r() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.5 ? "rgba(140,160,150,0.20)" : "rgba(230,240,235,0.20)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(90,110,100,0.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  for (let i = 0; i < 400; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(90,110,100,0.12)" : "rgba(255,255,255,0.10)";
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private suster = new Actor(this.root);
  private budi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private neonNear: THREE.PointLight; private neonMid: THREE.PointLight;
  private neonFar: THREE.PointLight; private neonEnd: THREE.PointLight;
  private deskLamp: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private neonGlows: THREE.Sprite[] = [];
  private neonTubes: THREE.Mesh[] = [];
  private endWindow: THREE.Mesh;
  private benchGroup = new THREE.Group();
  private trail = new THREE.Group(); // jejak seretan kain (F11 only)
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light (kept from the base rig — the corridor is indoors, so the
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
    // ---- white neon tubes (the corridor's key light — cold white, NOT warm lantern) ----
    // Four point lights down the corridor, dimmer toward the far end (the farthest tube
    // is "lampu paling redup" — the suster appears under it). The mid tube FLICKERS in
    // F3/F4 ("lampu yang berkedip").
    const neonPos: [number, number][] = [[-2, 6], [-5.5, 5], [-9, 2], [-12.5, 1.2]];
    const neonLights: THREE.PointLight[] = [];
    neonPos.forEach(([z, inten]) => {
      const pl = new THREE.PointLight("#dfeaff", inten, 12, 1.4);
      pl.position.set(0, 3.0, z);
      R.add(pl);
      neonLights.push(pl);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 1.4),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.4, 2.8) }));
      tube.position.set(0, 3.32, z);
      R.add(tube);
      this.neonTubes.push(tube);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.9, 1.0, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
      glow.position.set(0, 3.3, z); glow.scale.setScalar(1.6); glow.layers.set(NOINK);
      R.add(glow);
      this.neonGlows.push(glow);
    });
    [this.neonNear, this.neonMid, this.neonFar, this.neonEnd] = neonLights as [THREE.PointLight, THREE.PointLight, THREE.PointLight, THREE.PointLight];
    // ---- warm desk lamp at the guard post (the ONE warm point in a cold corridor) ----
    this.deskLamp = new THREE.PointLight("#ffb46a", 2, 5, 1.6);
    this.deskLamp.position.set(DESK.x, 1.15, DESK.z);
    R.add(this.deskLamp);

    // ---- floor: pale hospital tiles + centre runner slab ----
    const ftex = tileTex(); rep(ftex, 10, 15);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 30),
      lam("floor", () => ({ map: ftex, color: "#b9c9c2" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -3); floor.receiveShadow = true;
    R.add(floor);
    // Centre runner (the sitting-area slab pattern): a thin pale strip down the middle
    // of the corridor; flat (top y 0.02) so sitting cards (SIT_Y = 0) stay planted.
    const slab = new THREE.Mesh(boxGeo(V(-0.9, 0, -12), V(0.9, 0.02, -2)), lam("runner", () => ({ map: stoneHD(), color: "#9fb0a8" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);

    // ---- corridor walls (pale green plaster) + wainscot band + ceiling ----
    const wallM = lam("wall", () => ({ map: plasterTex(), color: "#dfe8e0" }));
    for (const side of [-1, 1] as const) {
      const wall = new THREE.Mesh(boxGeo(V(side * 2.5 - 0.1, 0, -14), V(side * 2.5 + 0.1, 3.4, 7)), wallM);
      wall.castShadow = false; wall.receiveShadow = true;
      R.add(wall);
      // wainscot band (hospital green stripe, y 1.0-1.25) along the wall
      const band = new THREE.Mesh(boxGeo(V(side * 2.38 - 0.01, 1.0, -14), V(side * 2.38 + 0.01, 1.25, 7)),
        new THREE.MeshLambertMaterial({ color: "#7fa08e" }));
      band.castShadow = false;
      R.add(band);
    }
    const ceil = new THREE.Mesh(boxGeo(V(-2.6, 3.4, -14), V(2.6, 3.55, 7)), lam("ceil", () => ({ map: plasterTex(), color: "#b8c4bc" })));
    ceil.castShadow = false;
    R.add(ceil);
    // ---- end wall (z -14) + window (dark blue at night, warm gold in the F11 morning) ----
    const endWall = new THREE.Mesh(boxGeo(V(-2.6, 0, -14.2), V(2.6, 3.4, -14)), wallM);
    endWall.castShadow = false; endWall.receiveShadow = true;
    R.add(endWall);
    this.endWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.09, 0.16) }));
    this.endWindow.position.set(0, 2.1, -13.98);
    R.add(this.endWindow);

    // ---- ward doors (repeated on both walls, all CLOSED — "deretan pintu tertutup") ----
    const doorM = lam("door", () => ({ map: plasterTex(), color: "#8a9a92" }));
    const frameM = lam("doorFrame", () => ({ map: plasterTex(), color: "#5a6a64" }));
    const signM = new THREE.MeshBasicMaterial({ color: "#e8e2d2" });
    const handleM = new THREE.MeshBasicMaterial({ color: "#c9a227" });
    for (const side of [-1, 1] as const) {
      for (const z of [-3, -6.5, -10, -13]) {
        const frame = new THREE.Mesh(boxGeo(V(side * 2.4 - 0.02, 0, z - 0.58), V(side * 2.4 + 0.02, 2.25, z + 0.58)), frameM);
        frame.castShadow = false;
        R.add(frame);
        const panel = new THREE.Mesh(boxGeo(V(side * 2.36 - 0.03, 0.05, z - 0.5), V(side * 2.36 + 0.03, 2.15, z + 0.5)), doorM);
        panel.castShadow = false; panel.receiveShadow = true;
        R.add(panel);
        const sign = new THREE.Mesh(boxGeo(V(side * 2.33 - 0.01, 1.85, z - 0.15), V(side * 2.33 + 0.01, 2.03, z + 0.15)), signM);
        R.add(sign);
        const handle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), handleM);
        handle.position.set(side * 2.32, 1.05, z + 0.35);
        R.add(handle);
      }
    }

    // ---- guard post: desk + bench + logbook ON the desk + small lamp ----
    const deskWood = lam("deskWood", () => ({ map: planksHD(), color: "#8a6a4a" }));
    const desk = new THREE.Mesh(boxGeo(V(DESK.x - 0.65, 0, DESK.z - 0.3), V(DESK.x + 0.65, 0.78, DESK.z + 0.3)), deskWood);
    desk.castShadow = true; desk.receiveShadow = true;
    R.add(desk);
    // logbook OPEN on the desk (static — never held, lock C2): two thin white pages
    const pageM = new THREE.MeshBasicMaterial({ color: "#f2ede0" });
    for (const [dx, ry] of [[-0.16, 0.12], [0.16, -0.12]] as const) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.42), pageM);
      page.position.set(DESK.x + dx, 0.795, DESK.z);
      page.rotation.y = ry;
      R.add(page);
    }
    // small desk lamp (emissive bulb + stem) — the warm point at the post
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampStem.position.set(DESK.x + 0.45, 0.93, DESK.z - 0.15);
    R.add(lampStem);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.6, 0.6) }));
    lampBulb.position.set(DESK.x + 0.45, 1.1, DESK.z - 0.15);
    R.add(lampBulb);
    // bench (the guard's seat — BENCH const, seat y 0.30, front face z -4.025)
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

    // ---- wheelchair (STATIC prop at the corridor side — never held, never moving) ----
    const chair = new THREE.Group();
    const metalM = new THREE.MeshLambertMaterial({ color: "#3a4048" });
    const seatM = new THREE.MeshLambertMaterial({ color: "#5a6a72" });
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20);
    for (const side of [-1, 1] as const) {
      const wheel = new THREE.Mesh(wheelGeo, metalM);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.26, 0.32, 0);
      chair.add(wheel);
      const small = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), metalM);
      small.rotation.z = Math.PI / 2;
      small.position.set(side * 0.24, 0.1, 0.22);
      chair.add(small);
    }
    const cSeat = new THREE.Mesh(boxGeo(V(-0.24, 0.48, -0.2), V(0.24, 0.54, 0.22)), seatM);
    chair.add(cSeat);
    const back = new THREE.Mesh(boxGeo(V(-0.24, 0.54, -0.25), V(0.24, 1.0, -0.2)), seatM);
    chair.add(back);
    const foot = new THREE.Mesh(boxGeo(V(-0.2, 0.12, 0.22), V(0.2, 0.16, 0.34)), metalM);
    chair.add(foot);
    for (const side of [-1, 1] as const) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), metalM);
      handle.rotation.x = Math.PI / 2 - 0.5;
      handle.position.set(side * 0.22, 1.02, -0.32);
      chair.add(handle);
    }
    chair.position.set(WHEELCHAIR.x, 0, WHEELCHAIR.z);
    chair.rotation.y = -0.25;
    R.add(chair);

    // ---- drag trail (F11 only): three flat dark strips on the floor, long and
    // straight from the far end to just in front of the guard post. v2 (QC
    // f2580/f2700): darkened + widened — v1 washed out under the golden morning light. ----
    const trailLen = TRAIL.z1 - TRAIL.z0, trailCz = (TRAIL.z0 + TRAIL.z1) / 2;
    const stripM = new THREE.MeshBasicMaterial({ color: "#4a3f2c", transparent: true, opacity: 0.8 });
    const edgeM = new THREE.MeshBasicMaterial({ color: "#4a3f2c", transparent: true, opacity: 0.6 });
    const main = new THREE.Mesh(new THREE.PlaneGeometry(TRAIL.w, trailLen), stripM);
    main.rotation.x = -Math.PI / 2; main.position.set(TRAIL.x, 0.025, trailCz);
    this.trail.add(main);
    for (const dx of [-0.30, 0.30]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, trailLen * 0.96), edgeM);
      edge.rotation.x = -Math.PI / 2; edge.position.set(TRAIL.x + dx, 0.026, trailCz);
      this.trail.add(edge);
    }
    R.add(this.trail);
  }

  /** Budi expressions per flight + frame (reactions land on the word) */
  private exprBudi(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // on duty at the post, nothing wrong yet
      case 3: return "nervous"; // listening to the dragging sound at midnight
      case 4: return "shock"; // the corridor ahead is empty — but the sound was there
      case 5: return "nervous"; // walking slowly toward the far end, following the sound
      case 6: return "shock"; // the nurse — no legs
      case 7: return "shock"; // frozen: two big calm eyes staring at him
      case 9: return f < 2050 ? "nervous" : "neutral"; // he remembers — then understands
      case 11: return "neutral"; // morning: looking down at the drag trail
      case 12: return "neutral"; // on duty again — the sound is already waiting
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
    // ---- neon tubes: on at night, off in the golden morning (F11) ----
    // The MID tube flickers in F3/F4 ("lampu yang berkedip") — deterministic flickAt(t).
    const neonOn = light === "night" ? 1 : 0;
    const flick = (id === 3 || id === 4) ? flickAt(t) : 1;
    const neons: [THREE.PointLight, number][] = [
      [this.neonNear, 6], [this.neonMid, 5], [this.neonFar, 2], [this.neonEnd, 1.2],
    ];
    neons.forEach(([pl, base], i) => {
      const fl = i === 1 ? flick : 1;
      pl.intensity = base * neonOn * fl;
      (this.neonTubes[i].material as THREE.MeshBasicMaterial).color.setRGB(2.2 * neonOn * fl, 2.4 * neonOn * fl, 2.8 * neonOn * fl);
      (this.neonGlows[i].material as THREE.SpriteMaterial).opacity = 0.55 * neonOn * fl;
      this.neonGlows[i].visible = neonOn > 0;
    });
    // desk lamp: warm, on at night, off in the morning
    this.deskLamp.intensity = light === "night" ? 2 : 0;
    // end window: dark blue at night, warm gold in the F11 morning
    if (light === "golden") (this.endWindow.material as THREE.MeshBasicMaterial).color.setRGB(2.2, 1.4, 0.55);
    else (this.endWindow.material as THREE.MeshBasicMaterial).color.setRGB(0.05, 0.09, 0.16);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof BUDI_RS, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; pose?: "drag" | "point" } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const pose = opts.pose ?? "drag";
      const lightAng = -2.1;
      const key = `F|${outfit === SUSTER ? "sus" : "bud"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, pose })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SUSTER VEIL (Stok 50 Ep 24 — patokan C14/C15):
          // the figure is a NURSE IN WHITE — the veil covers the WHOLE card, head to
          // trailing hem, so the bodyFront face underneath (white bigEyes ovals) can
          // never peek out from any camera angle. The visible face is drawn here:
          // a pale face with TWO BIG EYES (white ovals + dark pupils + catchlights)
          // and a mouth (neutral, or a smile in F10). The uniform trails on the
          // floor — NO legs are ever drawn (hideLegs: true, kodrat ngesot).
          // Uniform silhouette: nurse dress, shoulders ~y380, trailing hem ~y985
          // (wavy bottom edge = cloth dragged on the floor). The head band
          // (y 340-560) is WIDE (x 168-432) on purpose: bodyFront's hair/ears
          // stick out past a narrow veil (caught in F6 stills f1120 — black hair
          // + skin ear peeking at the right of her face).
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [398, 372], [425, 400], [430, 450], [422, 500], [428, 560], [418, 620], [428, 680], [418, 740], [428, 800], [418, 860], [430, 910], [420, 950], [432, 975], [415, 985], [300, 988], [185, 985], [168, 975], [180, 950], [170, 910], [182, 860], [172, 800], [182, 740], [172, 680], [182, 620], [172, 560], [178, 500], [170, 450], [175, 400], [198, 372]], "#f5f2ea", 4);
          // Nurse cap: small white cap on top of the head + red cross badge.
          p.ell(300, 322, 42, 16, "#ffffff", 2.5);
          p.poly([[294, 308], [306, 308], [306, 316], [314, 316], [314, 326], [306, 326], [306, 334], [294, 334], [294, 326], [286, 326], [286, 316], [294, 316]], "#c0353a", 0);
          // FACE (C15): pale face + TWO BIG EYES. BLINK (C16): the ghost's eyes
          // blink with the SAME lid signal as the humans (the `blink` value
          // computed in place() is already in scope here, and already in the
          // pool cache key). Half-closed: the white socket + pupil squash
          // vertically; fully closed: a dark lid line replaces each eye;
          // catchlight only while open.
          p.ell(300, 452, 62, 70, "#f7ead9", 2.5);
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#5a4a3a");
            p.stroke([[322, 452], [362, 452]], 5, "#5a4a3a");
          } else {
            const eyeRy = 27 * (1 - blink);
            const pupilRy = 10 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#ffffff", 2.5);
            p.ell(342, 452, 22, eyeRy, "#ffffff", 2.5);
            p.ell(258, 452, 8, pupilRy, "#221627", 0);
            p.ell(342, 452, 8, pupilRy, "#221627", 0);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // Brows (calm, slightly sad) + mouth (neutral line, or a smile in F10).
          p.stroke([[238, 415], [278, 410]], 4, "#4a3020");
          p.stroke([[322, 410], [362, 415]], 4, "#4a3020");
          if (expr === "smile") {
            p.arc(300, 505, 22, 14, 15, 165, 4, "#5a1e28");
          } else {
            p.stroke([[288, 522], [312, 522]], 4, "#5a1e28");
          }
          // Collar + red-cross badge on the chest + cloth fold lines.
          p.stroke([[282, 600], [300, 622], [318, 600]], 4, "#cfc7b0");
          p.poly([[294, 648], [306, 648], [306, 656], [314, 656], [314, 666], [306, 666], [306, 674], [294, 674], [294, 666], [286, 666], [286, 656], [294, 656]], "#c0353a", 0);
          p.stroke([[230, 700], [370, 700]], 3, "#cfc7b0");
          p.stroke([[225, 860], [375, 860]], 3, "#cfc7b0");
          // ARMS (C14): exactly TWO arms — the checker counts p.line lines that
          // contain hand y 778, and there are exactly two of them below. The left
          // arm always reaches down to the floor (hand 778). The right arm reaches
          // down in the drag pose; in the "point" pose (F8) the down-right arm is
          // NOT drawn (guarded) and the raised pointing arm is drawn with p.stroke
          // (ink rim + white fill, visually the same as p.line) — so the figure
          // still has exactly 2 arms in every pose, never 3, never 1.
          p.line([[210, 610], [200, 700], [196, 778]], "#f5f2ea", 24);
          if (pose !== "point") p.line([[390, 610], [400, 700], [404, 778]], "#f5f2ea", 24);
          p.dot(196, 778, 12, "#f5f2ea");
          if (pose !== "point") p.dot(404, 778, 12, "#f5f2ea");
          if (pose === "point") {
            p.stroke([[390, 610], [412, 540], [432, 472]], 26, INK);
            p.stroke([[390, 610], [412, 540], [432, 472]], 24, "#f5f2ea");
            p.dot(432, 472, 12, "#f5f2ea");
            p.stroke([[432, 472], [452, 448]], 8, "#f5f2ea"); // index finger pointing
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Budi: F2-F3 sitting at the post (legs visible, C10), F4 standing,
    // F5 walking slowly toward the far end (on the x -0.4 axis — the gap between
    // the bench (right edge -0.75) and the desk (left edge -0.05) — so he never
    // clips either), F7 standing facing the nurse, F9 standing (remembering —
    // NO flashback visual), F11 standing by the trail looking down, F12 standing
    // at the post again. Absent F1 (empty corridor), F6 (suster-only reveal),
    // F8 + F10 (nurse close-ups). ----
    const showBudi = id !== 1 && id !== 6 && id !== 8 && id !== 10;
    this.budi.mesh.visible = showBudi;
    if (showBudi) {
      if (id === 2 || id === 3) {
        place(this.budi, BENCH.x, SIT_Y, SIT_Z, BUDI_RS, this.exprBudi(id, f), 51, { mode: "sit" });
      } else if (id === 5) {
        // F5: Budi walks slowly toward the far end (z -3.0 -> -6.0 across the flight)
        const pr = clamp01((f - 858) / (1059 - 858));
        place(this.budi, -0.4, 0, -3.0 - 3.0 * pr, BUDI_RS, this.exprBudi(id, f), 51, { mode: "march", phase: t * 2.2 });
      } else if (id === 7) {
        place(this.budi, -0.6, 0, -7.0, BUDI_RS, this.exprBudi(id, f), 51, { mode: "stand" });
      } else if (id === 11) {
        place(this.budi, 0.4, 0, -3.0, BUDI_RS, this.exprBudi(id, f), 51, { mode: "stand", tilt: 8 });
      } else {
        place(this.budi, BUDI_X, 0, id === 9 ? -3.5 : -3.0, BUDI_RS, this.exprBudi(id, f), 51, { mode: "stand" });
      }
    }
    // ---- Suster: F6 dragging herself forward (z -11.5 -> -10.9), F7 staring,
    // F8 pointing (pose "point"), F10 smiling and dragging herself BACK into the
    // dark (z -11.0 -> -12.8). mode "sit" + hideLegs + hideArms is DELIBERATE:
    // the hidden sit torso is fully covered by the white veil, and the card
    // standing on the floor reads as a figure dragging herself along the ground —
    // NO legs are ever drawn (kodrat ngesot). Her sway is a gentle breathing. ----
    const showSuster = id === 6 || id === 7 || id === 8 || id === 10;
    this.suster.mesh.visible = showSuster;
    if (showSuster) {
      const sway = 0.03 * Math.sin(t * 1.1); // the white mass breathes gently
      if (id === 6) {
        const pr = clamp01((f - 1059) / (1378 - 1059));
        place(this.suster, SUSTER_HOME.x, sway, SUSTER_HOME.z + 0.6 * pr, SUSTER, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, pose: "drag" });
      } else if (id === 8) {
        place(this.suster, SUSTER_HOME.x, sway, -11.0, SUSTER, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, pose: "point" });
      } else if (id === 10) {
        const pr = clamp01((f - 2251) / (2502 - 2251));
        place(this.suster, SUSTER_HOME.x, sway, -11.0 - 1.8 * pr, SUSTER, "smile", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, pose: "drag" });
      } else {
        place(this.suster, SUSTER_HOME.x, sway, -11.0, SUSTER, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, pose: "drag" });
      }
    }
    // ---- props per flight ----
    // Drag trail: F11 ONLY — the morning twist reveal.
    this.trail.visible = id === 11;
    this.pool.flush();
    if (showSuster) this.suster.bind();
    if (showBudi) this.budi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-1.0, 1.1, -4.0);
      case 3: return this.focus.set(-1.0, 1.15, -4.0);
      case 4: return this.focus.set(-0.6, 1.2, -4.5);
      case 5: return this.focus.set(-0.4, 1.2, -4.5);
      case 6: return this.focus.set(0.3, 1.3, -11.5);
      case 7: return this.focus.set(-0.3, 1.25, -8.5);
      case 8: return this.focus.set(0.3, 1.3, -11.5);
      case 9: return this.focus.set(-0.9, 1.1, -4.0);
      case 10: return this.focus.set(0.3, 1.3, -11.8);
      case 11: return this.focus.set(0.2, 0.3, -6.5);
      case 12: return this.focus.set(-0.7, 1.2, -5.0);
      default: return this.focus.set(0, 1.5, -6);
    }
  }
}
