// The Genderuwo Pohon Asem world: a hundred-year-old tamarind tree at the end of a
// village dirt road — a bamboo bench under it where Yanto hangs out every night,
// and the big dark genderuwo who sits on the lowest branch, watching him with two
// big red eyes. One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong): NO fog cards anywhere (C1 TANPA kabut
// tetap berlaku Ep 21 — lihat tracker); NO held props (ashtray + cigarette butts sit
// ON the bench / ground, never in a hand — C2); NO beams/flashlights, so no NOINK
// cone risk at all. Night mood comes from LIGHT (moon key + warm lantern/windows).
// Genderuwo rig = Ep 6 verbatim (siluet bergerigi + dua mata besar MERAH (C15) +
// tepat 2 lengan tebal (C14, hideArms)); Yanto sits on the bench BELOW, genderuwo
// sits on the branch ABOVE — never covering Yanto.
import * as THREE from "three";
import { Pen, bodyFront, YANTO, GENDERUWO, Expr } from "./toon";
import { lam, V, boxGeo, Batch } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD, roofHD, stoneHD } from "./paint";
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

// ---- pohon asem layout: tree at the END of the dirt road, bench under it ----
// The dirt path ENDS at the tree (z -5.5) — "pohon asem di ujung jalan". The bench
// sits on a thin stone paving slab under the tree; Yanto sits on the bench at x -0.55
// and the genderuwo sits on the LOW BRANCH above-right of him (x 1.0, y ~2.5) —
// two separate heights, so the ghost NEVER covers Yanto in any two-shot.
const TREE = { x: 0, z: -6.5 }; // trunk centre (radius ~0.6 at the base)
const BRANCH_A = new THREE.Vector3(0, 2.4, -6.5); // low branch: from the trunk ...
const BRANCH_B = new THREE.Vector3(1.9, 2.6, -5.3); // ... out toward the camera-right
const GEN = { x: 1.0, y: 2.5, z: -5.86 }; // genderuwo sitting ON the low branch
const BENCH = { x: 0, z: -4.3, seatY: 0.3 }; // bamboo bench centre + seat height (seat top 0.34)
const YANTO_X = -0.55; // Yanto's seat on the bench
const ASBAK = { x: 0.45, z: -4.3 }; // ashtray ON the bench (static, never held)
/** sitting cards (Ajayy 2026-12-10 00:42-00:43: missing legs + clipping): the sit pose
 *  now draws the butt exactly one seat-top-height above the soles, so the mesh origin
 *  (the soles) goes on the GROUND (SIT_Y = 0) and the card sits FORWARD of the seat
 *  front face (SIT_Z = -4.0 > -4.025) — the legs hang IN FRONT of the bench, never
 *  inside/behind the seat mesh. The old SIT_Y = seatY - 0.095 put the card THROUGH
 *  the seat box: Joko/Budi's thin sit legs were occluded by the seat (no legs at all)
 *  and the pocong's feet poked out below the bundle, piercing the plank. */
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, just in front of the seat front face (-4.025)

/** "YANTO" in cigarette butts (F13 twist — pola teks statis Ep 15, tapi di sini
 *  hurufnya BENAR-BENAR puntung 3D yang tergeletak di tanah, bukan tekstur):
 *  dot-matrix 5x7 per huruf, pitch 0.07 m — satu titik = satu puntung putih
 *  tergeletak (panjang 0.085 m, sumbu sejajar X, yaw acak kecil). Huruf "atas"
 *  = baris r 0 = paling jauh dari kamera (z paling negatif), jadi kata terbaca
 *  benar dari kamera depan yang melihat ke bawah. */
const LETTERS: Record<string, string[]> = {
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  A: ["..#..", ".#.#.", "#...#", "#...#", "#####", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
};
const LETTER_PITCH = 0.07;
const LETTER_X0 = -0.6; // huruf Y paling kiri
const LETTER_ZTOP = -2.5; // baris atas huruf (paling jauh dari kamera) — v3: digeser
// mendekat (dari -3.0) supaya kata jatuh DI BAWAH pita caption (64% tinggi frame),
// bukan di tengahnya; kata "Yanto." menutupi huruf N/T di still f2500.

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
 *  512 wide (u across the road) x 1024 long (v along it, tiled x2 over the path):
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
 *  7 stations from z +8 to z -5.5 — the road ENDS at the tamarind tree ("ujung jalan"),
 *  it does not run through the trunk. UV u across / v along (2 texture repeats). */
const PATH_X = 0.5;
const pathGeo = () => {
  const N = 7, z0 = 8, z1 = -5.5, w0 = 3.6, w1 = 1.6;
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
/** cylinder between two points (branch / trunk segment), radius r. */
const branchGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r * 0.75, r, len, 8);
  g.translate(0, len / 2, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  g.applyQuaternion(quat);
  g.translate(a.x, a.y, a.z);
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private genderuwo = new Actor(this.root);
  private yanto = new Actor(this.root);
  private lampBulb: THREE.Mesh; // warm lantern hanging from the upper branch
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private benchGroup = new THREE.Group();
  private ashtray = new THREE.Group(); // ashtray ON the bench (static, never held)
  private ashtrayButt1: THREE.Group; private ashtrayButt2: THREE.Group; private ashtrayButt3: THREE.Group;
  private scattered = new THREE.Group(); // butts scattered on the paving (F7+)
  private letters = new THREE.Group(); // butts forming "YANTO" (F13 only)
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
    // warm lantern light (night flights only; off in the golden mornings)
    // INTENSE NIGHT (Ajayy 2026-12-10 00:46): the lantern is the ONE warm point in a cold
    // night — warmer colour (#ff9e3e), stronger light (8), brighter glow.
    this.lampLight = new THREE.PointLight("#ff9e3e", 8, 14, 1.6);
    this.lampLight.position.set(-1.5, 2.7, -5.6);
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

    // ---- ground: dark night grass + dirt path ENDING at the tree ----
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

    // ---- the tamarind tree (hundred years old): thick bark trunk, wide canopy,
    // low branch (genderuwo's seat) + upper branch (the lantern hangs from it) ----
    // SHADOW (C13): the 7 m tree under a 17.6 deg moon would throw a ~22 m shadow
    // across the foreground toward the camera — the same failure mode as the hut posts
    // (Ajayy 2026-12-10 02:02, "tiga pita biru diagonal"). Trunk / branches / canopy
    // do NOT cast shadows; the bench + houses still cast (short, attached).
    const barkM = lam("asemBark", () => ({ map: barkTex(), color: "#ffffff" }));
    const leafM = new THREE.MeshLambertMaterial({ map: leafTex(), color: "#ffffff", emissive: new THREE.Color("#0a1408") });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 7, 10), barkM);
    trunk.position.set(TREE.x, 3.5, TREE.z); trunk.castShadow = false; trunk.receiveShadow = true;
    R.add(trunk);
    for (const [rx, rz, ry, rw] of [[0.5, -0.3, 0.2, 0.9], [-0.45, 0.25, 0.22, 0.8], [0.1, 0.5, 0.18, 0.7]] as const) {
      const root = new THREE.Mesh(boxGeo(V(TREE.x + rx - rw / 2, 0, TREE.z + rz - 0.18), V(TREE.x + rx + rw / 2, ry, TREE.z + rz + 0.18)), barkM);
      root.castShadow = false; root.receiveShadow = true;
      R.add(root);
    }
    const lowBranch = new THREE.Mesh(branchGeo(BRANCH_A, BRANCH_B, 0.14), barkM);
    lowBranch.castShadow = false; lowBranch.receiveShadow = true;
    R.add(lowBranch);
    const upBranch = new THREE.Mesh(branchGeo(new THREE.Vector3(0, 3.3, -6.5), new THREE.Vector3(-1.7, 3.1, -5.5), 0.1), barkM);
    upBranch.castShadow = false;
    R.add(upBranch);
    for (const [cx, cy, cz, r] of [[0, 7.5, -6.5, 3.2], [-2.2, 6.8, -6.2, 2.2], [2.2, 7.0, -6.8, 2.4], [0, 8.8, -6.5, 2.0], [-1.2, 8.2, -5.8, 1.6]] as const) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafM);
      c.position.set(cx, cy, cz); c.scale.y = 0.62; c.castShadow = false;
      R.add(c);
    }
    // hanging lantern on the upper branch (the ONE warm point at night) + cord + glow
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(-1.5, 2.95, -5.6);
    R.add(lampCord);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(-1.5, 2.78, -5.6);
    R.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.45, 0.45) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(-1.5, 2.68, -5.6);
    R.add(lampBulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
    this.lampGlow.position.set(-1.5, 2.68, -5.6); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- thin stone paving slab under the bench (the sitting area) ----
    // Flat (top y 0.02) so sitting cards (SIT_Y = 0) and the bench legs stay planted;
    // castShadow=false (a ground plane has no meaningful shadow — and the pre-render
    // checklist requires this exact line, the "kotak biru" guard from Ep 6's roof slabs).
    const slab = new THREE.Mesh(boxGeo(V(-1.7, 0, -5.0), V(1.7, 0.02, -2.0)), lam("paving", () => ({ map: stoneHD(), color: "#8a8578" })));
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);

    // ---- the bamboo bench (seat y 0.30) under the tree ----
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

    // ---- the ashtray ON the bench (static — never held, lock C2) + 3 butts in it ----
    // MeshBasicMaterial (unlit): the bench sits in shadow and Lambert butts read as
    // faint stains — the "berkurang sendiri" beat must be VISIBLE in the F6 close-up.
    const dishM = new THREE.MeshBasicMaterial({ color: "#5a5a60" });
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.03, 14), dishM);
    dish.position.set(ASBAK.x, BENCH.seatY + 0.055, ASBAK.z);
    this.ashtray.add(dish);
    const buttWhite = new THREE.MeshBasicMaterial({ color: "#f2ede0" });
    const buttTip = new THREE.MeshBasicMaterial({ color: "#c08a4a" });
    const mkButt = (x: number, y: number, z: number, yaw: number) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.065, 6), buttWhite);
      body.rotation.z = Math.PI / 2; g.add(body);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.018, 6), buttTip);
      tip.rotation.z = Math.PI / 2; tip.position.x = 0.024; g.add(tip);
      g.position.set(x, y, z); g.rotation.y = yaw;
      return g;
    };
    this.ashtrayButt1 = mkButt(ASBAK.x - 0.02, BENCH.seatY + 0.075, ASBAK.z - 0.02, 0.3);
    this.ashtrayButt2 = mkButt(ASBAK.x + 0.02, BENCH.seatY + 0.075, ASBAK.z + 0.01, -0.4);
    this.ashtrayButt3 = mkButt(ASBAK.x, BENCH.seatY + 0.075, ASBAK.z + 0.03, 1.1);
    this.ashtray.add(this.ashtrayButt1, this.ashtrayButt2, this.ashtrayButt3);
    R.add(this.ashtray);

    // ---- cigarette butts, lying flat (shared builder: white body + tan filter tip) ----
    let buttSeed = 11;
    const srand = () => { buttSeed = (buttSeed * 16807) % 2147483647; return (buttSeed - 1) / 2147483646; };
    const addButt = (batch: Batch, x: number, y: number, z: number, yaw: number, len = 0.085, r = 0.009) => {
      const bodyGeo = new THREE.CylinderGeometry(r, r, len, 6);
      const tipGeo = new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.02, 6);
      const base = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
      base.setPosition(x, y, z);
      batch.add(bodyGeo, buttWhite, base);
      const tipM = new THREE.Matrix4().makeRotationY(yaw)
        .multiply(new THREE.Matrix4().makeTranslation(len / 2 - 0.01, 0, 0))
        .multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
      tipM.setPosition(x, y, z);
      batch.add(tipGeo, buttTip, tipM);
    };
    // scattered butts on the paving (visible from the F7 morning count onward —
    // OUTSIDE the YANTO letter rectangle, so the two never overlap in F13).
    // Oversized (0.12 m — a real butt is ~0.04 m) on purpose: at 4 m distance a
    // true-scale butt is ~8 px and the "counting the butts" beat does not read.
    const scatterBatch = new Batch();
    for (const [sx, sz] of [[-0.9, -2.9], [-1.2, -3.4], [1.6, -3.1], [1.55, -2.7], [-0.4, -3.5], [0.9, -3.9], [-1.4, -2.6], [1.5, -3.6], [0.3, -3.2], [1.2, -3.9], [-1.5, -3.8], [-1.0, -3.9]] as const) {
      addButt(scatterBatch, sx, 0.032, sz, (srand() - 0.5) * 1.2, 0.12, 0.012);
    }
    scatterBatch.build(this.scattered, false);
    R.add(this.scattered);
    // "YANTO" — 71 butts in a 5x7 dot matrix (F13 only). One Batch per material is
    // handled inside addButt via the shared Batch; build once into the letters group.
    // FAT DOTS (0.055 long, r 0.015) on purpose: thin 0.085 m dashes read as scattered
    // sticks at 4 m, not as letterforms (caught in F13 stills f2350 — "YANTO" unreadable).
    const letterBatch = new Batch();
    for (let li = 0; li < 5; li++) {
      const rows = LETTERS["YANTO"[li]];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
        if (rows[r][c] !== "#") continue;
        const x = LETTER_X0 + li * 6 * LETTER_PITCH + c * LETTER_PITCH;
        const z = LETTER_ZTOP + r * LETTER_PITCH;
        addButt(letterBatch, x, 0.035, z, (srand() - 0.5) * 0.3, 0.055, 0.015);
      }
    }
    letterBatch.build(this.letters, false);
    R.add(this.letters);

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
      const trunk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.9 * s, 6 * s, 8), silTrunk);
      trunk2.position.set(0, 3 * s, 0);
      g.add(trunk2);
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

  /** Yanto expressions per flight + frame (reactions land on the word) */
  private exprYanto(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // hanging out, nothing wrong yet
      case 3: return "neutral"; // "ada yang ikut nongkrong" — not yet afraid
      case 5: return "nervous"; // pretends not to see, afraid to look up
      case 6: return "nervous"; // the cigarettes in his ashtray decrease by themselves
      case 7: return "neutral"; // morning: counting the butts under the tree
      case 8: return f < 1400 ? "nervous" : "shock"; // looks up — he is STILL there
      case 9: return "neutral"; // he understands: the hundred-year guardian
      case 10: return "nervous"; // "hanya marah pada satu hal"
      case 11: return "nervous"; // looking down — guilty, he litters every night
      case 12: return "neutral"; // resolve: tonight he throws nothing away
      case 13: return "shock"; // the butts spell his own name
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
    // lantern glow + light: on at night, off in the golden mornings (steady — no flicker flight here)
    const flick = 1;
    this.lampGlow.visible = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.9 * flick;
    this.lampLight.intensity = light === "night" ? 8 * flick : 0;
    const lampOn = light === "night" ? 1 : 0.04; // bulb goes dark in the golden mornings
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(2.9 * flick * lampOn, 1.45 * flick * lampOn, 0.45 * flick * lampOn);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof YANTO, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === GENDERUWO ? "gen" : "yan"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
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
    // ---- Yanto: F1-F3/F5/F6/F9-F11 sitting on the bench (legs visible, C10),
    // F7 standing by the bench counting the butts (tilt 8 = looking down),
    // F8 standing under the branch looking up, F12 standing (going home),
    // F13 standing by the YANTO letters looking down (tilt 8). Absent F4 + F14. ----
    const showYanto = id !== 4 && id !== 14;
    this.yanto.mesh.visible = showYanto;
    if (showYanto) {
      if (id === 7) {
        place(this.yanto, -0.2, 0, -3.4, YANTO, this.exprYanto(id, f), 51, { mode: "stand", tilt: 8 });
      } else if (id === 8 || id === 12) {
        place(this.yanto, YANTO_X, 0, SIT_Z, YANTO, this.exprYanto(id, f), 51, { mode: "stand" });
      } else if (id === 13) {
        // F13: Yanto stands BEHIND the letters (between bench and word), looking down
        // at them — the word is the hero of the frame, Yanto's shock face above it.
        // (v2: he stood at the far left and was cut off; the letters were unreadable.)
        place(this.yanto, 0.4, 0, -4.0, YANTO, this.exprYanto(id, f), 51, { mode: "stand", tilt: 8 });
      } else {
        place(this.yanto, YANTO_X, SIT_Y, SIT_Z, YANTO, this.exprYanto(id, f), 51,
          { mode: "sit", tilt: id === 11 ? 8 : 0 });
      }
    }
    // ---- Genderuwo: sits on the LOW BRANCH (y 2.5) in F3, F4, F8, F9, F12, F14 ----
    // NOTE: mode "sit" + hideLegs + hideArms is DELIBERATE (see veil comment above):
    // the hidden sit torso is fully covered by the jagged silhouette, and the card
    // standing on the branch (y=2.5, scale 1.3) reads as a big figure ~2.2 m tall
    // SITTING on the branch. His sway is a gentle breathing of the dark mass.
    const showGen = id === 3 || id === 4 || id === 8 || id === 9 || id === 12 || id === 14;
    this.genderuwo.mesh.visible = showGen;
    if (showGen) {
      const sway = 0.03 * Math.sin(t * 1.1); // the dark mass breathes / sways gently
      place(this.genderuwo, GEN.x, GEN.y + sway, GEN.z, GENDERUWO, "neutral", 61,
        { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.3 });
    }
    // ---- props per flight ----
    // Ashtray ON the bench: always there (continuity). Its butts decrease by
    // themselves in F6: 3 -> 2 on "Satu." (f ~920) -> 1 on "satu lagi" (f ~945),
    // and stay at 1 for the rest of the video.
    this.ashtrayButt1.visible = f < 920;
    this.ashtrayButt2.visible = f < 945;
    // Scattered butts on the paving: revealed in the F7 morning count, then present
    // in every ground-visible flight after (F9-F13). Hidden at night before F7
    // (F1-F6, F8) and in the F14 closing shot (the shot is the empty bench + eyes).
    this.scattered.visible = id === 7 || id === 9 || id === 10 || id === 11 || id === 12 || id === 13;
    // "YANTO" butt letters: F13 ONLY — the morning twist reveal.
    this.letters.visible = id === 13;
    this.pool.flush();
    if (showGen) this.genderuwo.bind();
    if (showYanto) this.yanto.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(-0.4, 1.1, -4.2);
      case 3: return this.focus.set(0.2, 1.9, -5.5);
      case 4: return this.focus.set(1.0, 3.4, -5.86);
      case 5: return this.focus.set(-0.55, 1.15, -4.0);
      case 6: return this.focus.set(0.45, 0.45, -4.3);
      case 7: return this.focus.set(0, 0.9, -4.3);
      case 8: return this.focus.set(0.2, 2.0, -5.5);
      case 9: return this.focus.set(0, 2.0, -6.0);
      case 10: return this.focus.set(-0.55, 1.15, -4.0);
      case 11: return this.focus.set(-0.4, 0.8, -4.2);
      case 12: return this.focus.set(-0.3, 1.1, -4.2);
      case 13: return this.focus.set(0.3, 0.4, -3.4);
      case 14: return this.focus.set(0.8, 3.1, -5.8);
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
