// The Jailangkung Rumah Tua world: a moonlit dirt road, an old house with a wooden
// terrace at the village edge, a rocking chair on the terrace, a wooden chest, an
// attic door high in the wall, and Dimas the student.
// One three.js scene, posed per frame from the flow timeline (story.ts).
// Implements FlowWorld: root + update(id, f, cam, scene) -> focus point.
//
// ANTI-DEFECT (lessons from Kuntilanak/Pocong/Ep 8/11/13/14): NO fog cards anywhere; NO held
// props (Dimas carries NOTHING — the book sits OPEN on the bench beside him in F6,
// the paper lies STATIC on the terrace floor in F10/F11, never in a hand — lock C2);
// NO beams/flashlights, so no NOINK cone risk at all. Night mood comes from LIGHT
// (moon key + warm terrace lamp + warm house windows), never fog. The jailangkung rig
// is NEW: flat WOOD shapes, NEVER particles; two big CHARCOAL eyes (C15) + exactly
// two wooden arms (C14, hideArms — same sit-veil pattern as the leak Ep 8 /
// banaspati Ep 14). The paper's two lines are in DIFFERENT handwriting (the twist:
// line 2 is Dimas's own handwriting) — two separate paper textures, line 1 only in
// F10, both lines in F11. The rocking chair ROCKS by itself in F7 and creaks in F14;
// it is a STATIC set piece with a tiny rotation, never a held prop.
import * as THREE from "three";
import { bodyFront, DIMAS, JAILANGKUNG, Expr } from "./toon";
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

// ---- terrace layout: the house wall stands at z -6.5, the terrace floor runs
// z -6.4..-2.8 in front of it. The ROCKING CHAIR is at (0.3, -4.8); the BENCH
// at (-1.9, -4.3); the CHEST at (1.7, -5.4); the PAPER lies at (0.9, -3.9);
// the ATTIC DOOR is high in the wall at (1.5, 2.3, -6.45), reached by wooden
// stairs rising from the terrace at (1.9, -5.0). Dimas stands/walks on the terrace.
const CHAIR = { x: 0.3, z: -4.8 }; // rocking chair (seat top y 0.45)
const CHEST = { x: 1.7, z: -5.4 }; // wooden chest (top y 0.55)
const PAPER = { x: 1.0, z: -3.9 }; // the sheet of paper on the terrace floor — x 0.9 -> 1.0 2026-12-10: at 0.9 Dimas's legs (F11, x 0.35-0.65) hid the "J" of "JANGAN"; at 1.0 the sheet clears his legs and stays inside both F10/F11 frames
const ATTIC_DOOR = { x: 1.5, y: 2.35, z: -6.44 }; // attic door, high in the wall
const JAIL_SCALE = 0.45; // the doll is SMALL: sitting figure ~0.67 m tall (card 1000u = 2.16 m, figure spans y 310..995)
/** SIT_Y / SIT_Z (C10 — kept from the base as the checked reference constants):
 *  the bench reference point: cards at ground level sit at y = 0, just in
 *  front of the bench (z -4.0). Dimas sits on the bench in F6 (mode "sit",
 *  legs drawn, feet on the terrace floor) — the constants stay as the checked
 *  reference, like Ep 13/14. */
const BENCH = { x: -1.9, z: -4.3, seatY: 0.3 };
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, the bench reference line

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
// v3 (Ep 7): azimuth narrowed to -0.35 and elevation to 0.22 so the moon disc sits inside the
// F1 wide (look swung left, az 13.3 deg): moon 10.3 deg off-axis, 17 deg above the look
// axis — fully in frame. The light is the same single moon for the whole roadside (C13).
const MOON_DIR = new THREE.Vector3(-0.35, 0.22, -0.8).normalize();
/** golden-morning sun direction (Ep 4 lesson): LIGHTS.golden.az only feeds the flow/planning
 *  tool, not the live render — the 3D light position comes from this vector. The sun sits
 *  low BEHIND the camera (az ~150, el ~7 deg) so it lights the house + terrace warmly
 *  instead of leaving the whole scene in the house's own shadow (which rendered all-blue). */
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** THE PAPER — two textures, two handwritings (the twist: line 2 is Dimas's own
 *  handwriting, so it MUST look different from line 1). Line 1: trembling UPPERCASE
 *  print, letters drawn one by one with a deterministic jitter (shaky hand). Line 2:
 *  flowing lowercase cursive, slanted. Paper 1 (F10) shows line 1 only; paper 2 (F11)
 *  shows both lines — the "flip" happens across the F10->F11 dissolve. */
const paperTex = (withSecond: boolean) => ctex(withSecond ? "paper2" : "paper1", 512, 640, (g) => {
  g.fillStyle = "#f2ead8"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 40; i++) { // age stains + a folded corner crease
    const x = ((i * 137) % 512), y = ((i * 211) % 640);
    g.fillStyle = "rgba(160,130,80,0.10)";
    g.beginPath(); g.arc(x, y, 6 + (i % 5) * 4, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(120,95,60,0.35)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 640); g.lineTo(90, 550); g.stroke();
  // line 1 — trembling print, letter by letter, deterministic jitter
  const line1 = "JANGAN PANGGIL";
  const line1b = "AKU LAGI.";
  g.fillStyle = "#2a1c12";
  g.font = "bold 54px Georgia, 'Times New Roman', serif";
  g.textBaseline = "middle";
  const drawShaky = (txt: string, y: number) => {
    const w = g.measureText(txt).width;
    let x = (512 - w) / 2;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      const jx = Math.sin(i * 12.9898) * 2.5, jy = Math.cos(i * 7.233) * 3.5, jr = Math.sin(i * 4.7) * 0.05;
      g.save(); g.translate(x + jx, y + jy); g.rotate(jr); g.fillText(ch, 0, 0); g.restore();
      x += g.measureText(ch).width;
    }
  };
  drawShaky(line1, 210);
  drawShaky(line1b, 280);
  if (withSecond) {
    // line 2 — Dimas's own handwriting: flowing cursive, slanted, smaller
    g.save(); g.translate(256, 430); g.rotate(-0.04);
    g.font = "italic 52px cursive";
    g.fillStyle = "#3a2418";
    g.textAlign = "center";
    g.fillText("Tapi aku sudah", 0, 0);
    g.fillText("memanggilmu.", 0, 62);
    g.restore();
  }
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

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private dimas = new Actor(this.root);
  private jailangkung = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private chairGroup = new THREE.Group(); // the rocking chair (rocks by itself in F7, creaks in F14)
  private paper1: THREE.Mesh; // paper, line 1 only (F10)
  private paper2: THREE.Mesh; // paper, BOTH lines (F11 — after the flip)
  private lampGlow: THREE.Sprite; // warm terrace lamp glow (night only)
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
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: dark night grass + dirt path along the roadside ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground", () => ({ map: gtex, color: "#3a4a3a" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); ground.receiveShadow = true;
    R.add(ground);
    const path = new THREE.Mesh(pathGeo(), lam("path", () => ({ map: dirtTex(), color: "#ffffff" })));
    path.receiveShadow = true;
    R.add(path);

    // ---- THE OLD HOUSE: plaster wall + tiled gable roof + warm windows ----
    // Wall: x -4..4, y 0..4.4, front face z -6.5. The terrace floor runs in front of it.
    const wallM = lam("houseWall", () => ({ map: plasterTex(), color: "#8a7a62", emissive: "#241c12" }));
    const wall = new THREE.Mesh(boxGeo(V(-4, 0, -6.8), V(4, 4.4, -6.5)), wallM);
    wall.castShadow = true; wall.receiveShadow = true;
    R.add(wall);
    // gable roof: two tilted slabs + ridge. The roof slab does NOT cast shadows
    // (castShadow=false — same rule as the pos ronda roof slabs: a low-moon shadow
    // of a long slab would land metres away as a floating band).
    const roofM = lam("houseRoof", () => ({ map: roofHD("#2e2018"), color: "#ffffff" }));
    for (const s of [-1, 1]) {
      const slabSide = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 2.6), roofM);
      slabSide.position.set(0, 5.0, -6.65 + s * 1.05);
      slabSide.rotation.x = s * 0.5;
      slabSide.castShadow = false; slabSide.receiveShadow = true;
      R.add(slabSide);
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 0.3),
      new THREE.MeshLambertMaterial({ color: "#2e2018" }));
    ridge.position.set(0, 5.55, -6.65); ridge.castShadow = false;
    R.add(ridge);
    // terrace roof slab over the terrace (the "slab" the checklist checks: castShadow=false)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.1, 3.6),
      new THREE.MeshLambertMaterial({ color: "#3a2a1c" }));
    slab.position.set(0, 3.15, -4.6);
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);
    // two wooden posts hold the terrace roof (thin posts throw long moon shadows
    // that read as blue tape, same defect class as C13 — castShadow=false)
    const postM = new THREE.MeshLambertMaterial({ color: "#4a3826" });
    for (const px of [-2.9, 2.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.1, 8), postM);
      post.position.set(px, 1.55, -3.0); post.castShadow = false;
      R.add(post);
    }
    // warm windows in the house wall (one lit, one dark — the house is old, mostly dark)
    const winLit = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.5) }));
    winLit.position.set(-1.5, 2.0, -6.48);
    R.add(winLit);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.04),
      new THREE.MeshLambertMaterial({ color: "#3a2a1c" }));
    winFrame.position.set(-1.5, 2.0, -6.5);
    R.add(winFrame);
    const winDark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.06, 0.1) }));
    winDark.position.set(-2.9, 2.0, -6.48);
    R.add(winDark);
    // main front door (closed, wooden, left side) + the ATTIC DOOR high in the wall
    const doorM = new THREE.MeshLambertMaterial({ color: "#4a3020" });
    const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.08), doorM);
    frontDoor.position.set(-2.4, 1.1, -6.46); frontDoor.castShadow = false; frontDoor.receiveShadow = true;
    R.add(frontDoor);
    const frontHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.06),
      new THREE.MeshLambertMaterial({ color: "#8a7a3a" }));
    frontHandle.position.set(-2.05, 1.1, -6.4);
    R.add(frontHandle);
    // attic door: small wooden door high in the wall (locked FROM THE INSIDE in F13 —
    // no padlock outside, just a handle + keyhole; the lock is the story, not a prop)
    const atticDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.7, 0.08), doorM);
    atticDoor.position.set(ATTIC_DOOR.x, ATTIC_DOOR.y, ATTIC_DOOR.z);
    atticDoor.castShadow = false; atticDoor.receiveShadow = true;
    R.add(atticDoor);
    const atticHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06),
      new THREE.MeshLambertMaterial({ color: "#8a7a3a" }));
    atticHandle.position.set(ATTIC_DOOR.x + 0.36, ATTIC_DOOR.y, -6.38);
    R.add(atticHandle);
    const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.03, 8),
      new THREE.MeshBasicMaterial({ color: "#0d0805" }));
    keyhole.position.set(ATTIC_DOOR.x + 0.36, ATTIC_DOOR.y - 0.25, -6.39);
    R.add(keyhole);
    // wooden stairs up to the attic door: 5 steps rising from the terrace
    const stepM = new THREE.MeshLambertMaterial({ color: "#5a4028" });
    for (let i = 0; i < 5; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.4), stepM);
      step.position.set(2.75 - i * 0.09, 0.18 + i * 0.36, -5.05 - i * 0.24); // FIX F3 black band 2026-12-10: stairs were at x 1.9..1.54, step 2 front face (z -5.33) sat IN FRONT of the doll plane (z -5.4) at torso height y 0.82-0.98, occluding the doll's mid-torso as a full-width black band; moved +0.85 in x so the stairs clear the doll (x 1.45-1.95) and the chest
      step.castShadow = false; step.receiveShadow = true;
      R.add(step);
    }

    // ---- TERRACE FLOOR: worn wooden planks (planksHD), with a low stone base ----
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 3.6),
      lam("terrace", () => ({ map: planksHD(), color: "#9a7a52" })));
    terrace.position.set(0, 0.06, -4.6); terrace.receiveShadow = true;
    R.add(terrace);
    const terraceBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.18, 3.8),
      new THREE.MeshLambertMaterial({ color: "#5a5a52" }));
    terraceBase.position.set(0, -0.03, -4.6); terraceBase.receiveShadow = true;
    R.add(terraceBase);

    // ---- THE ROCKING CHAIR (the set piece the whole episode turns on) ----
    // Seat + tall backrest + armrests + 4 short legs + 2 curved rockers (5 boxes
    // each, approximating the curve). The whole group rocks as ONE rigid body
    // around its floor contact in F7 (moves by itself) and F14 (creaks softly);
    // everywhere else it is perfectly still. Wood #6a4a30, darker slats.
    const chairM = new THREE.MeshLambertMaterial({ color: "#8a6242", emissive: "#17100a" });
    const chairDark = new THREE.MeshLambertMaterial({ color: "#5f452e", emissive: "#120c06" });
    const addToChair = (m: THREE.Mesh) => { m.castShadow = false; m.receiveShadow = true; this.chairGroup.add(m); return m; };
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.55), chairM);
    seat.position.set(0, 0.45, 0); addToChair(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.05), chairM);
    back.position.set(0, 0.88, -0.27); back.rotation.x = -0.12; addToChair(back);
    for (const by of [0.62, 0.8, 0.98]) { // backrest slats
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.03), chairDark);
      slat.position.set(0, by, -0.245 - (by - 0.62) * 0.12); slat.rotation.x = -0.12; addToChair(slat);
    }
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.5), chairM);
      arm.position.set(s * 0.29, 0.68, 0); addToChair(arm);
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), chairM);
      armPost.position.set(s * 0.29, 0.56, 0.2); addToChair(armPost);
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), chairDark);
        leg.position.set(s * 0.26, 0.28, lz); addToChair(leg);
      }
      // rocker: 5 boxes along a shallow parabola (ends higher than the middle)
      for (let k = 0; k < 5; k++) {
        const u = k / 4, rz = -0.32 + u * 0.64;
        const ry = 0.05 + 0.09 * ((rz / 0.32) ** 2);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.17), chairDark);
        seg.position.set(s * 0.28, ry, rz);
        seg.rotation.x = -Math.atan2(2 * 0.09 * rz / (0.32 * 0.32), 1) * 0.6;
        addToChair(seg);
      }
    }
    this.chairGroup.position.set(CHAIR.x, 0, CHAIR.z);
    R.add(this.chairGroup);

    // ---- BENCH (F6: Dimas sits here) + OPEN BOOK (sits ON the bench, never in a hand) ----
    const benchM = new THREE.MeshLambertMaterial({ color: "#5a4028" });
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.45), benchM);
    benchSeat.position.set(BENCH.x, 0.34, BENCH.z); benchSeat.castShadow = false; benchSeat.receiveShadow = true;
    R.add(benchSeat);
    for (const [bx, bz] of [[-2.6, -4.5], [-2.6, -4.1], [-1.2, -4.5], [-1.2, -4.1]] as const) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), benchM);
      leg.position.set(bx, 0.17, bz); leg.castShadow = false;
      R.add(leg);
    }
    // the book: open, two white page-slabs tilted apart on the bench beside Dimas
    const pageM = new THREE.MeshLambertMaterial({ color: "#f2ead8" });
    const coverM = new THREE.MeshLambertMaterial({ color: "#5a1e1e" });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), coverM);
    cover.position.set(-1.25, 0.375, BENCH.z); cover.rotation.y = 0.2;
    R.add(cover);
    for (const s of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.015, 0.28), pageM);
      page.position.set(-1.25 + s * 0.1, 0.39, BENCH.z);
      page.rotation.z = s * -0.12; page.rotation.y = 0.2;
      R.add(page);
    }

    // ---- THE CHEST (F2: Dimas finds the doll here — lid open, leaning back) ----
    const chestM = new THREE.MeshLambertMaterial({ color: "#5a3c26", emissive: "#1a120a" });
    const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.55), chestM);
    chestBox.position.set(CHEST.x, 0.275, CHEST.z); chestBox.castShadow = false; chestBox.receiveShadow = true;
    R.add(chestBox);
    const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.55), chestM);
    chestLid.position.set(CHEST.x, 0.72, CHEST.z - 0.32);
    chestLid.rotation.x = -0.9; // open, leaning back against the wall side
    R.add(chestLid);
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.57),
      new THREE.MeshLambertMaterial({ color: "#2a2018" }));
    chestBand.position.set(CHEST.x, 0.3, CHEST.z);
    R.add(chestBand);

    // ---- THE PAPER (F10 line 1 only, F11 both lines) — two meshes, one visible at a time ----
    const paperGeo = new THREE.PlaneGeometry(0.55, 0.68);
    // MeshBasicMaterial (unlit) 2026-12-10: Lambert + emissive washed the ink out —
    // a big emissive adds a constant to paper AND text alike (f2150 v3: sheet bright
    // but "JANGAN PANGGIL AKU LAGI." nearly invisible). Basic keeps the texture's own
    // contrast (cream #f2ead8 vs ink #2a1c12); color #a8a8a8 dims the sheet to ~65%
    // so it reads as paper in a dim room, not a glowing card.
    const paperMat1 = new THREE.MeshBasicMaterial({ map: paperTex(false), color: "#a8a8a8" });
    const paperMat2 = new THREE.MeshBasicMaterial({ map: paperTex(true), color: "#a8a8a8" });
    this.paper1 = new THREE.Mesh(paperGeo, paperMat1);
    this.paper2 = new THREE.Mesh(paperGeo, paperMat2);
    for (const p of [this.paper1, this.paper2]) {
      p.rotation.x = -Math.PI / 2; p.rotation.z = 0.15;
      p.position.set(PAPER.x, 0.125, PAPER.z);
      p.receiveShadow = true;
      R.add(p);
    }

    // ---- TERRACE LAMP: warm hanging lamp under the terrace roof (night only) ----
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6),
      new THREE.MeshLambertMaterial({ color: "#1a1210" }));
    cord.position.set(-0.8, 2.9, -5.2);
    R.add(cord);
    const shadeCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 12, 1, true),
      new THREE.MeshLambertMaterial({ color: "#2a2018", side: THREE.DoubleSide }));
    shadeCone.position.set(-0.8, 2.68, -5.2);
    R.add(shadeCone);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.7) }));
    bulb.position.set(-0.8, 2.6, -5.2);
    R.add(bulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.8, 1.0, 0.35), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.lampGlow.position.set(-0.8, 2.6, -5.2);
    this.lampGlow.scale.setScalar(1.4);
    this.lampGlow.layers.set(NOINK);
    R.add(this.lampGlow);

    // ---- houses at the road's edge: dark, far, one warm window for depth ----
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
    makeHouse(-14, -20, 0.15, 6, 3.5, 5, "#6a5a44", true); // far left, lit windows
    makeHouse(12, -18, -0.2, 5, 3, 4.5, "#5a4a3a", false);
    makeHouse(18, -10, -0.5, 5.5, 3.2, 4.5, "#4a3a30", false);

    // ---- fireflies ----
    this.fireflies = dust(70, [34, 7, 24], "#a8e06a", 4);
    this.fireflies.pts.position.set(0, 3, -6);
    R.add(this.fireflies.pts);
  }

  /** Dimas expressions per flight + frame (reactions land on the word) */
  private exprDimas(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral"; // peering into the open chest, curious
      case 4: return f < 880 ? "laugh" : "grin"; // laughs, then calls the name playfully
      case 6: return f < 1260 ? "neutral" : "dazed"; // reading, eyes growing heavy
      case 7: return f < 1450 ? "neutral" : "shock"; // the chair moves by itself
      case 8: return "shock"; // its eyes stare at him
      case 9: return "nervous"; // steps back — the doll does not move again
      case 10: return "nervous"; // a sheet of paper on the floor
      case 11: return f < 2500 ? "nervous" : "shock"; // the second line — in his own handwriting
      case 12: return "nervous"; // morning: the chair is empty, the doll is gone
      case 13: return "nervous"; // the attic door is locked... from the inside
      default: return "neutral";
    }
  }

  /** rocking-chair angle per flight + frame: F7 it rocks by itself (slow, steady),
   *  F14 it creaks softly (slower, smaller); everywhere else it is perfectly still.
   *  The chair is a STATIC set piece — the rotation is the whole "movement", no one
   *  pushes it and no one holds it. */
  private chairRock(id: number, f: number): number {
    if (id === 7) return 0.05 * Math.sin((f / FPS) * 1.5);
    if (id === 14) return 0.03 * Math.sin((f / FPS) * 0.9 + 0.6);
    return 0;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
    // ---- light rig (moon fixed in the world at night, golden sun from behind the camera) ----
    const focus0 = this.focusFor(id, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus0) * 1.15 + 7, 12, 95);
    const sunDir = light === "golden" ? SUN_DIR_GOLDEN : MOON_DIR;
    this.moon.position.copy(focus0).addScaledVector(sunDir, 220); this.moon.target.position.copy(focus0);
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
    // ---- fireflies ----
    this.fireflies.update(t, 1920);
    // ---- rocking chair + paper + lamp per flight ----
    const rock = this.chairRock(id, f);
    this.chairGroup.rotation.x = rock;
    // the paper exists ONLY in F10 (line 1) and F11 (both lines) — it is not there
    // before Dimas notices it, and it is gone by morning (F12+)
    this.paper1.visible = id === 10;
    this.paper2.visible = id === 11;
    // terrace lamp: warm at night, off in the morning
    const night = light === "night";
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = night ? 0.5 : 0.06;
    this.lampGlow.visible = true;
    // ---- cast ----
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof DIMAS, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; point?: boolean; fade?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const key = `F|${outfit === JAILANGKUNG ? "jail" : "dim"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, point: !!opts.point, fade: q(opts.fade ?? 0, 20) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // JAILANGKUNG VEIL (Stok 50 Ep 15 — NEW rig, patokan C14/C15, pola leak Ep 8):
          // a small WOODEN doll. The veil covers the WHOLE card — the bodyFront face
          // underneath can never peek out. Flat wood shapes + wood-grain lines, NEVER
          // particles. The visible face is TWO BIG CHARCOAL EYES drawn on the wooden
          // head (C15). Mode "sit" + hideLegs + hideArms is DELIBERATE (pola leak Ep 8):
          // the hidden sit torso is fully covered by the wooden body, and the card
          // sitting at y 0 reads as a SITTING doll (scale 0.45 — a small doll,
          // ~0.67 m tall sitting). It has NO standing legs — two short wooden peg-legs
          // jut forward from its seated body. The lap-arm y (778) is the pocong v2
          // pattern: the checker counts p.line lines containing "778" — exactly the
          // two wooden arms below.
          const LAP_Y = 778;
          // Wooden head: a round carved head, slightly wider than the body.
          // First point (280, 310) is the top of the head — the head-cover poly.
          p.poly([[280, 310], [310, 322], [340, 315], [368, 340], [388, 380], [392, 430], [385, 480], [360, 515], [300, 528], [240, 515], [215, 480], [208, 430], [212, 380], [232, 340], [262, 322]], "#8a5a3c", 4);
          // hair: dark carved tufts on top of the head (jailangkung straw/wood hair)
          p.poly([[250, 330], [275, 300], [300, 318], [325, 298], [350, 330], [335, 348], [300, 340], [265, 348]], "#2a1a10", 3);
          // wood grain on the head + carved brow lines above the eyes
          p.stroke([[240, 380], [280, 372]], 2, "#5a3a22");
          p.stroke([[320, 372], [360, 380]], 2, "#5a3a22");
          p.stroke([[300, 340], [300, 360]], 2, "#5a3a22");
          // FACE (C15): TWO BIG CHARCOAL EYES on the wooden face.
          // BLINK (C16): the doll's eyes blink with the SAME lid signal as the humans.
          // Half-closed: the charcoal eye squashes vertically; fully closed: a dark
          // lid line replaces each eye; catchlight only while open.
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
          // a small carved mouth: a short straight line under the eyes
          p.stroke([[288, 518], [300, 522], [312, 518]], 3, "#3a2418");
          // Wooden body: a short torso below the head, wood-grain lines, joint dots.
          p.poly([[245, 530], [355, 530], [375, 600], [385, 700], [370, 780], [300, 800], [230, 780], [215, 700], [225, 600]], "#8a5a3c", 4);
          p.stroke([[270, 580], [270, 740]], 2, "#5a3a22");
          p.stroke([[330, 580], [330, 740]], 2, "#5a3a22");
          p.dot(245, 560, 6, "#5a3a22"); // shoulder joints (wooden peg joints)
          p.dot(355, 560, 6, "#5a3a22");
          p.dot(230, 700, 5, "#5a3a22"); // elbow joints
          p.dot(370, 700, 5, "#5a3a22");
          // two short wooden peg-legs jutting forward from the seated body
          p.line([[255, 790], [245, 880]], "#6a4526", 20);
          p.line([[345, 790], [355, 880]], "#6a4526", 20);
          p.dot(245, 880, 10, "#5a3a22");
          p.dot(355, 880, 10, "#5a3a22");
          // arms — the doll's ONLY arms, exactly TWO in every flight.
          // Stiff as dry twigs (the story's words) but THICK enough to read as arms
          // (24u, pocong v2 pattern, ends y 778 + hand dots). hideArms: true
          // suppresses bodyFront's thin hanging pair — the "four arms" defect, C14.
          p.line([[215, 600], [235, 700], [262, 778]], "#6a4526", 24);
          p.line([[385, 600], [365, 700], [338, 778]], "#6a4526", 24);
          p.dot(262, 778, 12, "#c9a06a");
          p.dot(338, 778, 12, "#c9a06a");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    // ---- Jailangkung: F3 close-up on the chest, F7 sitting on the rocking chair,
    // F8 close-up staring + blinking, F9 still on the chair, F10/F11 on the chair
    // behind the paper. F1/F2/F4/F5/F6 it is NOT shown yet (F2: Dimas peers into
    // the chest — the doll is found, first SEEN in F3). F12-F14 it is GONE — the
    // chair is empty in the morning, the doll behind the locked attic door. ----
    const showJailangkung = id === 3 || id === 7 || id === 8 || id === 9 || id === 10 || id === 11;
    this.jailangkung.mesh.visible = showJailangkung;
    if (showJailangkung) {
      const sway = 0.03 * Math.sin(t * 1.1); // the wooden doll sways almost imperceptibly
      // on the rocking chair the doll rides the rock: a tiny bob in phase with it (F7 only)
      const ride = id === 7 ? 0.015 * Math.sin(t * 1.5 + 0.5) : 0;
      if (id === 3) {
        place(this.jailangkung, CHEST.x, 0.55 + sway, CHEST.z, JAILANGKUNG, "neutral", 71,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: JAIL_SCALE });
      } else if (id === 8) {
        place(this.jailangkung, CHAIR.x, 0.45 + sway, CHAIR.z, JAILANGKUNG, "neutral", 71,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: JAIL_SCALE * 1.15 });
      } else {
        place(this.jailangkung, CHAIR.x, 0.45 + sway + ride, CHAIR.z, JAILANGKUNG, "neutral", 71,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: JAIL_SCALE });
      }
    }
    // ---- Dimas: F2 at the open chest, F4 laughing + calling, F6 sitting on the bench
    // reading, F7/F9 at the rocking chair, F11 at the paper, F12 morning at the
    // empty chair, F13 at the foot of the attic stairs. F1 has NO Dimas (wide
    // establishing — the house + terrace + empty chair carry the hook). F3/F5/F8/F14
    // have NO Dimas (doll close-up / quiet wide / doll close-up / door close-up). ----
    // F10 removed 2026-12-10: Dimas was placed at (0.2,-3.4) but the F10 camera never
    // included him (out of frame left) — F10 is a paper close-up, Dimas returns in F11.
    const showDimas = id === 2 || id === 4 || id === 6 || id === 7 || id === 9 || id === 11 || id === 12 || id === 13;
    this.dimas.mesh.visible = showDimas;
    if (showDimas) {
      if (id === 2) {
        // at the open chest by the stairs, peering in at what he found
        place(this.dimas, 1.1, 0, -4.6, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.3 });
      } else if (id === 4) {
        // laughing, calling the name three times, slowly
        place(this.dimas, 0.2, 0, -4.2, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 2 });
      } else if (id === 6) {
        // sitting on the bench, book open beside him, eyes growing heavy
        place(this.dimas, BENCH.x, SIT_Y, SIT_Z, DIMAS, this.exprDimas(id, f), 51,
          { mode: "sit", tilt: 2 });
      } else if (id === 7) {
        // stopped in his tracks — the chair moves by itself (x -0.7, not -0.9:
        // v1 put him half out of the left frame edge in the f1400 still)
        place(this.dimas, -0.7, 0, -4.0, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.25 });
      } else if (id === 9) {
        // stepped back one step; the chair has stopped
        place(this.dimas, -1.2, 0, -3.6, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: 0.2 });
      } else if (id === 11) {
        // the second line — in his own handwriting
        place(this.dimas, 0.5, 0, -3.6, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 4 });
      } else if (id === 12) {
        // morning: staring at the EMPTY rocking chair
        place(this.dimas, -0.6, 0, -4.2, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: 2, yawOff: -0.15 });
      } else {
        // F13: at the foot of the stairs, looking up at the locked attic door
        place(this.dimas, 1.3, 0, -5.0, DIMAS, this.exprDimas(id, f), 51,
          { mode: "stand", tilt: -3, yawOff: -0.2 });
      }
    }
    this.pool.flush();
    if (showJailangkung) this.jailangkung.bind();
    if (showDimas) this.dimas.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 2: return this.focus.set(1.3, 1.1, -5.3); // Dimas + the open chest
      case 3: return this.focus.set(1.7, 0.9, -5.4); // the doll on the chest
      case 4: return this.focus.set(0.2, 1.2, -4.4); // Dimas laughing + calling
      case 5: return this.focus.set(-1.2, 1.4, -6); // the quiet terrace
      case 6: return this.focus.set(-1.9, 0.8, -4.3); // Dimas sitting + the book
      case 7: return this.focus.set(-0.3, 1.1, -4.6); // Dimas + the moving chair + the doll
      case 8: return this.focus.set(0.3, 1.1, -4.8); // the doll's charcoal eyes
      case 9: return this.focus.set(-0.45, 1.1, -4.2); // Dimas stepped back + the still doll (v2)
      case 10: return this.focus.set(0.75, 0.7, -4.0); // the paper on the floor (v3: paper fully in frame)
      case 11: return this.focus.set(0.55, 0.85, -4.0); // Dimas + the paper with both lines (v2)
      case 12: return this.focus.set(-0.2, 1.0, -4.7); // morning: the EMPTY chair (v2)
      case 13: return this.focus.set(1.3, 1.3, -6.3); // Dimas + the locked attic door (v2)
      case 14: return this.focus.set(1.0, 1.4, -6.3); // the attic door + the chair below
      default: return this.focus.set(0.5, 2.0, -6);
    }
  }
}
