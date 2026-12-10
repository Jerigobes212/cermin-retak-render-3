// The Pocong Terminal world: a quiet night terminal — halte shelter with a dim warm
// lamp, a route sign, and a parked angkot (open-sided box, STATIC — it never drives;
// the script has no moving-vehicle claim at all). Inside the angkot: rows of benches,
// the driver's seat, and a small flat rear-view mirror panel. One three.js scene,
// posed per frame from the flow timeline (story.ts: 29 storyboard shots). Implements
// FlowWorld: root + update(id, f, cam, scene) -> focus point.
// UJI KABUT (Ajayy 2026-12-11 01:05 WIB): fog per-shot ONLY (story.ts FOG_SHOT —
// S01/S06/S07/S08/S24), applied as an override in update(); every other shot uses
// the base no-fog preset (C1). S28 penutup: the road texture scrolls slowly
// (parallax — the angkot "leaves the terminal", camera stays static).
//
// ANTI-DEFECT (lessons from Kuntilanak + Pocong): NO mist cards anywhere; NO held
// props (the 1980 banknote LIES STATIC on the back bench, Bambang NEVER holds it —
// C2; the route sign + mirror are STATIC SET, never in a hand); NO beams/flashlights,
// so no NOINK cone risk at all. Night mood comes from LIGHT (moon key + dim warm
// halte lamp), never fog cards. The mirror is NOT a real reflection: a flat panel
// with a canvas texture of two dark pocong eyes (the ghost's face card).
import * as THREE from "three";
import { Pen, bodyFront, BAMBANG, PASS1, PASS2, PASS3, PASS4, WAITER, KID, POCONG, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { dust } from "./pbrkit";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile, FOG_SHOT } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const q = (v: number, n = 120) => Math.round(v * n) / n;

/** blink 0..1 (C16 — Ajayy 2026-12-10 05:18: kedip lebih kentara di close-up):
 *  close-up = 7-frame blink every ~1.2 s (half, 5x full, half); wide = the old
 *  4-frame blink every ~1.7 s. Deterministic per character (seed phase) — no random,
 *  so frame-exact splicing is preserved. */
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

// ---- terminal layout ----
// Angkot open-sided box: x -3,5..1,5, z -7,5..-3,9 (near side OPEN to the camera).
// Back bench (pocong seat) z = -4,3; middle bench z = -5,9; driver seat x = -2,6, z = -6,6.
// Spion panel x = -1,6, y 1,6, z = -6,9. Halte shelter x 3..6,5, z -7,5..-4,5.
// Papan jurusan x = 4,5, z = -6,5.
const WALL_Z = -7.5; // angkot far wall
const BENCH = { x: 0.55, z: -4.3, seatY: 0.3 }; // back bench centre + seat height (seat top 0.34)
const BAMBANG_X = -2.6; // driver seat x
const POCONG_X = 0.55; // pocong's seat on the back bench
const POCONG_Y = 0.0; // full-size pocong (scale 1.0): card on the ground, butt ON the seat top
const POCONG_Z = -3.9; // pocong card sits FORWARD of the bench front face (-4.025)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)
const PATH_X = 0.5;

/** pocong hop path (S06-S08, storyboard): from the dark far end of the terminal
 *  (3.5, -10) around the angkot's rear wall (never THROUGH it — the rear wall is
 *  solid x 1.45..1.65) to the open side, then in through the open side to the
 *  back bench (0.55, -4.3). Waypoints: far end -> east of rear wall -> in front
 *  of the open side -> bench. Hop window f597-873, landings on the "Duk" words
 *  (f680/707/725) + a small hop at the end of S06 (f640) + hop-in landings. */
const HOP_PATH: [number, number][] = [[3.5, -10], [2.6, -5.5], [1.6, -3.2], [0.55, -4.3]];
const HOP_SEG = HOP_PATH.slice(0, -1).map(([x0, z0], i) => Math.hypot(HOP_PATH[i + 1][0] - x0, HOP_PATH[i + 1][1] - z0));
const HOP_TOTAL = HOP_SEG.reduce((a, b) => a + b, 0);
const hopPos = (hu: number): [number, number] => {
  let d = clamp01(hu) * HOP_TOTAL;
  for (let i = 0; i < HOP_SEG.length; i++) {
    if (d <= HOP_SEG[i] || i === HOP_SEG.length - 1) {
      const s = HOP_SEG[i] === 0 ? 0 : clamp01(d / HOP_SEG[i]);
      return [HOP_PATH[i][0] + (HOP_PATH[i + 1][0] - HOP_PATH[i][0]) * s, HOP_PATH[i][1] + (HOP_PATH[i + 1][1] - HOP_PATH[i][1]) * s];
    }
    d -= HOP_SEG[i];
  }
  return HOP_PATH[HOP_PATH.length - 1];
};
const HOP_LAND = [640, 680, 707, 725, 773, 821, 873];
const hopYAt = (f: number) => {
  if (f < 597 || f >= 873) return 0;
  let prev = 597;
  for (const land of HOP_LAND) {
    if (f < land) return 0.3 * Math.abs(Math.sin(Math.PI * (f - prev) / (land - prev)));
    prev = land;
  }
  return 0;
};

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

/** papan jurusan — 2D TEXT on the sign board (never generated): "TERMINAL" +
 *  arrow "KE SINI". Must READ in the F8 close-up, so the font is big and bold.
 *  The board points "ke sini, ke terminal ini juga" (F8). */
const signTex = () => ctex("routeSign", 1024, 512, (g) => {
  g.fillStyle = "#1e3a6a"; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "#ffe330"; g.lineWidth = 14; g.strokeRect(18, 18, 988, 476);
  g.fillStyle = "#ffe330"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 120px Arial";
  g.fillText("TERMINAL", 512, 150);
  g.font = "bold 96px Arial";
  g.fillText("←  KE SINI", 512, 340);
});
/** kaca spion — BUKAN refleksi nyata: panel datar kecil berisi kartu wajah pocong
 *  (dua mata besar gelap + catchlight, di atas kaca hijau-abu gelap). Staged as a
 *  flat mirror card, per the script team's note. Must READ in F6/F12/F14. */
const spionTex = () => ctex("spionFace", 512, 320, (g) => {
  g.fillStyle = "#3a4a44"; g.fillRect(0, 0, 512, 320);
  // faint glass smudges / reflections
  g.fillStyle = "rgba(220,235,225,0.10)";
  g.beginPath(); g.ellipse(120, 70, 130, 34, -0.4, 0, 7); g.fill();
  g.beginPath(); g.ellipse(420, 260, 110, 26, -0.3, 0, 7); g.fill();
  // a hint of white shroud at the mirror edge (storyboard S23/S27: the ghost's
  // white cloth just visible around the eyes — the eyes must still dominate)
  g.fillStyle = "#efe9da";
  g.beginPath(); g.ellipse(256, 330, 200, 46, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(40, 180, 34, 90, 0.15, 0, 7); g.fill();
  g.beginPath(); g.ellipse(472, 180, 34, 90, -0.15, 0, 7); g.fill();
  // two big dark pocong eyes (same language as the veil face: #221627, catchlight)
  for (const cx of [180, 332] as const) {
    g.fillStyle = "#221627";
    g.beginPath(); g.ellipse(cx, 160, 62, 78, 0, 0, 7); g.fill();
    g.strokeStyle = "#14101a"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(cx - 18, 132, 10, 0, 7); g.fill();
  }
});
/** uang lusuh 1980 — 2D TEXT on a worn banknote lying STATIC on the back bench
 *  (F9 close-up): big year "1980" + the words "seribu sembilan ratus delapan puluh".
 *  Never held by anyone (C2). */
const moneyTex = () => ctex("money1980", 1024, 512, (g) => {
  g.fillStyle = "#9a8a5a"; g.fillRect(0, 0, 1024, 512);
  // worn edges + stains
  g.fillStyle = "rgba(60,45,20,0.25)";
  for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 512, 12 + Math.random() * 40, 0, 7); g.fill(); }
  g.strokeStyle = "#6a5a34"; g.lineWidth = 10; g.strokeRect(22, 22, 980, 468);
  g.fillStyle = "#2a2410"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 150px Arial";
  g.fillText("1980", 512, 180);
  g.font = "bold 54px Arial";
  g.fillText("SERIBU SEMBILAN RATUS", 512, 330);
  g.fillText("DELAPAN PULUH", 512, 410);
});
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
  private pocong = new Actor(this.root);
  private bambang = new Actor(this.root);
  private pass1 = new Actor(this.root);
  private pass2 = new Actor(this.root);
  private pass3 = new Actor(this.root);
  private pass4 = new Actor(this.root);
  private pass5 = new Actor(this.root);
  private waiter = new Actor(this.root); // S19 sosok menunggu (dari belakang, sepia)
  private kid = new Actor(this.root); // S25 anak di pangkuan ibu (skala 0,5)
  private lampBulb: THREE.Mesh; // halte lamp bulb (dim warm at night, off in the morning)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private mirrorGlow: THREE.Sprite; // outro ambient pulse (F14 — anti-freeze, pelajaran Ep 16)
  private terminalGroup = new THREE.Group();
  private angkotGroup = new THREE.Group();
  private signBoard = new THREE.Group(); // papan jurusan (sways gently in F1-F2)
  private mirror = new THREE.Group(); // spion panel (S11/S23/S27/S28 only)
  private money = new THREE.Mesh(); // uang 1980 (S16/S17/S22 only)
  private pathTex: THREE.Texture | null = null; // dirt path texture (S28 parallax scroll)
  private groundTex: THREE.Texture | null = null; // grass texture (S28 parallax scroll)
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
    // halte lamp: the ONLY warm point at night (dim redup, per script) — off in the morning.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(4.7, 2.55, -5.6);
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

    // ---- ground: dark night grass + dirt path to the terminal ----
    const gtex = grassHD(); const gtexRep = rep(gtex, 160, 160); this.groundTex = gtexRep;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtexRep, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const pathTex = dirtTex(); this.pathTex = pathTex;
    const path = new THREE.Mesh(pathGeo(),
      lam("dirtPath", () => ({ map: pathTex, color: "#ffffff" })));
    path.position.set(0, 0.02, 0); path.receiveShadow = true;
    R.add(path);

    // ---- ANGKOT (open-sided box, STATIC — never drives) ----
    // Body: teal #2f6a7a + yellow stripe; far wall + roof + end walls; NEAR SIDE OPEN
    // so the camera sees the benches inside (dollhouse cutaway, like the classroom).
    // Roof slab variable MUST stay named `slab` — scripts/pre-render-check.py
    // asserts the literal string "slab.castShadow = false" (Ep 9 pattern).
    const A = this.angkotGroup;
    const bodyM = lam("angkotBody", () => ({ map: plasterTex(), color: "#2f6a7a" }));
    const stripeM = lam("angkotStripe", () => ({ map: plasterTex(), color: "#d9a521" }));
    const floorM = lam("angkotFloor", () => ({ map: planksHD(), color: "#5a4632" }));
    const benchM = lam("angkotBench", () => ({ map: planksHD(), color: "#8a6a44" }));
    const benchLegM = lam("angkotBenchLeg", () => ({ map: planksHD(), color: "#6a4a30" }));
    const glassM = new THREE.MeshLambertMaterial({ color: "#0a0f16" });
    const farWall = new THREE.Mesh(boxGeo(V(-3.5, 0, WALL_Z - 0.15), V(1.5, 2.0, WALL_Z)), bodyM);
    farWall.castShadow = true; farWall.receiveShadow = true;
    A.add(farWall);
    // stripe along the far wall + side
    const stripe = new THREE.Mesh(boxGeo(V(-3.5, 0.95, WALL_Z + 0.01), V(1.5, 1.15, WALL_Z + 0.03)), stripeM);
    A.add(stripe);
    // windows on the far wall (dark glass, Lambert — not Basic, so they stay dark at night)
    for (const wx of [-2.6, -0.9, 0.8] as const) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), glassM);
      win.position.set(wx, 1.5, WALL_Z + 0.02);
      A.add(win);
    }
    // roof slab over the angkot (castShadow=false — long moon shadows read as blue tape)
    const slab = new THREE.Mesh(boxGeo(V(-3.7, 2.0, -7.65), V(1.7, 2.15, -3.8)), lam("angkotRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
    slab.castShadow = false; slab.receiveShadow = true;
    A.add(slab);
    // floor (low plank floor the benches stand on)
    const aFloor = new THREE.Mesh(boxGeo(V(-3.5, 0, -7.5), V(1.5, 0.06, -3.9)), floorM);
    aFloor.receiveShadow = true;
    A.add(aFloor);
    // end walls: front (x -3.5, windshield) + rear (x 1.5)
    const frontWall = new THREE.Mesh(boxGeo(V(-3.55, 0, -7.5), V(-3.35, 2.0, -3.9)), bodyM);
    frontWall.castShadow = true; frontWall.receiveShadow = true;
    A.add(frontWall);
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), glassM);
    shield.rotation.y = Math.PI / 2; shield.position.set(-3.34, 1.5, -6.4);
    A.add(shield);
    const rearWall = new THREE.Mesh(boxGeo(V(1.45, 0, -7.5), V(1.65, 2.0, -3.9)), bodyM);
    rearWall.castShadow = true; rearWall.receiveShadow = true;
    A.add(rearWall);
    // wheels (STATIC — the angkot never moves): 4 dark cylinders. The NEAR-side pair
    // sits at the EXTREME ends of the body (x -3.4 / 1.4) and small (r 0.18) — v3
    // (QC f1330 v2): the near wheels at x -3.0/1.2 were still black discs on the
    // close-up axis (F5/F7), hiding the lap. At the ends they stay out of the
    // bench close-ups and only peek at the bottom corners of the wides.
    const wheelM = new THREE.MeshLambertMaterial({ color: "#2a2a2a" });
    const hubM = new THREE.MeshLambertMaterial({ color: "#a8a8a8" });
    // v4 (QC f2780/f2950 v2): roda jauh (0.5, -7.45) mengintip di atas bangku
    // belakang di F14 seperti bola gelap melayang — kedua roda jauh kini di ujung
    // kiri bawah bodi (x -2.5/-3.0), di luar frame kamera F14 (sumbu x -0,5).
    for (const [wx, wz, wr] of [[-3.4, -3.98, 0.18], [1.4, -3.98, 0.18], [-2.5, -7.45, 0.3], [-3.0, -7.45, 0.3]] as const) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.18, 16), wheelM);
      wh.rotation.x = Math.PI / 2; wh.position.set(wx, wr * 0.9, wz);
      A.add(wh);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.4, wr * 0.4, 0.2, 10), hubM);
      hub.rotation.x = Math.PI / 2; hub.position.set(wx, wr * 0.9, wz);
      A.add(hub);
    }
    // sliding door, OPEN: panel slid back FLAT against the rear end wall (edge-on
    // to the cameras — v2 (QC f600 v1): the panel at z=-4.0 stood mid-frame like a
    // giant slab, splitting Bambang and the pocong in F4)
    const doorM = lam("angkotDoor", () => ({ map: plasterTex(), color: "#2f6a7a" }));
    const doorPanel = new THREE.Mesh(boxGeo(V(1.32, 0.06, -5.5), V(1.44, 1.9, -4.0)), doorM);
    doorPanel.castShadow = false;
    A.add(doorPanel);
    // benches: back bench (pocong seat, BENCH) + middle bench + driver seat
    const makeBench = (x: number, z: number, w = 1.2) => {
      const seat = new THREE.Mesh(boxGeo(V(x - w / 2, BENCH.seatY - 0.04, z - 0.275), V(x + w / 2, BENCH.seatY + 0.04, z + 0.275)), benchM);
      seat.castShadow = true; seat.receiveShadow = true;
      A.add(seat);
      for (const [lx, lz] of [[x - w / 2 + 0.1, z - 0.2], [x + w / 2 - 0.1, z - 0.2], [x - w / 2 + 0.1, z + 0.2], [x + w / 2 - 0.1, z + 0.2]] as const) {
        const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
        leg.castShadow = true;
        A.add(leg);
      }
      // backrest (low, so seated cards stay readable)
      const back = new THREE.Mesh(boxGeo(V(x - w / 2, BENCH.seatY + 0.04, z - 0.32), V(x + w / 2, BENCH.seatY + 0.5, z - 0.24)), benchM);
      back.castShadow = false;
      A.add(back);
    };
    makeBench(BENCH.x, BENCH.z, 1.2); // back bench — pocong's seat
    makeBench(-1.5, -5.9, 1.2); // middle bench — passengers F13
    // driver seat (single seat + backrest + steering wheel — all static, never held)
    const dSeat = new THREE.Mesh(boxGeo(V(BAMBANG_X - 0.3, 0.26, -6.85), V(BAMBANG_X + 0.3, 0.34, -6.3)), benchM);
    dSeat.castShadow = true; dSeat.receiveShadow = true;
    A.add(dSeat);
    const dBack = new THREE.Mesh(boxGeo(V(BAMBANG_X - 0.3, 0.34, -6.9), V(BAMBANG_X + 0.3, 0.85, -6.82)), benchM);
    A.add(dBack);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 20), new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
    wheel.position.set(BAMBANG_X, 1.05, -7.05); wheel.rotation.x = -0.5;
    A.add(wheel);
    // ---- spion (rear-view mirror): flat panel + frame, glass = pocong-eyes texture ----
    const mirrorFrame = new THREE.Mesh(boxGeo(V(-1.9, 1.42, -6.95), V(-1.3, 1.78, -6.88)), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    this.mirror.add(mirrorFrame);
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32),
      new THREE.MeshBasicMaterial({ map: spionTex() }));
    mirrorGlass.position.set(-1.6, 1.6, -6.87);
    this.mirror.add(mirrorGlass);
    const mirrorArm = new THREE.Mesh(boxGeo(V(-1.64, 1.78, -6.95), V(-1.56, 2.0, -6.9)), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    this.mirror.add(mirrorArm);
    this.mirror.visible = false;
    A.add(this.mirror);
    // mirror glow sprite (outro ambient pulse, F14 — anti-freeze, pelajaran Ep 16)
    this.mirrorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.9, 1.0, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.mirrorGlow.position.set(-1.6, 1.6, -6.8); this.mirrorGlow.scale.setScalar(1.2); this.mirrorGlow.layers.set(NOINK);
    this.mirrorGlow.visible = false;
    A.add(this.mirrorGlow);
    // ---- uang 1980: lies STATIC on the back bench (F9 only), never held ----
    this.money = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25),
      new THREE.MeshBasicMaterial({ map: moneyTex() }));
    this.money.rotation.x = -Math.PI / 2; this.money.rotation.z = 0.2;
    this.money.position.set(-0.05, BENCH.seatY + 0.05, BENCH.z);
    this.money.visible = false;
    A.add(this.money);
    R.add(this.angkotGroup);

    // ---- HALTE SHELTER + PAPAN JURUSAN (terminal set) ----
    const T = this.terminalGroup;
    const halteM = lam("halteWall", () => ({ map: plasterTex(), color: "#8a7a5a" }));
    const postM = lam("haltePost", () => ({ map: planksHD(), color: "#7a5a3c" }));
    // shelter roof slab (castShadow=false — same lesson as the angkot roof)
    const halteSlab = new THREE.Mesh(boxGeo(V(2.9, 3.0, -7.6), V(6.6, 3.15, -4.4)), lam("halteRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" })));
    halteSlab.castShadow = false; halteSlab.receiveShadow = true;
    T.add(halteSlab);
    // shelter posts (castShadow=false — long moon shadows read as blue tape, C13)
    for (const px of [3.1, 6.4] as const) {
      for (const pz of [-7.4, -4.6] as const) {
        const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 3.0, pz + 0.09)), postM);
        post.castShadow = false; post.receiveShadow = true;
        T.add(post);
      }
    }
    // halte back wall (low, half height — shelter stays open)
    const halteWall = new THREE.Mesh(boxGeo(V(2.9, 0, -7.6), V(6.6, 1.2, -7.45)), halteM);
    halteWall.castShadow = true; halteWall.receiveShadow = true;
    T.add(halteWall);
    // halte bench row (passengers sit here in F13)
    const hBench = new THREE.Mesh(boxGeo(V(3.2, 0.26, -5.75), V(6.3, 0.34, -5.2)), benchM);
    hBench.castShadow = true; hBench.receiveShadow = true;
    T.add(hBench);
    for (const [lx, lz] of [[3.4, -5.65], [6.1, -5.65], [3.4, -5.3], [6.1, -5.3]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, 0.3, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      T.add(leg);
    }
    // halte lamp: cap + cord + bulb (dim warm at night, off in the morning)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(4.7, 2.72, -5.6);
    T.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.25) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(4.7, 2.62, -5.6);
    T.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(4.7, 2.9, -5.6);
    T.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    this.lampGlow.position.set(4.7, 2.62, -5.6); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    T.add(this.lampGlow);
    // ---- papan jurusan (sways gently in F1-F2) ----
    const signPostM = lam("signPost", () => ({ map: planksHD(), color: "#4a3426" }));
    for (const px of [2.0, 3.2] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.06, 0, -6.26), V(px + 0.06, 1.55, -6.14)), signPostM);
      post.castShadow = false;
      this.signBoard.add(post);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95),
      new THREE.MeshBasicMaterial({ map: signTex() }));
    // NOTE: plane 0,02 m DI DEPAN muka depan backing box (z -6,2) — v2 (QC f1550
    // v1): plane sebidang dengan box = z-fighting, box gelap menutupi teks.
    sign.position.set(2.6, 2.05, -6.18);
    this.signBoard.add(sign);
    const signBack = new THREE.Mesh(boxGeo(V(1.65, 1.58, -6.24), V(3.55, 2.52, -6.2)), new THREE.MeshLambertMaterial({ color: "#1a2a4a" }));
    this.signBoard.add(signBack);
    T.add(this.signBoard);
    R.add(this.terminalGroup);

    // ---- 3 distant houses for depth in the wide shots ----
    const houseM = lam("houseWall", () => ({ map: plasterTex(), color: "#7a6a4a" }));
    const houseRoofM = lam("houseRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    for (const [hx, hz, hw] of [[-16, -22, 5], [2, -26, 6], [18, -20, 5]] as const) {
      const g = new THREE.Group();
      const wall = new THREE.Mesh(boxGeo(V(-hw / 2, 0, -1.5), V(hw / 2, 2.6, 1.5)), houseM);
      wall.castShadow = true;
      g.add(wall);
      const hroof = new THREE.Mesh(boxGeo(V(-hw / 2 - 0.4, 2.6, -1.9), V(hw / 2 + 0.4, 2.9, 1.9)), houseRoofM);
      hroof.castShadow = false;
      g.add(hroof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8),
        new THREE.MeshBasicMaterial({ color: "#3a2a12" }));
      win.position.set(0, 1.4, 1.52);
      g.add(win);
      g.position.set(hx, 0, hz);
      R.add(g);
    }

    // ---- two distant silhouette trees for depth in the wide shots ----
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

  /** Bambang expressions per shot (storyboard): S02 neutral (ngetem), S10 nervous
   *  (menelan ludah — the swallow itself is not animatable; the CU + sweat carries
   *  it), S11 shock (mata di spion), S12 nervous (menoleh ke pocong), S15a dazed
   *  (bingung, kepala menoleh), S18 neutral (melamun), S20 neutral (sadar/iba),
   *  S21 neutral (tenang-waspada), S24 relief (pagi, lega), S25 neutral (menyetir
   *  di kerumunan), S26 relief (senyum lega), S28 smile_closed (menyetir, senyum
   *  tipis pagi). */
  private exprBambang(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // ngetem terakhir, terminal sudah sepi
      case 10: return "nervous"; // menelan ludah — CU + keringat
      case 11: return "shock"; // two dark eyes stare back from the mirror
      case 12: return "nervous"; // he turns back to the pocong on the bench
      case 15: return "dazed"; // bingung — mengikuti arah tunjuk pocong
      case 19: return "neutral"; // melamun — teringat 20 tahun lalu
      case 21: return "neutral"; // sadar / iba — pocong hanya ingin pulang
      case 22: return "neutral"; // tenang-waspada — menatap spion lagi
      case 25: return "relief"; // pagi, terminal ramai lagi, dia selamat
      case 26: return "neutral"; // menyetir di kerumunan pagi
      case 27: return "relief"; // senyum lega
      case 29: return "smile_closed"; // menyetir pergi, senyum tipis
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
    // UJI KABUT per-shot (story.ts FOG_SHOT): override fog HANYA di 5 shot yang
    // ditandai [UJI KABUT]; shot lain memakai fog base lights.ts (C1, tanpa kabut).
    const fg = FOG_SHOT[id];
    if (fg) { this.fog.near = fg.near; this.fog.far = fg.far; }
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
    // halte lamp: dim warm at night (the script's "lampu halte menyala redup") + in the
    // sepia memory (warm evening), OFF in the morning.
    const lampOn = light === "night" || light === "sepia";
    this.lampLight.intensity = lampOn ? 8 : 0;
    this.lampGlow.visible = lampOn;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(
      lampOn ? 1.0 : 0.12, lampOn ? 0.62 : 0.12, lampOn ? 0.25 : 0.13);
    // papan jurusan bergoyang pelan (S01/S03/S15b, per storyboard) — static afterwards.
    this.signBoard.rotation.z = (id === 1 || id === 3 || id === 16) ? 0.02 * Math.sin(t * 1.5) : 0;
    // spion panel: only in the mirror shots (S11 OTS / S23 / S27 / S28) — the eyes in the glass.
    this.mirror.visible = id === 11 || id === 24 || id === 28 || id === 29;
    // uang 1980: only in the money shots (S16/S17/S22) — it lies on the back bench
    // the whole night, but the camera only looks at it in these shots.
    this.money.visible = id === 17 || id === 18 || id === 23;
    // ambient motion on the static mirror close-ups (pelajaran Ep 16: JANGAN tableau
    // statis penuh): the mirror glow breathes slowly so pixels keep changing.
    // S23 (82f) + S27 (162f) + S28 outro — without it the frozen-check trips.
    this.mirrorGlow.visible = id === 24 || id === 28 || id === 29;
    if (id === 24 || id === 28 || id === 29) {
      (this.mirrorGlow.material as THREE.SpriteMaterial).opacity = 0.22 + 0.14 * Math.sin(t * 2.2);
      this.mirrorGlow.scale.setScalar(1.2 + 0.18 * Math.sin(t * 2.2));
    }
    // S28 penutup (storyboard: angkot meninggalkan terminal, latar bergerak pelan):
    // the road + grass textures scroll slowly (0,9 m/dtk) — the angkot itself stays
    // parked, the camera stays static; only the ground moves (parallax).
    const scroll = id === 29 ? -(f - 2960) * 0.003 : 0;
    if (this.pathTex) this.pathTex.offset.y = scroll;
    if (this.groundTex) this.groundTex.offset.y = scroll;
    // ---- fireflies (night only — in the morning/sepia they would read as green specks) ----
    this.fireflies.pts.visible = light === "night";
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof BAMBANG, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; point?: number; backView?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const tag = outfit === POCONG ? "poc" : outfit === BAMBANG ? "bam" : outfit === PASS1 ? "p1" : outfit === PASS2 ? "p2" : outfit === PASS4 ? "p4" : outfit === WAITER ? "wai" : outfit === KID ? "kid" : "p3";
      const key = `F|${tag}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, point: q(opts.point ?? 0, 20), back: !!opts.backView })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms, backView: opts.backView });
        if (opts.shroudVeil) {
          // SHROUD VEIL: the pocong's head cloth (sit-mode adult head: crown ~y322,
          // chin ~y558, centre ~(300, 440); drawn with margin so seed noise / head
          // rotation never exposes the UNDERLYING bodyFront face) — a tied knot on
          // top, cloth folds, and a dark rope tie under the chin that SEPARATES the
          // head cloth from the body cloth — without it the two white masses merge
          // into one sack (round-1 defect, f450/f650). The face ITSELF (two big dark
          // eyes, below) is drawn ON this cloth — AMANDEMENT 2026-12-10, Ajayy 02:07.
          // The hem is a short shroud fold draped over the seat's front edge (bottom
          // y860, just below seat-top y818) — it ends ON the bench, it is NOT legs.
          // The sit legs are NOT drawn for the pocong (hideLegs): the old bundle
          // tried to COVER the two thin sit-mode legs, but their shoes poked out past
          // the bundle's bottom corners and read as grey sticks piercing the bench
          // plank (Ajayy 2026-12-10 00:43).
          p.poly([[205, 380], [240, 342], [300, 332], [360, 342], [395, 380], [408, 450], [398, 530], [370, 585], [300, 598], [230, 585], [202, 530], [192, 450]], "#f2ede0", 4);
          // knot: tied bundle on top of the head — the pocong's signature, drawn BIG
          p.ell(300, 318, 40, 24, "#f2ede0", 3.5);
          p.ell(300, 292, 14, 18, "#f2ede0", 3);
          p.line([[300, 304], [300, 338]], "#d8d0ba", 4);
          // cloth folds (light grey, no ink — fabric, not a mask)
          p.line([[258, 370], [252, 550]], "#cfc7b0", 3, false);
          p.line([[342, 370], [348, 550]], "#cfc7b0", 3, false);
          // outer folds + soft cloth shading (Ajayy 23:24: the shroud fabric must read, not flat white)
          p.line([[228, 390], [222, 540]], "#cfc7b0", 2.5, false);
          p.line([[372, 390], [378, 540]], "#cfc7b0", 2.5, false);
          p.line([[240, 410], [236, 530]], "#f7f3e8", 6, false);
          // FACE (AMANDEMENT 2026-12-10, Ajayy 02:07 "pocong gapunya tangan anj terus gapunya
          // wajah juga" — the old "TIDAK PUNYA WAJAH / jangan pernah menggambar wajah pada
          // pocong" rules are REVOKED by that order): the pocong was a blank white sack that
          // read as "seen from behind", and its thin stick arms were ambiguous (four arms
          // in one shot, none in another). It now has TWO BIG DARK EYES on the head cloth
          // (ricksclips: big eyes are the house style — same ~1/4-face-width language as
          // the human big eyes, but dark sockets instead of white ovals + pupil) with a
          // small white catchlight in each, so the face reads at a glance in every shot.
          // No mouth yet — decided from stills (eyes alone may be enough for a ghost).
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans
          // (the `blink` value computed in place() is already in scope here, and already
          // in the pool cache key). Half-closed: the dark socket squashes vertically;
          // fully closed: a dark lid line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#221627");
            p.stroke([[322, 452], [362, 452]], 5, "#221627");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#221627", 2.5);
            p.ell(342, 452, 22, eyeRy, "#221627", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // dark rope tie under the chin: head cloth / body cloth separation
          p.band([[215, 590], [385, 590]], "#8a6a42", 13, 1.5);
          // hem: shroud fold draped over the seat's front edge (drawn BEFORE the arms,
          // so the hands rest visibly ON it, not under it)
          p.poly([[228, 752], [372, 752], [408, 860], [192, 860]], "#f2ede0", 4);
          // tie band at the hem
          p.band([[205, 840], [395, 840]], "#ddd5c0", 10, 1.5);
          // arms resting on the lap (in front of the torso, on top of the hem) — the pocong's
          // ONLY arms (hideArms: true suppresses bodyFront's thin hanging pair, which was
          // the "four arms" defect). Drawn THICK (24u) with clear hand dots, so they
          // read as arms, not sticks — upper arm + forearm + hand, both on the lap.
          // POINTING (storyboard S13/S14): `point` 0 -> 1 -> 2 raises the arms in two
          // stages — 0 = folded in lap, 1 = both raised to the chest (S13), 2 = right
          // arm extended pointing right, left arm stays at the chest (S14). The SAME
          // two arm lines, endpoints lerped by `point`. Literal y778 stays in each
          // line as the lap branch (pre-render-check arm-count pattern, Ep 17).
          // The arms are drawn ON the same card, so they follow the body transform
          // (parent/anchor rule, C2) — never floating prop arms.
          const pt = opts.point ?? 0;
          const lp3 = (a: number, b: number, c: number) => pt <= 1 ? a + (b - a) * pt : b + (c - b) * (pt - 1);
          p.line([[224, 610], [lp3(222, 235, 235), lp3(700, 655, 655)], [lp3(252, 280, 280), lp3(778, 640, 640)]], "#efe9da", 24);
          p.line([[376, 610], [lp3(378, 365, 430), lp3(700, 655, 560)], [lp3(348, 320, 485), lp3(778, 640, 445)]], "#efe9da", 24);
          p.dot(lp3(252, 280, 280), lp3(778, 640, 640), 12, "#efe9da");
          p.dot(lp3(348, 320, 485), lp3(778, 640, 445), 12, "#efe9da");
          // centre seam down the torso (shroud fold) — the white band first erases the
          // 4 shirt buttons bodyFront draws on every outfit (a shroud has no buttons)
          p.line([[300, 595], [300, 752]], "#f2ede0", 16, false);
          p.line([[300, 620], [300, 748]], "#cfc7b0", 3, false);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Bambang (storyboard): S02 duduk kursi sopir menghadap terminal; S10 CU
    // wajah (menelan ludah); S11 OTS ke spion (backView — bahu/belakang kepala di
    // foreground kiri, spion tajam); S12 two-shot menoleh ke pocong; S15a CU kepala
    // menoleh kiri->kanan; S18 CU melamun; S20 two-shot kembali kini; S21 CU menatap
    // spion; S24 berdiri kecil di dekat pintu (pagi); S25 menyetir di kerumunan;
    // S26 MCU senyum lega; S28 menyetir pergi. ----
    const showBambang = id === 2 || id === 10 || id === 11 || id === 12 || id === 15 || id === 19 || id === 21 || id === 22 || id === 25 || id === 26 || id === 27 || id === 29;
    this.bambang.mesh.visible = showBambang;
    if (showBambang) {
      if (id === 2) {
        // S02: duduk kursi sopir, menghadap kanan (ke terminal) — yawOff +0,5
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(2, f), 51,
          { mode: "sit", yawOff: 0.5 });
      } else if (id === 11) {
        // S11 OTS: bahu/belakang kepala di foreground kiri — backView, menghadap spion
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(11, f), 51,
          { mode: "sit", yawOff: 0.4, backView: true });
      } else if (id === 12 || id === 21) {
        // S12/S20 two-shot: menoleh ke pocong di bangku belakang
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(id, f), 51,
          { mode: "sit", yawOff: 0.9 });
      } else if (id === 15) {
        // S15a: kepala menoleh kiri -> kanan mengikuti arah tunjuk (~40 frame)
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(15, f), 51,
          { mode: "sit", yawOff: -0.3 + 0.9 * clamp01((f - 1494) / 40) });
      } else if (id === 19) {
        // S18: melamun, menatap keluar jendela (kanan)
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(19, f), 51,
          { mode: "sit", yawOff: 0.5 });
      } else if (id === 25) {
        // S24 pagi: berdiri kecil di dekat pintu angkot
        place(this.bambang, 1.0, 0, -4.2, BAMBANG, this.exprBambang(25, f), 51,
          { mode: "stand", yawOff: -0.3 });
      } else {
        // S10/S21/S26 CU wajah + S26/S29 menyetir: kursi sopir, menghadap spion/depan
        place(this.bambang, BAMBANG_X, 0, -6.0, BAMBANG, this.exprBambang(id, f), 51,
          { mode: "sit", yawOff: id === 29 ? 0.2 : 0.4 });
      }
    }
    // ---- Pocong (storyboard): S06 berdiri di ujung terminal gelap, lalu melompat
    // (S06-S08: jalur HOP_PATH memutar dinding belakang angkot, masuk lewat sisi
    // terbuka, duduk di bangku belakang f873); S09 duduk close-up menghadap kamera
    // (yawOff -0,28); S13 angkat 2 lengan ke dada; S14 lengan kanan menunjuk;
    // S20 duduk lagi (two-shot); S25 duduk di bangku belakang kanan (pagi). ----
    // NOTE: explicit `id ===` list (not a range) — scripts/pre-render-check.py
    // detects the ghost flights from this exact pattern (Ep 9 pattern).
    const showPoc = id === 6 || id === 7 || id === 8 || id === 9 || id === 12 || id === 13 || id === 14 || id === 21 || id === 26;
    this.pocong.mesh.visible = showPoc;
    if (showPoc) {
      if (id === 6 || id === 7 || id === 8) {
        // Hop: berdiri diam di ujung (f537-597), lalu melompat mengikuti HOP_PATH
        // (f597-873, landings di "Duk" f680/707/725). Mode "sit" (bukan "stand"):
        // veil digambar untuk posisi kepala sit-mode (crown ~y322) — di stand mode
        // kepala lebih tinggi dan wajah bodyFront mengintip DI ATAS kain kepala
        // (QC f600 v1: wajah kedua di atas mata). Dengan hideLegs, pose sit hanyalah
        // torso + kepala + veil — kain kafan melompat.
        const hu = smooth((f - 597) / 276);
        const [hx, hz] = f < 597 ? HOP_PATH[0] : hopPos(hu);
        const hopY = hopYAt(f);
        const sway = 0.03 * Math.sin(t * 1.1);
        place(this.pocong, hx, hopY + sway, hz, POCONG, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
      } else {
        // S09/S13/S14/S20/S25: duduk di bangku belakang; S13 lengan naik ke dada
        // (1,5 dtk), S14 lengan kanan menunjuk (0,8 dtk); settle = pantulan kecil
        // setelah mendarat f873 (S09).
        const settle = id === 9 && f >= 873 ? 0.12 * Math.exp(-(f - 873) / 8) : 0;
        const point = id === 13 ? clamp01((f - 1317) / 45) : id === 14 ? 1 + clamp01((f - 1419) / 24) : 0;
        const sway = 0.03 * Math.sin(t * 1.1); // the shroud breathes / sways gently
        place(this.pocong, POCONG_X, POCONG_Y + settle + sway, POCONG_Z, POCONG, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, yawOff: id === 9 ? -0.28 : 0, point });
      }
    }
    // ---- S19 ingatan (sepia): sosok menunggu DARI BELAKANG di bangku halte —
    // backView (kepala rambut, tanpa wajah), pakaian redup. ----
    const showWaiter = id === 20;
    this.waiter.mesh.visible = showWaiter;
    if (showWaiter) {
      place(this.waiter, 4.5, 0, -4.9, WAITER, "neutral", 81,
        { mode: "sit", backView: true });
    }
    // ---- Penumpang pagi ----
    // S24 (wide pagi): 3 figur berdiri di latar jauh (dekat jalan, kecil/buram) +
    // Bambang di dekat pintu. Bukan "lalu-lalang" berjalan — figur statis di latar
    // jauh (rig jalan tidak dibangun untuk shot wide ini).
    // S25 (angkot penuh): bangku belakang = pass3 (kiri) + pocong (tengah-kanan) +
    // pass1 (kanan); bangku tengah = wanita berkerudung (PASS4) + anak di pangkuannya
    // (KID skala 0,5, sedikit terangkat). Fokus tetap pocong + spion. ----
    const showPass24 = id === 25;
    const showPass25 = id === 26;
    for (const a of [this.pass1, this.pass2, this.pass3, this.pass4]) a.mesh.visible = showPass24 || showPass25;
    this.pass5.mesh.visible = false;
    this.kid.mesh.visible = showPass25;
    if (showPass24) {
      // v3 (QC f2560 v2): v2 (-5,-9)/(-4,-11) TETAP tak terlihat — BUKAN cuma
      // dinding jauh: dari kamera wide [3.2,2.5,7.5] dinding UJUNG BARAT angkot
      // (x -3,55..-3,35, z -7,5..-3,9, tinggi 2 m) menutup celah barat-jauh, dan
      // dinding jauh menutup sisanya; fov horizontal 9:16 cuma ~29 derajat jadi
      // tidak ada slot latar-jauh yang terlihat di barat. Sisi timur-jauh pun
      // tertutup kepala-nya oleh papan jurusan (papan x 1,65..3,55 di z -6,2
      // segaris dengan dinding belakang dari kamera ini — pass3 yang tersisa
      // kepalanya di balik papan, badannya terbaca, wajar sbg orang di balik papan).
      // Solusi v3: 2 figur PINDAH ke pintu sebagai penumpang NAIK (storyboard S24:
      // "pintu terbuka, orang naik") — di depan bidang papan (z -4,2/-5,4) jadi
      // tidak terhalang apa pun; pass3 tetap jauh di timur sebagai figur latar.
      place(this.pass1, 2.3, 0, -4.2, PASS1, "neutral", 71, { mode: "stand" });
      place(this.pass2, 1.9, 0, -4.6, PASS2, "neutral", 72, { mode: "stand" });
      place(this.pass3, 2.2, 0, -10, PASS3, "neutral", 73, { mode: "stand" });
      this.pass4.mesh.visible = false;
    }
    if (showPass25) {
      place(this.pass1, 1.15, 0, -3.9, PASS1, "neutral", 71, { mode: "sit" });
      place(this.pass3, -0.35, 0, -3.9, PASS3, "neutral", 73, { mode: "sit" });
      place(this.pass4, -1.5, 0, -5.3, PASS4, "neutral", 74, { mode: "sit" });
      place(this.kid, -1.5, 0.25, -5.15, KID, "neutral", 75, { mode: "sit", scale: 0.5 });
      this.pass2.mesh.visible = false;
    }
    this.pool.flush();
    if (showPoc) this.pocong.bind();
    if (showBambang) this.bambang.bind();
    if (showPass24 || showPass25) { this.pass1.bind(); this.pass2.bind(); this.pass3.bind(); this.pass4.bind(); }
    if (showPass25) this.kid.bind();
    if (showWaiter) this.waiter.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    // focus = each shot's camera look target (drives the moon-light rig + DOF).
    switch (id) {
      case 1: return this.focus.set(-1.2, 1.6, -6.8);
      case 2: return this.focus.set(-2.6, 1.2, -6.0);
      case 3: return this.focus.set(3.6, 2.1, -6.0);
      case 4: return this.focus.set(-0.3, 0.8, -5.5);
      case 5: return this.focus.set(0.9, 0.8, -4.3);
      case 6: return this.focus.set(2.5, 1.2, -9.0);
      case 7: return this.focus.set(2.4, 1.0, -7.0);
      case 8: return this.focus.set(0.8, 1.0, -3.5);
      case 9: return this.focus.set(0.55, 1.0, -4.0);
      case 10: return this.focus.set(-2.6, 1.0, -6.0);
      case 11: return this.focus.set(-1.6, 1.55, -6.9);
      case 12: return this.focus.set(-1.0, 1.1, -5.0);
      case 13: return this.focus.set(0.55, 1.0, -4.0);
      case 14: return this.focus.set(0.9, 1.0, -4.0);
      case 15: return this.focus.set(-2.6, 1.0, -6.0);
      case 16: return this.focus.set(2.6, 1.9, -6.2);
      case 17: return this.focus.set(0.0, 0.35, -4.3);
      case 18: return this.focus.set(-0.05, 0.35, -4.3);
      case 19: return this.focus.set(-2.6, 1.0, -6.0);
      case 20: return this.focus.set(4.5, 1.0, -5.2);
      case 21: return this.focus.set(-1.0, 1.1, -5.0);
      case 22: return this.focus.set(-2.6, 1.0, -6.0);
      case 23: return this.focus.set(-0.3, 0.8, -5.5);
      case 24: return this.focus.set(-1.6, 1.6, -6.9);
      case 25: return this.focus.set(-1.2, 1.6, -6.8);
      case 26: return this.focus.set(-1.0, 1.0, -5.5);
      case 27: return this.focus.set(-2.6, 1.0, -6.0);
      case 28: return this.focus.set(-1.6, 1.6, -6.9);
      case 29: return this.focus.set(-2.0, 1.2, -6.5);
      default: return this.focus.set(0, 2.5, -7);
    }
  }
}
