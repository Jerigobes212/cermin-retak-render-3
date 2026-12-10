// The Pocong Sekolah world: moonlit elementary school (SD) — a long classroom
// building with a veranda corridor, and classroom 3A inside: blackboard with chalk
// writing, rows of school desks, a small pocong sitting on the front bench, and
// Pak Min the night guard. One three.js scene, posed per frame from the flow
// timeline (story.ts). Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak): NO mist cards anywhere; NO held props (Pak Min's
// bag SITS ON the bench in the morning, never in a hand; the chalk writing is 2D TEXT
// on the blackboard, never a loose prop); NO beams/flashlights, so no NOINK cone risk
// at all. Night mood comes from LIGHT (moon key + the moonlight slit from the ajar 3A
// door). ALL corridor/classroom lamps are OFF at night (P3: "semua lampu sudah ia matikan").
import * as THREE from "three";
import { Pen, bodyFront, PAKMIN, POCONG, Expr } from "./toon";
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

// ---- school layout ----
// School back wall z = -7.3 (corridor side) / classroom back wall z = -7.0 (inside 3A).
// Corridor floor z -7.3..-4.0, veranda columns z = -4.2. Doors on the wall at x = -5, 0, 5
// (3A at x = 5, far end of the corridor). Blackboard on the classroom wall at x = 0.55.
// Front bench (pocong seat) z = -4.3, pocong x = 0.55; front desk z = -5.2.
const WALL_Z = -7.3;
const BENCH = { x: 0.55, z: -4.3, seatY: 0.3 }; // front bench centre + seat height (seat top 0.34)
const PAKMIN_X = -0.55; // Pak Min's standing spot in the classroom (F5-F8), left of the bench
const POCONG_X = 0.55; // pocong's seat on the front bench
const POCONG_Y = 0.08; // small pocong (scale 0.8): card lifted so the butt rests ON the seat top
const POCONG_Z = -3.9; // pocong card sits FORWARD of the bench front face (-4.025): the billboard
// yaw swings the card's far edge behind the seat front, so the seat plank used to cut
// across the hem (f1500/f1900 v1) — 0.125 m clear of the seat front keeps the hem visible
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

/** chalk writing on the blackboard — drawn as 2D TEXT in the composition (never
 *  generated): "PR yang belum dikumpulkan" + the name "Pak Min" in chalk white on
 *  dark green board. Must READ in the F7 close-up, so the font is big and bold. */
const chalkTex = () => ctex("chalkBoard", 1024, 512, (g) => {
  g.fillStyle = "#2a4a3a"; g.fillRect(0, 0, 1024, 512);
  // faint chalk smudges / old erasing marks
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(242,237,224,${0.03 + Math.random() * 0.04})`;
    g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 40 + Math.random() * 90, 12 + Math.random() * 26, 0, 0, 7); g.fill();
  }
  g.fillStyle = "#f2ede0"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 58px Arial";
  g.fillText("PR yang belum dikumpulkan", 512, 170);
  g.font = "bold 110px Arial";
  g.fillText("Pak Min", 512, 330);
  g.fillRect(352, 398, 320, 6); // chalk underline under the name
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
  private pakmin = new Actor(this.root);
  private lampBulb: THREE.Mesh; // corridor lamp — DEAD prop (all school lamps off, P3)
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private lampGlow: THREE.Sprite;
  private corridorGroup = new THREE.Group();
  private classroomGroup = new THREE.Group();
  private door3A = new THREE.Group(); // hinged 3A door (ajar in F4)
  private moonSlit = new THREE.Group(); // moonlight through the ajar door (F4 only)
  private boardText: THREE.Mesh; // blackboard WITH chalk writing (F5-F8)
  private boardClean: THREE.Mesh; // blackboard wiped clean (F9 morning — the homework is gone)
  private bag = new THREE.Group(); // Pak Min's bag, sitting ON the front bench (F9 only)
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
    // corridor lamp: a DEAD ceiling lamp (all school lamps off at night, P3) — kept as a
    // dark prop only; lampLight stays at intensity 0 in update(), lampGlow never visible.
    this.lampLight = new THREE.PointLight("#ff9e3e", 0, 14, 1.6);
    this.lampLight.position.set(0, 2.6, -5.5);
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

    // ---- ground: dark night grass + dirt path to the school ----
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

    // ---- SCHOOL BUILDING + CORRIDOR (visible F1-F4) ----
    // Long single-storey SD building: plaster wall + tile roof + 3 classroom doors
    // (repeated) + dark windows (all lamps off). Veranda: concrete floor, front columns
    // + roof slab — columns/roof do NOT cast shadows (same lesson as the pos ronda
    // posts: long low-moon shadows read as blue tape, Ajayy 2026-12-10 02:02).
    const wallM = lam("schoolWall", () => ({ map: plasterTex(), color: "#8a7a5a" }));
    const doorM = lam("schoolDoor", () => ({ map: planksHD(), color: "#4a3426" }));
    const roofM = lam("schoolRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    const floorM = lam("corridorFloor", () => ({ map: plasterTex(), color: "#6a655c" }));
    const colM = lam("verandaCol", () => ({ map: planksHD(), color: "#7a5a3c" }));
    const C = this.corridorGroup;
    const backWall = new THREE.Mesh(boxGeo(V(-9, 0, WALL_Z - 0.2), V(9, 3.4, WALL_Z)), wallM);
    backWall.castShadow = true; backWall.receiveShadow = true;
    C.add(backWall);
    // roof slab over building + veranda (one flat slab, castShadow=false)
    // NOTE: the variable MUST stay named `slab` — scripts/pre-render-check.py
    // asserts the literal string "slab.castShadow = false" (Ep 9 pattern).
    const slab = new THREE.Mesh(boxGeo(V(-9.6, 3.4, -8.2), V(9.6, 3.55, -3.6)), roofM);
    slab.castShadow = false; slab.receiveShadow = true;
    C.add(slab);
    // veranda floor (concrete slab, slightly above the grass)
    const verFloor = new THREE.Mesh(boxGeo(V(-9, 0, -7.3), V(9, 0.06, -4.0)), floorM);
    verFloor.receiveShadow = true;
    C.add(verFloor);
    // front columns (castShadow=false — long moon shadows would read as blue tape)
    for (const cx of [-8, -4, 0, 4, 8] as const) {
      const post = new THREE.Mesh(boxGeo(V(cx - 0.09, 0, -4.29), V(cx + 0.09, 3.4, -4.11)), colM);
      post.castShadow = false; post.receiveShadow = true;
      C.add(post);
    }
    // classroom doors (closed) at x = -5 and x = 0; windows (dark glass) between them
    for (const dx of [-5, 0] as const) {
      const door = new THREE.Mesh(boxGeo(V(dx - 0.5, 0, WALL_Z + 0.02), V(dx + 0.5, 2.2, WALL_Z + 0.1)), doorM);
      door.castShadow = false; door.receiveShadow = true;
      C.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
      knob.position.set(dx + 0.35, 1.05, WALL_Z + 0.12);
      C.add(knob);
    }
    for (const wx of [-2.5, 2.5, 7.5] as const) {
      // DARK glass: Lambert (moon-shaded), NOT Basic — Basic #0a0f16 rendered as a
      // glowing pale-blue window in v1 stills (f250/f650), contradicting "all lamps off"
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0),
        new THREE.MeshLambertMaterial({ color: "#0a0f16" }));
      win.position.set(wx, 1.8, WALL_Z + 0.02);
      C.add(win);
      const frame = new THREE.Mesh(boxGeo(V(wx - 0.65, 1.25, WALL_Z + 0.01), V(wx + 0.65, 1.3, WALL_Z + 0.03)),
        new THREE.MeshLambertMaterial({ color: "#3a2a1e" }));
      C.add(frame);
    }
    // dead corridor ceiling lamp (dark bulb + cord, unlit — P3: all lamps off)
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), new THREE.MeshLambertMaterial({ color: "#222226" }));
    lampCap.position.set(0, 2.72, -5.5);
    C.add(lampCap);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.12, 0.13) }));
    this.lampBulb = lampBulb;
    lampBulb.position.set(0, 2.62, -5.5);
    C.add(lampBulb);
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), new THREE.MeshLambertMaterial({ color: "#1a1a1a" }));
    lampCord.position.set(0, 3.0, -5.5);
    C.add(lampCord);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.05, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    this.lampGlow.position.set(0, 2.62, -5.5); this.lampGlow.scale.setScalar(2.4); this.lampGlow.layers.set(NOINK);
    this.lampGlow.visible = false;
    C.add(this.lampGlow);
    // ---- door 3A (hinged group at its left edge x = 4.5; ajar in F4) ----
    this.door3A.position.set(4.5, 0, WALL_Z + 0.06);
    const door3AMesh = new THREE.Mesh(boxGeo(V(0, 0, -0.04), V(1.0, 2.2, 0.04)), doorM);
    door3AMesh.castShadow = false; door3AMesh.receiveShadow = true;
    this.door3A.add(door3AMesh);
    const knob3A = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: "#d9c27a" }));
    knob3A.position.set(0.85, 1.05, 0.06);
    this.door3A.add(knob3A);
    C.add(this.door3A);
    // ---- moonlight slit through the ajar door (F4 only): bright vertical crack
    // behind the doorway + a pale strip on the corridor floor ----
    // v2 (QC f1000 v1): the slit was BEHIND the wall (z -7.45, invisible) and the floor
    // strip was a giant white searchlight — slit now IN FRONT of the wall face at the
    // gap side (x 5.35), floor strip small + dim + close to the door
    // v3 (QC f1000 v2): the vertical slit hid behind the swung door — move it INTO the
    // wedge opening (free edge swings to ~(5.4, -6.8)), slightly wider
    const slitV = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.9, 2.4) }));
    slitV.position.set(5.45, 1.1, WALL_Z + 0.3);
    this.moonSlit.add(slitV);
    const slitH = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.4),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.05, 1.35), transparent: true, opacity: 0.6 }));
    slitH.rotation.x = -Math.PI / 2; slitH.rotation.z = 0.15;
    slitH.position.set(5.2, 0.07, -6.3);
    this.moonSlit.add(slitH);
    this.moonSlit.visible = false;
    C.add(this.moonSlit);
    R.add(this.corridorGroup);

    // ---- CLASSROOM 3A (visible F5-F9) ----
    // Interior: own back wall (z = -7.0) with the blackboard, wooden floor, side walls,
    // rows of school desks + the front bench where the small pocong sits. The corridor
    // group is hidden in these flights, so the two walls never show together.
    const K2 = this.classroomGroup;
    const roomWall = new THREE.Mesh(boxGeo(V(-6, 0, -7.1), V(6, 3.4, -6.9)), lam("classWall", () => ({ map: plasterTex(), color: "#9a8a68" })));
    roomWall.castShadow = false; roomWall.receiveShadow = true;
    K2.add(roomWall);
    for (const s of [-1, 1] as const) {
      const side = new THREE.Mesh(boxGeo(V(s * 6 - 0.1, 0, -7.1), V(s * 6 + 0.1, 3.4, -3.0)), lam("classSide", () => ({ map: plasterTex(), color: "#8a7a5a" })));
      // NOTE: boxGeo(V(a), V(b)) with x swapped for s=-1 is normalised by boxGeo (min/max)
      side.castShadow = false; side.receiveShadow = true;
      K2.add(side);
    }
    const roomFloor = new THREE.Mesh(boxGeo(V(-6, 0, -7.0), V(6, 0.05, -3.0)), lam("classFloor", () => ({ map: planksHD(), color: "#8a6a44" })));
    roomFloor.receiveShadow = true;
    K2.add(roomFloor);
    // blackboard: WITH chalk writing (F5-F8) vs wiped clean (F9 morning)
    this.boardText = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7),
      new THREE.MeshBasicMaterial({ map: chalkTex() }));
    this.boardText.position.set(POCONG_X, 1.85, -6.88);
    K2.add(this.boardText);
    this.boardClean = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7),
      // Basic (unlit) dark green — Lambert went near-black in the golden backlight (f2700 v1)
      new THREE.MeshBasicMaterial({ color: "#33503f" }));
    this.boardClean.position.set(POCONG_X, 1.85, -6.88);
    this.boardClean.visible = false;
    K2.add(this.boardClean);
    // school desks: top + bench + legs; front row desk (pocong's) has its own bench
    const deskWood = lam("deskWood", () => ({ map: planksHD(), color: "#b08d63" }));
    const deskLegM = lam("deskLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const makeDesk = (x: number, z: number, withBench: boolean) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(boxGeo(V(-0.6, 0.72, -0.28), V(0.6, 0.77, 0.28)), deskWood);
      top.castShadow = true; top.receiveShadow = true;
      g.add(top);
      for (const [lx, lz] of [[-0.5, -0.2], [0.5, -0.2], [-0.5, 0.2], [0.5, 0.2]] as const) {
        const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, 0.72, lz + 0.04)), deskLegM);
        leg.castShadow = true;
        g.add(leg);
      }
      if (withBench) {
        const seat = new THREE.Mesh(boxGeo(V(-0.6, 0.38, 0.62), V(0.6, 0.42, 0.97)), deskWood);
        seat.castShadow = true; seat.receiveShadow = true;
        g.add(seat);
        for (const [lx, lz] of [[-0.5, 0.68], [0.5, 0.68], [-0.5, 0.9], [0.5, 0.9]] as const) {
          const leg = new THREE.Mesh(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, 0.38, lz + 0.04)), deskLegM);
          leg.castShadow = true;
          g.add(leg);
        }
      }
      g.position.set(x, 0, z);
      K2.add(g);
    };
    makeDesk(-2.5, -5.2, true); // front row, left
    makeDesk(3.6, -5.2, true); // front row, right
    makeDesk(-2.5, -6.2, true); // back row, left
    makeDesk(POCONG_X, -6.2, true); // back row, centre
    makeDesk(3.6, -6.2, true); // back row, right
    // front bench (pocong's seat, seat top 0.34) + its desk in front (top only)
    const benchWood = lam("benchWood", () => ({ map: planksHD(), color: "#c09a6a" }));
    const benchLegM = lam("benchLeg", () => ({ map: planksHD(), color: "#8a6242" }));
    const seat = new THREE.Mesh(boxGeo(V(BENCH.x - 0.6, BENCH.seatY - 0.04, BENCH.z - 0.275), V(BENCH.x + 0.6, BENCH.seatY + 0.04, BENCH.z + 0.275)), benchWood);
    seat.castShadow = true; seat.receiveShadow = true;
    K2.add(seat);
    for (const [lx, lz] of [[BENCH.x - 0.5, -4.5], [BENCH.x + 0.5, -4.5], [BENCH.x - 0.5, -4.1], [BENCH.x + 0.5, -4.1]] as const) {
      const leg = new THREE.Mesh(boxGeo(V(lx - 0.045, 0, lz - 0.045), V(lx + 0.045, BENCH.seatY, lz + 0.045)), benchLegM);
      leg.castShadow = true;
      K2.add(leg);
    }
    makeDesk(POCONG_X, -5.2, false); // pocong's front desk (bench is the seat above)
    // ---- Pak Min's bag: sits ON the front bench (F9 morning only, never held) ----
    // v3 (QC f2700 v2): Lambert still went near-black in the golden backlight —
    // Basic (unlit) navy so the bag reads as a school bag in any light
    const bagBody = new THREE.Mesh(boxGeo(V(-0.24, 0, -0.11), V(0.24, 0.5, 0.11)), new THREE.MeshBasicMaterial({ color: "#4a5a7a" }));
    bagBody.castShadow = true;
    this.bag.add(bagBody);
    const bagFlap = new THREE.Mesh(boxGeo(V(-0.24, 0.3, -0.13), V(0.24, 0.5, 0.13)), new THREE.MeshBasicMaterial({ color: "#3a4a6a" }));
    this.bag.add(bagFlap);
    const bagPocket = new THREE.Mesh(boxGeo(V(-0.15, 0.02, -0.14), V(0.15, 0.24, 0.11)), new THREE.MeshBasicMaterial({ color: "#5a6a8a" }));
    this.bag.add(bagPocket);
    const bagHandle = new THREE.Mesh(boxGeo(V(-0.08, 0.5, -0.03), V(0.08, 0.58, 0.03)), new THREE.MeshBasicMaterial({ color: "#2a3550" }));
    this.bag.add(bagHandle);
    this.bag.position.set(POCONG_X, BENCH.seatY + 0.04, BENCH.z);
    this.bag.visible = false;
    K2.add(this.bag);
    R.add(this.classroomGroup);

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

  /** Pak Min expressions per flight + frame (reactions land on the word) */
  private exprPakMin(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // lembur mengunci kelas satu per satu
      case 3: return f < 480 ? "nervous" : "shock"; // first "Duk." lands at f ~480
      case 4: return "shock"; // the 3A door stands ajar, moonlight inside
      case 5: return "shock"; // a small pocong sits on the front bench
      case 6: return "shock"; // two big dark eyes stare at him
      case 7: return "shock"; // it points at the blackboard — his name
      case 8: return "nervous"; // he understands: the boy waited twenty years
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
    // corridor lamp: DEAD in every flight (P3 — all school lamps off at night; morning too).
    this.lampGlow.visible = false;
    this.lampLight.intensity = 0;
    (this.lampBulb.material as THREE.MeshBasicMaterial).color.setRGB(0.12, 0.12, 0.13);
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- set visibility per flight: corridor (F1-F4) vs classroom 3A (F5-F9) ----
    this.corridorGroup.visible = id <= 4;
    this.classroomGroup.visible = id >= 5;
    // door 3A: closed F1-F3, ajar in F4 (the reveal); moonlight slit only in F4
    this.door3A.rotation.y = id === 4 ? -0.45 : 0;
    this.moonSlit.visible = id === 4;
    // blackboard: chalk writing F5-F8, wiped clean in the F9 morning (the homework is gone)
    this.boardText.visible = id >= 5 && id <= 8;
    this.boardClean.visible = id === 9;
    // Pak Min's bag sits ON the front bench in the F9 morning only
    this.bag.visible = id === 9;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof PAKMIN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; point?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === POCONG ? "poc" : "min"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, point: q(opts.point ?? 0, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SHROUD VEIL: the pocong's head cloth (sit-mode adult head after the 2026-12-10
          // leg fix: crown ~y322, chin ~y558, centre ~(300, 440); drawn with margin so
          // seed noise / head rotation never exposes the UNDERLYING bodyFront face) — a
          // tied knot on top, cloth folds, and a dark rope tie under the chin that
          // SEPARATES the head cloth from the body cloth — without it the two white masses
          // merge into one sack (round-1 defect, f450/f650). The face ITSELF (two big dark
          // eyes, below) is drawn ON this cloth — AMANDEMENT 2026-12-10, Ajayy 02:07.
          // The hem is a short shroud fold draped over the seat's front edge (bottom y860,
          // just below seat-top y818) — it ends ON the bench, it is NOT legs. The sit legs
          // are NOT drawn for the pocong (hideLegs): the old bundle tried to COVER the two
          // thin sit-mode legs, but their shoes poked out past the bundle's bottom corners
          // and read as grey sticks piercing the bench plank (Ajayy 2026-12-10 00:43).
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
          // the "four arms" defect). Drawn THICK (24u, up from 20u) with clear hand dots,
          // so they read as arms, not sticks — upper arm + forearm + hand, both on the lap.
          p.line([[224, 610], [222, 700], [252, 778]], "#efe9da", 24);
          // RIGHT ARM: lap by default; when `point` > 0 it rises toward the blackboard —
          // the SAME arm line, endpoints lerped by `point` (0 = folded in lap, 1 = raised
          // pointing up-right). It is drawn ON the same card, so it follows the body
          // transform (parent/anchor rule, C2) — never a floating prop arm.
          const pt = opts.point ?? 0;
          const lp = (a: number, b: number) => a + (b - a) * pt;
          p.line([[376, 610], [lp(378, 420), lp(700, 540)], [lp(348, 455), lp(778, 470)]], "#efe9da", 24);
          p.dot(252, 778, 12, "#efe9da");
          p.dot(lp(348, 455), lp(778, 470), 12, "#efe9da");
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
    // ---- Pak Min: F2 walks the corridor locking doors, F3 stands listening,
    // F4 stands at the 3A door, F5-F8 stands in classroom 3A (frozen, then understanding) ----
    const showPakMin = id >= 2 && id <= 8;
    this.pakmin.mesh.visible = showPakMin;
    if (showPakMin) {
      if (id === 2) {
        // walks the corridor left -> right, locking doors (v5 re-render 2026-12-10:
        // Pak Min starts CLOSER so he is clearly in frame from ~f130, not ~f230.
        // Old walk (-3 -> +1.5, 4.5 m) left the corridor EMPTY for f121-234
        // (mean luma 0.036 < 0.04 for 114 f) — qc-final FAIL, retention defect
        // per coordinator decision opsi (a). New walk (-0.68 -> +1.5, 2.18 m):
        // he fades in with the F1->F2 dissolve already in frame and walks the
        // rest of the corridor. Step phase scaled to keep step length
        // (~1.2 m/cycle): 3.7 * 2.18/4.5 = 1.8 cycles. TOTAL/flights/camera/
        // lighting unchanged. Pillar occlusion (column x=0) now ~f265-300.)
        const wu = smooth((f - 117) / 283);
        const px = -0.68 + 2.18 * wu;
        place(this.pakmin, px, 0, -5.5, PAKMIN, this.exprPakMin(2, f), 51,
          { mode: "stroll", phase: 1.8 * wu });
      } else if (id === 3) {
        // stands still in the corridor, listening toward the 3A door (far end, +x)
        place(this.pakmin, 1.5, 0, -5.5, PAKMIN, this.exprPakMin(3, f), 51,
          { mode: "stand", yawOff: 0.35 });
      } else if (id === 4) {
        // stands before the ajar 3A door, looking at the moonlight crack (v2: x 3.5 -> 3.0,
        // v1 put him AT the camera — only a sliver of him was in frame + a column blocked the door)
        place(this.pakmin, 3.0, 0, -5.5, PAKMIN, this.exprPakMin(4, f), 51,
          { mode: "stand", yawOff: 0.3 });
      } else {
        // F5-F8: inside classroom 3A, standing left of the bench, frozen in shock
        place(this.pakmin, PAKMIN_X, 0, -3.6, PAKMIN, this.exprPakMin(id, f), 51,
          { mode: "stand", yawOff: id === 5 ? 0.2 : 0.35 });
      }
    }
    // ---- Pocong kecil: F5-F8 sitting on the front bench (scale 0.8), F7 points at the board ----
    // NOTE: explicit `id ===` list (not `id >= 5 && id <= 8`) — scripts/pre-render-check.py
    // detects the ghost flights from this exact pattern (Ep 9 pattern).
    const showPoc = id === 5 || id === 6 || id === 7 || id === 8;
    this.pocong.mesh.visible = showPoc;
    if (showPoc) {
      // F5: soft drop-in settle as Pak Min pushes the door open
      const settle = id === 5 ? 0.12 * Math.exp(-(f - 1113) / 8) : 0;
      // F6: slow turn toward Pak Min; F7: the pointing arm rises over ~30 frames
      const turnP = id === 6 ? -0.15 * smooth((f - 1400) / 40) : 0;
      const point = id === 7 ? clamp01((f - 1800) / 30) : 0;
      const sway = 0.03 * Math.sin(t * 1.1); // the shroud breathes / sways gently
      place(this.pocong, POCONG_X, POCONG_Y + settle + sway, POCONG_Z, POCONG, "neutral", 61,
        { mode: "sit", scale: 0.8, shroudVeil: true, hideLegs: true, hideArms: true, yawOff: turnP, point });
    }
    this.pool.flush();
    if (showPoc) this.pocong.bind();
    if (showPakMin) this.pakmin.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(0, 1.1, -5.5);
      case 3: return this.focus.set(1.5, 1.2, -5.5);
      case 4: return this.focus.set(5, 1.4, -7);
      case 5: return this.focus.set(0, 1.0, -4.5);
      case 6: return this.focus.set(0.55, 1.0, -4.0);
      case 7: return this.focus.set(0.55, 1.3, -5.5);
      case 8: return this.focus.set(0, 1.1, -4.3);
      case 9: return this.focus.set(0.55, 1.0, -4.3);
      default: return this.focus.set(0, 2.5, -7);
    }
  }
}
