// The Tuyul Pom Bensin world: moonlit petrol station (SPBU) — canopy + 3 pumps + small
// kiosk + bench, Rudi the night-shift operator, and a small bald tuyul with big eyes
// who crawls out from under a pump, clutching a coin. Tuyul rig reused from Ep 1.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props (coins sit
// IN the tuyul's palm / ON the counter / ON the ground, never a loose prop in a hand;
// the chest + drawer coins are static piles); NO beams/flashlights, so no
// NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
import * as THREE from "three";
import { Pen, bodyFront, RUDI, TUYUL, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  close-up = 7-frame blink every ~1.2 s (half, 5x full, half — the closed state lasts long
 *  enough to READ in a still); wide = the old 4-frame blink every ~1.7 s (subtle, unchanged).
 *  Deterministic per character (seed phase) — no random, so frame-exact splicing is preserved.
 *  NOTE: until 2026-12-10 this value never reached the pixels at all — faceFront/faceSide
 *  discarded `lid` whenever bigEyes was true (see toon.ts "bigHalf"). */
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

// ---- SPBU layout ----
// kiosk (0, -7.0) behind the pumps; bench (0, -4.3) in front of it, between pump 1
// and pump 2 — Rudi sits "di antara dua mesin pompa" (F3). Pump 3 (4.4, -5.6) is the
// dead one at the far right end of the row. Tank lid (1.2, -3.4) is foreground right.
const HUT = { x: 0, z: -7 }; // kiosk centre (kept name HUT: canopy + lamp anchors reuse it)
const KIOSK = { x: 0, z: -7.0 }; // kiosk building centre
const PUMP1 = { x: -2.6, z: -5.4 }; // pump 1 (lit)
const PUMP2 = { x: 2.6, z: -5.4 }; // pump 2 (lit)
const PUMP3 = { x: 3.6, z: -5.6 }; // pump 3 — PADAM, never lights again
const TANK = { x: 1.2, z: -3.4 }; // round tank lid on the forecourt
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const RUDI_X = -0.55; // Rudi's seat on the bench
/** tuyul ground-sit: a small child sitting ON the ground (not on the bench) —
// butt 0.21 m up (card y 0 + 0.34*0.62), soles on the ground, a low crouch-sit that
// reads as "merangkak keluar dari bawah pompa". Bench sit would use TUYUL_Y = 0.13
// (butt on seat top 0.34, feet dangling — Ep 1 pattern); Ep 9 never seats him there. */
const TUYUL_Y = 0.13;
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. The old SIT_Y = seatY - 0.095 put the card THROUGH
 *  the seat box: Joko/Budi's thin sit legs were occluded by the seat (no legs at all)
 *  and the pocong's feet poked out below the bundle, piercing the plank. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
const PATH_X = 0.5;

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

/** dirt road texture (Ajayy 2026-12-09: the old flat brown plane read as a floating plank).
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the 20 m path):
 *  warm brown base, soft earth mottling, two darker wheel tracks, pebbles, grass
 *  encroaching at the edges + a dark contact strip where the dirt meets the grass. */
const dirtTex = () => ctex("dirtPath", 512, 1024, (g, r) => {
  g.fillStyle = "#4a3423"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 26; i++) { // large soft mottling, darker + lighter earth
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 90, dark = r() > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(46,30,16,0.35)" : "rgba(122,90,55,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (const cx of [143, 369]) { // two wheel tracks running lengthwise, slightly wavy
    for (const [lw, col] of [[34, "rgba(38,24,12,0.5)"], [12, "rgba(20,12,6,0.35)"]] as const) {
      g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
      for (let y = 0; y <= 1024; y += 64) { const x = cx + Math.sin(y * 0.01 + cx) * 8; y === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 500; i++) { // pebbles
    const x = 20 + r() * 472, y = r() * 1024, rad = 1 + r() * 3.5;
    g.fillStyle = r() > 0.5 ? "rgba(190,160,120,0.55)" : "rgba(30,20,10,0.5)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 260; i++) { // grass encroaching at the edges
    const left = r() > 0.5;
    const x = left ? r() * 46 : 512 - r() * 46, y = r() * 1024;
    g.fillStyle = r() > 0.5 ? "rgba(96,140,60,0.7)" : "rgba(60,96,40,0.7)";
    g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, 7); g.fill();
  }
  for (const [a, b] of [[0, 26], [512, 486]] as const) { // dark contact strip along both edges
    const gr = g.createLinearGradient(a, 0, b, 0);
    gr.addColorStop(0, "rgba(20,14,8,0.55)"); gr.addColorStop(1, "rgba(20,14,8,0)");
    g.fillStyle = gr; g.fillRect(Math.min(a, b), 0, 26, 1024);
  }
});
/** trapezoid dirt path with irregular edges: 3.6 m wide near, 1.6 m far (forced perspective),
 *  7 stations from z +8 to z -12, UV u across / v along (2 texture repeats). */
const pathGeo = () => {
  const N = 7, z0 = 8, z1 = -12, w0 = 3.6, w1 = 1.6;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let s = 7 * 9301 + 49297; const rr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), z = z0 + (z1 - z0) * u, w = w0 + (w1 - w0) * u;
    const j = (i === 0 || i === N - 1) ? 0 : (rr() - 0.5) * 0.5;
    pos.push(PATH_X - w / 2 + j, 0, z, PATH_X + w / 2 + j * 0.7, 0, z);
    uv.push(0, u * 2, 1, u * 2);
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** subtle plaster: near-white base + fine speckles + soft blotches; the lam() colour tints it per house. */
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
/** tree canopy: dark green base + leaf-cluster blobs (lighter + darker), reads as foliage at distance. */
const leafTex = () => ctex("leafClust", 256, 256, (g, r) => {
  g.fillStyle = "#16240f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    const x = r() * 256, y = r() * 256, rad = 6 + r() * 18;
    g.fillStyle = r() > 0.5 ? "rgba(46,84,28,0.55)" : "rgba(8,18,6,0.55)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(120,170,70,0.35)";
    g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 4, 0, 7); g.fill();
  }
});
/** tree bark: dark base + vertical streaks. */
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#1a2416"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(52,72,40,0.6)" : "rgba(8,12,6,0.6)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private tuyul = new Actor(this.root);
  private rudi = new Actor(this.root);
  private lampBulb: THREE.Mesh; // dark in F8 (the kiosk lamp dies)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private kioskWindow: THREE.Mesh; // warm at night, dark in F8 (lamp dies)
  private pumpDisplays: { mesh: THREE.Mesh; dead: boolean }[] = []; // pump 3 stays black
  private tankLid: THREE.Mesh; // round lid, shifted aside in F6
  private tankHole: THREE.Mesh; // black hole under the lid, F6 only
  private peti = new THREE.Group(); // small wooden chest + old coins, F6 only
  private laciPenuh = new THREE.Group(); // drawer overflowing with coins, F7 only
  private koinTanah = new THREE.Group(); // loose coins by pump 2, F4 only
  private jejak = new THREE.Group(); // small footprints pump 3 -> kiosk, F8 only
  private benchGroup = new THREE.Group();
  private clouds: THREE.Mesh[] = [];
  private fireflies: ReturnType<typeof dust>;
  private focus = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
    // ---- sky + moon light ----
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
    // warm lamp light over the bench (night flights only; off in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(0, 3.0, -4.2);
    R.add(this.lampLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path to the SPBU forecourt ----
    // grassHD at rep 160 (10 m/tile): tufts + mottling read at wide distance AND inside the
    // moon shadow — at rep 30 (53 m/tile) the shadowed ground was one flat blue slab (Ajayy 23:20).
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    // dirt path: trapezoid with perspective + dirt texture (pebbles, wheel tracks, grass edges),
    // lit by the night two-tone shader like the grass — the old flat unlit brown plane read as a
    // floating plank (Ajayy 2026-12-09 23:20). Receives the moon shadow like the ground.
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- the SPBU: canopy on 4 tall posts + flat slab, kiosk building, 3 pumps ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the canopy posts do NOT
    // cast shadows. Each 3.6 m post would throw an ~11 m moon shadow across the forecourt
    // and read as blue tape — same failure mode as the pos ronda posts. The kiosk +
    // pumps + bench still cast (short, attached contact shadows), so the SPBU stays grounded.
    // The shadow COLOUR itself is fixed in lights.ts (night lift) + grade.ts (GRADE_NIGHT tintS).
    for (const [px, pz] of [[-3.4, -7.6], [3.4, -7.6], [-3.4, -3.6], [3.4, -3.6]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.11, 0, pz - 0.11), V(px + 0.11, 3.6, pz + 0.11)), woodDark);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    // canopy: ONE flat slab over the pumps (castShadow=false — same rule as the pos ronda
    // roof slabs: its low-moon shadow would land metres away as a floating slab, not a shadow)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.15, 5.6), roofM);
    slab.position.set(0, 3.7, -5.6);
    slab.castShadow = false;
    R.add(slab);
    // canopy fascia: warm yellow band under the slab front edge (flat 2D trim, no text)
    const fascia = new THREE.Mesh(boxGeo(V(-4.3, 3.45, -2.85), V(4.3, 3.62, -2.75)), new THREE.MeshLambertMaterial({ color: "#d9a441" }));
    R.add(fascia);
    // hanging lamp under the canopy front edge (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 3.32, -4.2);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 3.2, -4.2);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 3.5, -4.2);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(0, 3.2, -4.2); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);
    // ---- kiosk: small building behind the pumps (walls + flat roof + warm window + counter) ----
    const kioskWalls = new THREE.Mesh(boxGeo(V(-1.7, 0, -9.0), V(1.7, 2.6, -7.0)), lam("kioskWall", () => ({ map: plasterTex(), color: "#8a7a5e" })));
    kioskWalls.castShadow = true; kioskWalls.receiveShadow = true;
    R.add(kioskWalls);
    const kioskRoof = new THREE.Mesh(boxGeo(V(-1.9, 2.6, -9.2), V(1.9, 2.75, -6.8)), woodDark);
    kioskRoof.castShadow = false;
    R.add(kioskRoof);
    // kiosk window: warm at night, dark when the kiosk lamp dies (F8) — colour set per flight in update()
    this.kioskWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
    this.kioskWindow.position.set(-0.8, 1.55, -6.98);
    R.add(this.kioskWindow);
    // kiosk door (dark, front face right side)
    const kioskDoor = new THREE.Mesh(boxGeo(V(0.5, 0, -7.02), V(1.2, 2.0, -6.98)), new THREE.MeshLambertMaterial({ color: "#3a2a1e" }));
    R.add(kioskDoor);
    // kiosk counter in front of the kiosk (top y 1.05) — Rudi counts the drawer money here (F2/F7)
    const counter = new THREE.Mesh(boxGeo(V(-1.2, 0, -6.5), V(1.2, 1.05, -5.5)), woodM);
    counter.castShadow = true; counter.receiveShadow = true;
    R.add(counter);
    // CCTV monitor on the counter (small dark screen, faint green glow — "memutar rekaman
    // CCTV" is narration setup only; the monitor is an optional static set dressing)
    const cctv = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.04), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    cctv.position.set(-0.75, 1.18, -5.8); cctv.rotation.y = 0.3;
    R.add(cctv);
    const cctvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.7, 0.45) }));
    cctvScreen.position.set(-0.75, 1.18, -5.77); cctvScreen.rotation.y = 0.3;
    R.add(cctvScreen);
    // ---- the three pumps (static boxes + hoses, never moving) ----
    // Pump 3's display stays BLACK in every flight — "pompa nomor tiga tidak menyala".
    // Pumps 1-2 glow warm green at night, pale in the morning (set per flight in update()).
    const makePump = (x: number, z: number, dead: boolean) => {
      const g = new THREE.Group();
      const plinth = new THREE.Mesh(boxGeo(V(-0.45, 0, -0.35), V(0.45, 0.12, 0.35)), new THREE.MeshLambertMaterial({ color: "#3a3a3a" }));
      plinth.castShadow = true;
      g.add(plinth);
      const body = new THREE.Mesh(boxGeo(V(-0.35, 0.12, -0.25), V(0.35, 1.62, 0.25)), new THREE.MeshLambertMaterial({ color: "#c23a3a" }));
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      const band = new THREE.Mesh(boxGeo(V(-0.36, 1.05, -0.26), V(0.36, 1.25, 0.26)), new THREE.MeshLambertMaterial({ color: "#f2ede0" }));
      g.add(band);
      const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.4, 0.6) }));
      disp.position.set(0, 0.75, 0.26);
      g.add(disp);
      this.pumpDisplays.push({ mesh: disp, dead });
      // static hose hanging on the pump's right side + nozzle (never held, never moves)
      const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
      hose.position.set(0.38, 0.9, 0.1);
      g.add(hose);
      const nozzle = new THREE.Mesh(boxGeo(V(0.34, 1.25, 0.05), V(0.44, 1.45, 0.18)), new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
      g.add(nozzle);
      g.position.set(x, 0, z);
      R.add(g);
    };
    makePump(PUMP1.x, PUMP1.z, false);
    makePump(PUMP2.x, PUMP2.z, false);
    makePump(PUMP3.x, PUMP3.z, true);
    // ---- round tank lid on the forecourt (static; shifted aside in F6) ----
    this.tankLid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 20),
      new THREE.MeshLambertMaterial({ color: "#5a5e64" }));
    this.tankLid.position.set(TANK.x, 0.03, TANK.z); this.tankLid.castShadow = true;
    R.add(this.tankLid);
    this.tankHole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 20),
      new THREE.MeshBasicMaterial({ color: "#050505" }));
    this.tankHole.position.set(TANK.x, 0.015, TANK.z); this.tankHole.visible = false;
    R.add(this.tankHole);
    // ---- wooden chest + old coins (F6 only — revealed under the lifted lid) ----
    const chestWood = new THREE.MeshLambertMaterial({ color: "#6a4a30" });
    const chestBase = new THREE.Mesh(boxGeo(V(-0.28, 0, -0.2), V(0.28, 0.3, 0.2)), chestWood);
    chestBase.castShadow = true;
    this.peti.add(chestBase);
    const chestLid = new THREE.Mesh(boxGeo(V(-0.28, 0.3, -0.2), V(0.28, 0.36, 0.02)), chestWood);
    chestLid.rotation.x = -0.9; chestLid.position.set(0, 0.32, -0.18);
    this.peti.add(chestLid);
    const oldGold = new THREE.MeshLambertMaterial({ color: "#c9a44a", emissive: new THREE.Color("#4a3408") });
    for (const [cx, cz, cy] of [[-0.12, 0.05, 0.32], [0.08, -0.06, 0.32], [0.0, 0.08, 0.36], [0.14, 0.06, 0.32], [-0.02, -0.1, 0.32]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10), oldGold);
      coin.position.set(cx, cy, cz);
      this.peti.add(coin);
    }
    // the ONE different coin on top — bigger, brighter (its name is only NARRATED, never drawn as text)
    const oneCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.018, 12),
      new THREE.MeshLambertMaterial({ color: "#e8c45a", emissive: new THREE.Color("#6a4a10") }));
    oneCoin.position.set(0.02, 0.38, 0.0);
    this.peti.add(oneCoin);
    this.peti.position.set(1.05, 0, -3.5); this.peti.visible = false;
    R.add(this.peti);
    // ---- drawer overflowing with coins (F7 morning only — "laci itu penuh, sampai meluber") ----
    const drawer = new THREE.Mesh(boxGeo(V(-0.3, 0, -0.2), V(0.3, 0.18, 0.2)), woodDark);
    drawer.castShadow = true;
    this.laciPenuh.add(drawer);
    const goldM = new THREE.MeshLambertMaterial({ color: "#e8c45a", emissive: new THREE.Color("#6a4a10") });
    for (const [gx, gz, gy] of [[-0.15, -0.05, 0.2], [0.05, 0.08, 0.2], [0.18, -0.08, 0.2], [-0.02, 0.02, 0.26], [0.12, 0.1, 0.26], [-0.2, 0.08, 0.2], [0.22, 0.02, 0.2], [0.0, 0.0, 0.32], [-0.1, 0.06, 0.32], [0.1, -0.04, 0.32]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 10), goldM);
      coin.position.set(gx, gy, gz);
      this.laciPenuh.add(coin);
    }
    // spill: coins cascading over the drawer's front edge onto the counter (the "meluber" beat)
    for (const [gx, gz] of [[-0.18, 0.26], [0.0, 0.3], [0.2, 0.26], [0.08, 0.32]] as const) { // local z <= 0.32 keeps world z >= -5.48 (counter front edge -5.5, scale 1.3)
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10), goldM);
      coin.position.set(gx, 0.015, gz);
      this.laciPenuh.add(coin);
    }
    this.laciPenuh.scale.set(1.3, 1.3, 1.3);
    this.laciPenuh.position.set(0.9, 1.05, -5.9); this.laciPenuh.visible = false;
    R.add(this.laciPenuh);
    // ---- loose coins on the ground by pump 2 (F4 — what the tuyul was clutching) ----
    for (const [cx, cz] of [[1.15, -4.5], [1.3, -4.35], [1.0, -4.4]] as const) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 10),
        new THREE.MeshLambertMaterial({ color: "#c9ccd2" }));
      coin.position.set(cx, 0.03, cz);
      this.koinTanah.add(coin);
    }
    this.koinTanah.visible = false;
    R.add(this.koinTanah);
    // ---- small footprints from pump 3 toward the kiosk (F8 only) ----
    const footM = new THREE.MeshBasicMaterial({ color: "#14100c" });
    for (const [fx, fz, ry] of [[3.0, -5.2, 0.5], [2.4, -4.95, -0.4], [1.8, -4.7, 0.5], [1.2, -4.5, -0.4], [0.8, -4.35, 0.5]] as const) {
      const fp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), footM);
      fp.rotation.x = -Math.PI / 2; fp.rotation.z = ry;
      fp.position.set(fx, 0.025, fz); fp.scale.set(1, 1.8, 1);
      this.jejak.add(fp);
    }
    this.jejak.visible = false;
    R.add(this.jejak);

    // ---- the bench (seat y 0.30) + coffee cup ON it (never held) ----
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(-1.5, BENCH.seatY - 0.04, BENCH.z - 0.275), V(1.5, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    this.benchGroup.add(seat);
    for (const [lx, lz] of [[-1.3, -4.5], [1.3, -4.5], [-1.3, -4.1], [1.3, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      this.benchGroup.add(leg);
    }
    // (no prop on the bench — Rudi carries nothing; the bench stays bare)
    R.add(this.benchGroup);
    // ---- houses: box + pyramid roof + warm windows ----
    const makeHouse = (x: number, z: number, ry: number, w: number, h: number, d: number, wall: string, lit: boolean) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2)), lam("wall" + wall, () => ({ map: plasterTex(), color: wall })));
      walls.castShadow = true; walls.receiveShadow = true;
      g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), lam("roof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
      roof.position.set(0, h + 1.1, 0); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      g.add(roof);
      if (lit) {
        for (const wx of [-w / 4, w / 4]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
          win.position.set(wx, h * 0.5, d / 2 + 0.02);
          g.add(win);
        }
      }
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g);
    };
    makeHouse(-15, -17, 0.15, 6, 3.5, 5, "#6a5a44", true);
    makeHouse(13, -19, -0.2, 5, 3, 4.5, "#5a4a3a", true);
    makeHouse(21, -11, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- two distant silhouette trees for depth in the wide shots ----
    // bark streaks + leaf-cluster texture (Ajayy 23:24: every material must read at wide distance).
    const silTrunk = lam("silTrunk", () => ({ map: barkTex(), color: "#ffffff" }));
    const silLeaf = new THREE.MeshLambertMaterial({ map: leafTex(), color: "#ffffff", emissive: new THREE.Color("#0a1408") });
    for (const [tx, tz, s] of [[-24, -32, 0.9], [24, -30, 0.8]] as const) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 6 * s, 8), silTrunk);
      trunk.position.set(0, 3 * s, 0);
      g.add(trunk);
      for (const [cx, cy, cz, r] of [[0, 6.8, 0, 2.6], [-1.6, 6.0, 0.4, 1.8], [1.6, 6.2, -0.4, 1.8]] as const) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 10, 8), silLeaf);
        c.position.set(cx * s, cy * s, cz * s); c.scale.y = 0.7;
        g.add(c);
      }
      g.position.set(tx, 0, tz);
      R.add(g);
    }

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Rudi expressions per flight + frame (reactions land on the word) */
  private exprRudi(id: number, f: number): Expr {
    switch (id) {
      case 2: return f < 500 ? "neutral" : "nervous"; // counting — always ten thousand short
      case 3: return "neutral"; // waiting, pretending nothing is wrong
      case 4: return "shock"; // the little bald child crawls out from under the pump
      case 5: return f < 1550 ? "shock" : "neutral"; // staring back, then following the pointing arm
      case 6: return "shock"; // the chest of 1980 coins — and one coin with his name
      case 7: return "shock"; // the drawer is FULL — but pump three is dead
      case 8: return "nervous"; // on guard again tonight, lamp just died
      default: return "neutral";
    }
  }

  /** Tuyul expressions per flight + frame */
  private exprTuyul(id: number, f: number): Expr {
    switch (id) {
      case 4: return "neutral"; // big eyes staring at Rudi, clutching a coin
      case 5: return "neutral"; // points down at the tank lid
      case 6: return "neutral"; // watches Rudi lift the lid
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
    // ---- sky, fog, moon sprites, clouds ----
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
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // lamp glow + light: on at night, off in the golden morning — AND off in F8:
    // "Kios yang lampunya baru saja padam." The canopy lamp is the warm point of the night.
    const lampOn = light === "night" && id !== 8;
    this.lampGlow.visible = lampOn;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9;
    this.lampLight.intensity = lampOn ? 8 : 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(lampOn ? 2.9 : 0.15, lampOn ? 1.45 : 0.15, lampOn ? 0.45 : 0.15);
    // kiosk window: warm while the lamp lives, dark once it dies (F8); dim warm in the morning
    (this.kioskWindow.material as THREE.MeshBasicMaterial).color.setRGB(
      id === 8 ? 0.08 : light === "golden" ? 1.2 : 2.2,
      id === 8 ? 0.08 : light === "golden" ? 0.9 : 1.3,
      id === 8 ? 0.1 : light === "golden" ? 0.55 : 0.5);
    // pump displays: pumps 1-2 glow warm green at night / pale in the morning;
    // pump 3's display is BLACK in every flight — it never lights again.
    for (const d of this.pumpDisplays) {
      if (d.dead) (d.mesh.material as THREE.MeshBasicMaterial).color.setRGB(0.05, 0.05, 0.05);
      else if (light === "golden") (d.mesh.material as THREE.MeshBasicMaterial).color.setRGB(0.35, 0.55, 0.4);
      else (d.mesh.material as THREE.MeshBasicMaterial).color.setRGB(0.6, 1.4, 0.6);
    }
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof RUDI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; coin?: boolean; point?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === TUYUL ? "tuy" : "rud"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, coin: !!opts.coin, point: !!opts.point })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // TUYUL LAP ARMS — the tuyul's ONLY arms (hideArms: true suppresses
          // bodyFront's thin hanging pair, which would be a SECOND pair, i.e. four
          // arms in total — Ajayy 2026-12-10 02:05, lock C14). Drawn THICK (24u)
          // with clear hand dots, so they read as arms, not sticks — upper arm +
          // forearm + hand, both resting on the lap. Kid-build geometry (head a=112,
          // torso 0.85, chin ~y640, shoulders ~y665): arms start at the shoulders,
          // bend at the elbows, hands meet on the lap at y778. The tuyul's FACE
          // (two big eyes, bigEyes: true) comes from bodyFront itself — the bald
          // head is NOT covered by any cloth, so no head cover is drawn here.
          // F5 "menunjuk ke bawah": the right arm leaves the lap and points DOWN
          // toward the tank lid — the SAME single p.line with ternary endpoints,
          // so the checklist still counts exactly 2 veil arm lines ending at y778.
          p.line([[235, 665], [240, 710], [262, 778]], "#e8dcc0", 24);
          p.line([[365, 665], opts.point ? [390, 730] : [360, 710], opts.point ? [405, 800] : [338, 778]], "#e8dcc0", 24);
          p.dot(262, 778, 12, "#e8dcc0");
          p.dot(opts.point ? 405 : 338, opts.point ? 800 : 778, 12, "#e8dcc0");
          // F4 "menggenggam koin": one old coin IN the tuyul's right palm (drawn
          // ON the hand — a coin in the grip, never a loose prop in the hand, lock C2).
          if (opts.coin) p.ell(338, 770, 11, 11, "#e8c45a", 2);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Rudi: F2 standing behind the kiosk counter, F3-F5 sitting on the bench,
    // F6 crouching at the tank lid, F7 standing behind the counter (morning), F8 on guard ----
    const showRudi = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7 || id === 8;
    this.rudi.mesh.visible = showRudi;
    if (showRudi) {
      if (id === 2) {
        // standing behind the counter (head + shoulders visible above it)
        place(this.rudi, -0.4, 0, -6.9, RUDI, this.exprRudi(id, f), 51, { mode: "stand" });
      } else if (id === 7) {
        // morning: in front of the counter beside the full drawer, pump 3 dead behind him
        place(this.rudi, 1.6, 0, -5.2, RUDI, this.exprRudi(id, f), 51, { mode: "stand" });
      } else if (id === 6) {
        // "berjongkok" at the tank lid: sit-mode on the ground beside the lid, leaning in (tilt 8)
        place(this.rudi, 0.5, 0, -3.0, RUDI, this.exprRudi(id, f), 51,
          { mode: "sit", tilt: 8 });
      } else if (id === 8) {
        // on guard in front of the dark kiosk, lamp dead (between counter and bench)
        place(this.rudi, 0, 0, -4.9, RUDI, this.exprRudi(id, f), 51, { mode: "stand" });
      } else {
        // F3-F5: sitting on the bench; turns toward the tuyul as it appears (F4) / points (F5)
        const turnR = id === 4 ? 0.2 * smooth((f - 1250) / 40) : id === 5 ? 0.25 : 0;
        const rudiX = id === 5 ? -0.2 : RUDI_X; // F5: slides right toward the tuyul so the
        // two-shot + tank lid all fit the narrow portrait frame (v4 cut him half out of frame left)
        place(this.rudi, rudiX, SIT_Y, SIT_Z, RUDI, this.exprRudi(id, f), 51,
          { mode: "sit", yawOff: turnR });
      }
    }
    // ---- Tuyul: F4 crawls out from under pump 2, F5 points at the tank lid, F6 watches ----
    const showTuyul = id === 4 || id === 5 || id === 6;
    this.tuyul.mesh.visible = showTuyul;
    if (showTuyul) {
      const sway = 0.03 * Math.sin(t * 1.1); // the little body sways gently
      if (id === 4) {
        // soft drop-in settle as it crawls out; turns toward Rudi at the end ("Ia menatap Rudi", f ~1300)
        const settle = 0.12 * Math.exp(-(f - 951) / 8);
        const turnT = -0.15 * smooth((f - 1280) / 30);
        place(this.tuyul, 1.4, 0 + settle + sway, -4.7, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62, coin: true, yawOff: turnT });
      } else if (id === 5) {
        // sits by the tank lid, right arm raised pointing DOWN at it
        place(this.tuyul, 0.6, 0 + sway, -3.9, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62, point: true });
      } else {
        // F6: sits watching Rudi lift the lid, lap arms resting
        place(this.tuyul, 1.6, 0 + sway, -4.1, TUYUL, this.exprTuyul(id, f), 61,
          { mode: "sit", veil: true, hideArms: true, scale: 0.62 });
      }
    }
    // ---- props per flight ----
    // tank lid: closed F1-F5, shifted aside in F6 (hole + chest revealed)
    if (id === 6) { this.tankLid.position.set(TANK.x + 0.7, 0.03, TANK.z + 0.2); this.tankHole.visible = true; }
    else { this.tankLid.position.set(TANK.x, 0.03, TANK.z); this.tankHole.visible = false; }
    this.peti.visible = id === 6; // chest of 1980 coins under the lid
    this.laciPenuh.visible = id === 7; // drawer overflowing with coins (morning)
    this.koinTanah.visible = id === 4; // loose coins by pump 2
    this.jejak.visible = id === 8; // small footprints pump 3 -> kiosk
    this.pool.flush();
    if (showTuyul) this.tuyul.bind();
    if (showRudi) this.rudi.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.2, 1.2, -6.4);
      case 3: return this.focus.set(-0.2, 1.0, -4.3);
      case 4: return this.focus.set(0.7, 0.9, -4.45);
      case 5: return this.focus.set(0.3, 0.7, -3.85);
      case 6: return this.focus.set(1.0, 0.5, -3.6);
      case 7: return this.focus.set(2.25, 1.0, -5.6);
      case 8: return this.focus.set(1.0, 1.0, -5.2);
      default: return this.focus.set(0, 2.0, -6);
    }
  }
}
