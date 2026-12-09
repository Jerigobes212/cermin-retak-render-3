// The Genderuwo Pasar Malam world: a moonlit night market at the village edge — Bu
// Lastri's toy stall (canopy + bench + table full of cloth dolls and wooden cars)
// under a warm hanging lamp, two neighbouring stalls in the background, and the big
// dark genderuwo who comes every night, pays with dry leaves, and never speaks.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere; NO held props
// (toys + leaves sit ON the table, never in a hand); NO beams/flashlights, so no
// NOINK cone risk at all. Night mood comes from LIGHT (moon key + warm lamp/windows).
// Genderuwo rig = big dark jagged silhouette + two big red eyes (C15) + exactly two
// thick arms hanging at his sides (C14, hideArms — including stand mode, see toon.ts).
import * as THREE from "three";
import { Pen, bodyFront, LASTRI, GENDERUWO, Expr } from "./toon";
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

// ---- night-market layout: Lastri's stall under the canopy, bench behind the table ----
// The stall table stands to the RIGHT of the bench's left seat (x 0.0..2.0), so Lastri
// sitting on the bench at x -0.55 keeps her sitting legs IN FRONT of the bench and
// CLEAR of the table (C10: legs must be visible, never hidden behind the table).
// She stands behind the table at x 1.0 (F2/F3/F6/F7) — the table occludes only her
// lower legs, like a vendor behind a counter (natural, not a defect).
const HUT = { x: 0, z: -6 }; // stall canopy centre (kept name HUT: canopy + lamp anchors reuse it)
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bench centre + seat height (seat top 0.34)
const LASTRI_X = -0.55; // Lastri's seat on the bench (F4/F5)
const TABLE = { x0: 0.0, x1: 2.0, z0: -3.7, z1: -3.1, topY: 1.04 }; // stall table (top y 1.04)
const LASTRI_STAND = { x: 1.0, z: -4.0 }; // Lastri standing behind the table
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. The old SIT_Y = seatY - 0.095 put the card THROUGH
 *  the seat box: Joko/Budi's thin sit legs were occluded by the seat (no legs at all)
 *  and the pocong's feet poked out below the bundle, piercing the plank. */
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
const PATH_X = 0.5;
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
  private genderuwo = new Actor(this.root);
  private lastri = new Actor(this.root);
  private lampBulb: THREE.Mesh; // warm lamp over the stall table
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private tableGroup = new THREE.Group(); // stall table + toys + leaves (F1-F3 toys, F3-F6 leaves)
  private toys = new THREE.Group(); // cloth dolls + wooden cars ON the table (F1-F3, sold out after)
  private leaves = new THREE.Group(); // dry leaves ON the table (F3-F6, become ash in F7)
  private fallenDoll = new THREE.Group(); // the cloth doll that fell off the table (F6 only)
  private ash: THREE.Sprite[] = []; // grey ash drifting up off the table (F7 only)
  private greenLeaf = new THREE.Group(); // ONE green wet leaf ON the table (F8 morning only)
  private stallGlows: THREE.Sprite[] = []; // neighbouring stalls' lamps (lit F1-F2, closed after)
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
    // warm lamp light over the stall table (night flights only; off in the golden morning)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lamp is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(1.0, 2.3, -4.4);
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

    // ---- ground: dark night grass + dirt path through the market ----
    // grassHD at rep 160 (10 m/tile): tufts + mottling read at wide distance AND inside the
    // moon shadow — at rep 30 (53 m/tile) the shadowed ground was one flat blue slab (Ajayy 23:20).
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- the stall canopy over the bench + table: 4 posts, pitched roof, back half-wall (open front) ----
    // wood grain (planksHD) + roof tiles (roofHD) — flat colours read as cardboard at close-up (Ajayy 23:24).
    const woodM = lam("hutWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const woodDark = lam("hutWoodDark", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const roofM = lam("hutRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    // SHADOW FIX (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"): the posts do NOT
    // cast shadows. Each 2.9 m post threw a 9.1 m moon shadow across the foreground
    // (moon elevation only 17.6 deg) and the four ribbons fanned across the ground in
    // screen space, reading as blue tape, not as shadows — the same failure mode as the
    // roof slabs (castShadow=false, Ajayy 23:20). The back wall + bench still cast
    // (short, attached contact shadows), so the stall stays grounded. The shadow COLOUR
    // itself is fixed in lights.ts (night lift) + grade.ts (GRADE_NIGHT tintS).
    for (const [px, pz] of [[-2.2, -7.2], [2.2, -7.2], [-2.2, -4.8], [2.2, -4.8]] as const) {
      const post = new THREE.Mesh(boxGeo(V(px - 0.09, 0, pz - 0.09), V(px + 0.09, 2.9, pz + 0.09)), woodM);
      post.castShadow = false; post.receiveShadow = true;
      R.add(post);
    }
    const backWall = new THREE.Mesh(boxGeo(V(-2.2, 0, -7.29), V(2.2, 1.1, -7.11)), woodM);
    backWall.castShadow = true; backWall.receiveShadow = true;
    R.add(backWall);
    // gable roof: two slabs meeting at the ridge (z -6, y 3.7), eaves y 2.9
    // NOTE (Ajayy 23:20, "kotak biru"): the slabs do NOT cast shadows. Their low-moon shadow
    // is a ~10 m parallelogram that lands metres in front of the hut with a lit gap between —
    // it reads as a floating blue slab, not a shadow. Posts / back wall / bench / houses still
    // cast (small, attached) shadows.
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 2.1), roofM);
      slab.position.set(0, 3.3, HUT.z + s * 0.9);
      slab.rotation.x = s * 0.418;
      slab.castShadow = false;
      R.add(slab);
    }
    const ridge = new THREE.Mesh(boxGeo(V(-2.8, 3.62, -6.12), V(2.8, 3.78, -5.88)), woodDark);
    R.add(ridge);
    // hanging lamp over the stall table (warm glow sprite + small lamp mesh)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(1.0, 2.62, -4.5);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(1.0, 2.52, -4.5);
    R.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(1.0, 2.9, -4.5);
    R.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(1.0, 2.52, -4.5); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- the bench (seat y 0.30) at the back of the stall ----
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
    R.add(this.benchGroup);

    // ---- the stall table (top y 1.04) + toys + leaves ON it (never held, lock C2) ----
    // The table is big (2.0 x 0.6 m) and the moon is low: its shadow would be a ~3 m
    // ribbon toward the camera, so castShadow=false (same precedent as the posts/slabs).
    const tableTop = new THREE.Mesh(boxGeo(V(TABLE.x0, TABLE.topY - 0.08, TABLE.z0), V(TABLE.x1, TABLE.topY, TABLE.z1)), benchWood);
    tableTop.castShadow = false; tableTop.receiveShadow = true;
    this.tableGroup.add(tableTop);
    for (const [lx, lz] of [[TABLE.x0 + 0.1, TABLE.z0 + 0.08], [TABLE.x1 - 0.1, TABLE.z0 + 0.08], [TABLE.x0 + 0.1, TABLE.z1 - 0.08], [TABLE.x1 - 0.1, TABLE.z1 - 0.08]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, TABLE.topY - 0.08, lz + 0.04)), benchLegM);
      leg.castShadow = false;
      this.tableGroup.add(leg);
    }
    // toys ON the table: 3 cloth dolls (bright body + round head) + 2 wooden cars.
    // Static set dressing — the toys are never in a hand (C2). MeshBasicMaterial
    // (unlit): the table sits under the canopy and the lamp is behind the toys, so
    // Lambert front faces read black — flat bright colours read as toys (ricksclips
    // is flat 2D; the table itself keeps its shaded wood).
    const dollCols = ["#c23a3a", "#d9a441", "#3a6ac2"];
    dollCols.forEach((col, i) => {
      const dx = 0.25 + i * 0.55, dz = -3.55 + (i % 2) * 0.2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.09), new THREE.MeshBasicMaterial({ color: col }));
      body.position.set(dx, TABLE.topY + 0.1, dz); body.castShadow = false;
      this.toys.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2c9a0" }));
      head.position.set(dx, TABLE.topY + 0.26, dz);
      this.toys.add(head);
    });
    for (let i = 0; i < 2; i++) {
      const dx = 0.45 + i * 0.7, dz = -3.25;
      const car = new THREE.Mesh(boxGeo(V(dx - 0.11, TABLE.topY, dz - 0.05), V(dx + 0.11, TABLE.topY + 0.07, dz + 0.05)), new THREE.MeshBasicMaterial({ color: "#7a5a34" }));
      car.castShadow = false;
      this.toys.add(car);
      const cabin = new THREE.Mesh(boxGeo(V(dx - 0.05, TABLE.topY + 0.07, dz - 0.04), V(dx + 0.05, TABLE.topY + 0.13, dz + 0.04)), new THREE.MeshBasicMaterial({ color: "#5a4028" }));
      cabin.castShadow = false;
      this.toys.add(cabin);
    }
    this.tableGroup.add(this.toys);
    // dry leaves ON the table (F3-F6): flat brown ellipses, the genderuwo's payment.
    // MeshBasicMaterial + bigger (r 0.08) + lighter #c09a5a: Lambert leaves read as
    // faint stains on the brown wood (caught in F4 still f1000 zoom) — the payment
    // beat must be VISIBLE on the table.
    const leafM = new THREE.MeshBasicMaterial({ color: "#c09a5a", side: THREE.DoubleSide });
    const leafSpots: [number, number, number][] = [[0.3, -3.55, 0.4], [0.7, -3.35, 1.2], [1.1, -3.6, 2.0], [1.4, -3.3, 0.9], [1.7, -3.5, 1.7], [0.9, -3.2, 2.6]];
    for (const [lx, lz, rot] of leafSpots) {
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), leafM);
      leaf.rotation.x = -Math.PI / 2; leaf.rotation.z = rot;
      leaf.position.set(lx, TABLE.topY + 0.006, lz);
      this.leaves.add(leaf);
    }
    this.tableGroup.add(this.leaves);
    // the cloth doll that fell off the table (F6 only): lying on its side on the dirt
    // in front of the table — Lastri bends to pick it up, then looks up (f 1842).
    // MeshBasicMaterial + bigger (0.28 m): Lambert red in shadow read invisible
    // (caught in F6 stills f1800 — no doll visible on the dirt). Positioned near
    // frame centre (x 0.9) so it is not lost at the left edge.
    const fallenBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), new THREE.MeshBasicMaterial({ color: "#c23a3a" }));
    fallenBody.position.set(0.9, 0.06, -2.7); fallenBody.rotation.y = 0.6;
    this.fallenDoll.add(fallenBody);
    const fallenHead = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2c9a0" }));
    fallenHead.position.set(1.05, 0.07, -2.65);
    this.fallenDoll.add(fallenHead);
    this.fallenDoll.visible = false;
    R.add(this.fallenDoll);
    // grey ash drifting up off the table (F7 only): small grey sprites rising slowly
    // above the table, then fading — "abu kelabu yang beterbangan pelan".
    // (NOT the white vanish smoke: ash is grey, slow, and stays over the table.)
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.45, 0.45, 0.48), transparent: true, blending: THREE.NormalBlending, depthWrite: false, opacity: 0.85 }));
      const sc = 0.12 + (i % 3) * 0.06;
      s.scale.setScalar(sc); s.layers.set(NOINK);
      s.userData = { x0: 0.3 + (i * 0.37) % 1.5, z0: -3.6 + (i % 4) * 0.12, ph: i * 0.7, sc };
      this.ash.push(s); R.add(s);
    }
    // ONE green wet leaf ON the table (F8 morning only): "seperti baru dipetik".
    const greenLeafM = new THREE.MeshLambertMaterial({ color: "#3a7a3a", side: THREE.DoubleSide });
    const greenLeaf = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), greenLeafM);
    greenLeaf.rotation.x = -Math.PI / 2; greenLeaf.rotation.z = 0.5;
    greenLeaf.position.set(1.0, TABLE.topY + 0.006, -3.4);
    this.greenLeaf.add(greenLeaf);
    this.greenLeaf.visible = false;
    R.add(this.greenLeaf);
    R.add(this.tableGroup);

    // ---- two neighbouring stalls in the background (F1-F2 lit, closed from F3 on) ----
    // Simple table + 2 poles + cloth canopy + one small lamp each; dark silhouettes
    // once their lamps go out at midnight ("saat lapak lain sudah tutup", P3).
    const stallCloth = lam("stallCloth", () => ({ map: planksHD(), color: "#5a3a2a" }));
    for (const [sx, sz] of [[-5.5, -7.5], [5.5, -8]] as const) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(boxGeo(V(-0.9, 0.85, -0.3), V(0.9, 0.93, 0.3)), benchWood);
      top.castShadow = false;
      g.add(top);
      for (const px of [-0.8, 0.8]) {
        const pole = new THREE.Mesh(boxGeo(V(px - 0.05, 0, -0.25), V(px + 0.05, 2.2, -0.25)), woodDark);
        pole.castShadow = false;
        g.add(pole);
      }
      const canopy = new THREE.Mesh(boxGeo(V(-1.1, 2.2, -0.5), V(1.1, 2.3, 0.5)), stallCloth);
      canopy.castShadow = false;
      g.add(canopy);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.1, 0.35) }));
      bulb.position.set(0, 2.0, 0);
      g.add(bulb);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
      glow.position.set(0, 2.0, 0); glow.scale.setScalar(1.8); glow.layers.set(NOINK);
      g.add(glow);
      this.stallGlows.push(glow);
      g.position.set(sx, 0, sz);
      R.add(g);
    }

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

  /** Lastri expressions per flight + frame (reactions land on the word) */
  private exprLastri(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // selling toys, market is busy
      case 3: return f < 600 ? "neutral" : "nervous"; // the big silent figure arrives
      case 4: return "nervous"; // afraid — but everything sells
      case 5: return "nervous"; // she knows the rule: never look into his eyes
      case 6: return f < 1842 ? "nervous" : "shock"; // bends for the doll, looks up — eye contact
      case 7: return "shock"; // the leaves turn to ash in front of her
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
    // lamp glow + light: on at night, off in the golden morning (steady — no flicker flight here)
    const flick = 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden morning (was glowing in F7 stills, Ep 2 fix)
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof LASTRI, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === GENDERUWO ? "gen" : "las"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // GENDERUWO VEIL (Stok 50 Ep 6 — patokan C14/C15 + premis #6):
          // the figure is a BIG DARK JAGGED SILHOUETTE ("berbulu" as a jagged edge,
          // NEVER textured fur — the word "berbulu" appears once, in the P3 wide).
          // The veil covers the WHOLE card — head, wide shoulders, body down to the
          // soles — so the bodyFront face underneath (white bigEyes ovals) can never
          // peek out from any camera angle. The visible face is ONLY the two big RED
          // eyes drawn here (sit-mode geometry: crown ~y352, face centre ~y463 —
          // the same coordinates as the pocong v2 veil, because the genderuwo ALSO
          // uses mode "sit" + hideLegs + hideArms: the hidden sit torso is invisible
          // under the silhouette, and the card standing on the ground reads as a
          // STANDING figure — this is what lets the red eyes sit in the checklist's
          // eye band (y 380-560) while the figure stands).
          // Jagged fur silhouette: zigzag edges, wide shoulders ("bahunya lebar").
          p.poly([[205, 380], [230, 340], [255, 318], [280, 335], [300, 312], [322, 332], [348, 316], [372, 340], [395, 380], [420, 420], [405, 460], [432, 500], [410, 540], [438, 580], [420, 620], [445, 660], [425, 700], [448, 750], [430, 800], [440, 850], [420, 900], [430, 940], [410, 965], [300, 975], [190, 965], [170, 940], [180, 900], [160, 850], [170, 800], [152, 750], [175, 700], [155, 660], [180, 620], [162, 580], [190, 540], [168, 500], [195, 460], [180, 420]], "#1a1410", 4);
          // FACE (C15): TWO BIG RED EYES on the dark silhouette — no mouth.
          // BLINK (C16): the ghost's eyes blink with the SAME lid signal as the humans
          // (the `blink` value computed in place() is already in scope here, and already
          // in the pool cache key). Half-closed: the red socket squashes vertically;
          // fully closed: a dark red lid line replaces each eye; catchlight only while open.
          if (blink >= 1) {
            p.stroke([[238, 452], [278, 452]], 5, "#8a1414");
            p.stroke([[322, 452], [362, 452]], 5, "#8a1414");
          } else {
            const eyeRy = 27 * (1 - blink);
            p.ell(258, 452, 22, eyeRy, "#d21f1f", 2.5);
            p.ell(342, 452, 22, eyeRy, "#d21f1f", 2.5);
            p.dot(251, 443, 3, "#ffffff");
            p.dot(335, 443, 3, "#ffffff");
          }
          // arms hanging at the sides (in front of the silhouette, on top of it) — the
          // genderuwo's ONLY arms. Drawn THICK (24u) with clear hand dots, so they
          // read as arms, not sticks — upper arm + forearm + hand, both hanging down
          // to y 778, exactly the pattern scripts/pre-render-check.py counts.
          // COLOUR: warm dark brown #5a4632 — LIGHTER than the #1a1410 silhouette, so
          // the arms READ against the body (same colour as the body = invisible arms,
          // only a thin plum rim showed — caught in F3 stills f600). hideArms: true
          // suppresses bodyFront's thin hanging pair (5,2u) in BOTH sit and stand mode
          // (toon.ts gate) — the "four arms" defect (C14).
          p.line([[210, 610], [200, 700], [196, 778]], "#5a4632", 24);
          p.line([[390, 610], [400, 700], [404, 778]], "#5a4632", 24);
          p.dot(196, 778, 12, "#5a4632");
          p.dot(404, 778, 12, "#5a4632");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Lastri: F1-F3 standing behind the table, F4-F5 sitting on the bench,
    // F6 standing behind the table (bends for the fallen doll, then looks up),
    // F7 standing behind the table, F8 gone (the stall is empty) ----
    const showLastri = id === 1 || id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 7;
    this.lastri.mesh.visible = showLastri;
    if (showLastri) {
      if (id === 1 || id === 2 || id === 3) {
        place(this.lastri, LASTRI_STAND.x, 0, LASTRI_STAND.z, LASTRI, this.exprLastri(id, f), 51, { mode: "stand" });
      } else if (id === 6) {
        // bends for the fallen doll until "mendongak" (f 1842), then straightens + shock.
        // tilt 8 (bukan 22): tilt di rig ini memutar torso DALAM bidang kartu 2D —
        // tilt 22 membuat kepala Lastri miring ke samping seperti patah (f1800 v4),
        // bukan membungkuk ke depan. Rig kartu 2D tidak bisa membungkuk ke depan;
        // beat "membungkuk" dibawa boneka jatuh yang kini terlihat + gerakan
        // mendongak (tilt 8 → 0) + narasi. Tilt 8 = menunduk melihat boneka.
        const tiltL = 8 * (1 - smooth((f - 1842) / 30));
        place(this.lastri, LASTRI_STAND.x, 0, LASTRI_STAND.z, LASTRI, this.exprLastri(id, f), 51,
          { mode: "stand", tilt: tiltL });
      } else if (id === 7) {
        place(this.lastri, LASTRI_STAND.x, 0, LASTRI_STAND.z, LASTRI, this.exprLastri(id, f), 51, { mode: "stand" });
      } else {
        // F4-F5: sitting on the bench, legs clear of the table (table starts at x 0.0)
        place(this.lastri, LASTRI_X, SIT_Y, SIT_Z, LASTRI, this.exprLastri(id, f), 51,
          { mode: "sit", tilt: id === 5 ? 5 : 0 });
      }
    }
    // ---- Genderuwo: F3 arrives (stands in front of the stall), F4-F5 watches,
    // F6 stands CLOSER (eye contact), F7 stands still watching the ash ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the jagged silhouette, and the card
    // standing on the ground (y=0, scale 1.3) reads as a STANDING figure ~2.2 m tall.
    const showGen = id === 3 || id === 4 || id === 5 || id === 6 || id === 7;
    this.genderuwo.mesh.visible = showGen;
    if (showGen) {
      const sway = 0.03 * Math.sin(t * 1.1); // the dark mass breathes / sways gently
      if (id === 3) {
        place(this.genderuwo, 1.0, sway, -1.8, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
      } else if (id === 6) {
        // F6: he stands CLOSER ("sudah berdiri lebih dekat") — the eye-contact close-up
        place(this.genderuwo, 0.8, sway, -2.6, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
      } else if (id === 5) {
        // F5: his red eyes glow in the dark behind-right of Lastri
        place(this.genderuwo, 1.6, sway, -3.0, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
      } else if (id === 4) {
        // F4 v3 (QC f1000): v2 put him dead-centre, hiding sitting Lastri behind him.
        // Moved right + deeper (x 1.9, z -3.0) so the sightline to Lastri clears him.
        place(this.genderuwo, 1.9, sway, -3.0, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
      } else {
        // F7 v3 (QC f1000): v2 hid standing Lastri behind him too. Moved left (x 0.6)
        // so Lastri (x 1.0) reads clear to his right in the ash shot.
        place(this.genderuwo, 0.6, sway, -2.2, GENDERUWO, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
      }
    }
    // ---- props per flight: toys full on the table F1-F3 (sold out after),
    // dry leaves on the table F3-F6, the fallen doll on the ground F6 only,
    // grey ash drifting off the table F7 only, ONE green wet leaf F8 only ----
    this.toys.visible = id <= 3;
    this.leaves.visible = id >= 3 && id <= 6;
    this.fallenDoll.visible = id === 6;
    this.greenLeaf.visible = id === 8;
    const ashU = id === 7 ? clamp01((f - 2076) / 373) : 0;
    for (const s of this.ash) {
      s.visible = id === 7;
      if (id === 7) {
        const u = s.userData as { x0: number; z0: number; ph: number; sc: number };
        s.position.set(u.x0 + 0.1 * Math.sin(t * 0.7 + u.ph), 1.1 + ashU * 0.9 + 0.15 * Math.sin(t * 0.5 + u.ph), u.z0);
        (s.material as THREE.SpriteMaterial).opacity = 0.85 * (1 - ashU * 0.7);
      }
    }
    // neighbouring stalls: lit while the market is open (F1-F2), closed from F3 on
    for (const g of this.stallGlows) g.visible = id <= 2;
    this.pool.flush();
    if (showGen) this.genderuwo.bind();
    if (showLastri) this.lastri.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(1.0, 1.3, -4.0);
      case 3: return this.focus.set(0.9, 1.2, -3.0);
      case 4: return this.focus.set(0.6, 1.1, -3.6);
      case 5: return this.focus.set(0.5, 1.15, -3.8);
      case 6: return this.focus.set(0.9, 1.3, -3.3);
      case 7: return this.focus.set(0.8, 1.0, -3.4);
      case 8: return this.focus.set(0.8, 1.0, -3.6);
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
