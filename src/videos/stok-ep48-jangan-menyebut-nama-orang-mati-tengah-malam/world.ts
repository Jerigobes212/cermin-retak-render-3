// Dunia "Jangan Menyebut Nama Orang Mati Tengah Malam" (Stok 50 Ep 48):
// interior masjid tua ujung kampung — karpet saf hijau-teal bergaris saf krem
// satu vanishing point ke mihrab lengkung, mimbar kayu kanan, pilar kayu,
// jendela lengkung kisi + bulan kecil, lampu gantung kuningan hangat, jam
// dinding pukul dua belas, tumpukan sajadah terlipat statis.
// ANTI-DEFECT: TANPA kabut/mist (C1, scene.fog=null); TANPA prop dipegang
// (C2 — sajadah Pak Saman STATIS di saf belakang, tidak pernah dipegang/
// dilipat tangan di layar; sajadah hangat F11 = glow statis berdenyut);
// TANPA beam (C3 — lampu gantung ambient titik + halo kecil saja, berkedip
// SEKALI F4 sesuai narasi). Pocong: wajah terbaca 2 mata besar + tepat
// 2 lengan di pangkuan, duduk statis hormat, kedip C16; berdiri F9-F10
// (kain putih ikut berdiri) hem sampai lantai. Pak Ilyas: peci + jenggot
// putih + sarung kotak, tepat 2 lengan tergantung, kaki terlihat, kedip C16.
// Bayangan gelap-halus-sejajar-menempel (contact shadow, tanpa strip biru).
// Gerak ambient halus SEMUA shot: denyut halo lampu + napas karakter.
import * as THREE from "three";
import { bodyFront, ILYAS48, POCONG, Expr } from "./toon";
import { lam } from "./build";
import { ctex, rep } from "./paint";
import { LIGHTS } from "./lights";
import { TONE, CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, blinkForFlight, BlinkProfile } from "./story";

const q = (v: number, n = 120) => Math.round(v * n) / n;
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
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const SIT_Y = 0; // telapak di tanah (konstanta checker C10)
const SIT_Z = -4.0; // kartu di depan tepi bangku (konstanta checker C10)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize(); // satu arah cahaya

const carpetTex = () => ctex("carpet48", 512, 512, (g, r) => {
  g.fillStyle = "#1e5a4e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(${20 + r() * 40},${80 + r() * 50},${66 + r() * 40},${0.14 + r() * 0.24})`;
    g.fillRect(r() * 512, r() * 512, 3 + r() * 9, 2 + r() * 6);
  }
  // motif belah ketupat karpet saf
  g.strokeStyle = "rgba(216,196,138,0.5)"; g.lineWidth = 3;
  for (let y = 64; y < 512; y += 128) for (let x = 64; x < 512; x += 128) {
    g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.lineTo(x - 34, y); g.closePath(); g.stroke();
    g.fillStyle = "rgba(168,64,54,0.55)";
    g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.closePath(); g.fill();
  }
  g.fillStyle = "rgba(240,230,200,0.85)"; g.fillRect(0, 0, 512, 10); // garis saf
});
const wallTex = () => ctex("wall48", 512, 512, (g, r) => {
  g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${180 + r() * 50},${160 + r() * 44},${120 + r() * 36},${0.10 + r() * 0.2})`;
    g.fillRect(r() * 512, r() * 512, 3 + r() * 10, 2 + r() * 7);
  }
  // pita keramik teal geometris di bagian bawah dinding
  g.fillStyle = "#1e6a62"; g.fillRect(0, 392, 512, 120);
  g.strokeStyle = "rgba(240,230,200,0.75)"; g.lineWidth = 3;
  for (let x = 32; x < 512; x += 64) {
    g.beginPath(); g.moveTo(x, 412); g.lineTo(x + 24, 452); g.lineTo(x, 492); g.lineTo(x - 24, 452); g.closePath(); g.stroke();
  }
  g.fillStyle = "#c9a85a"; g.fillRect(0, 384, 512, 8);
});
const sajadahTex = () => ctex("sajadah48", 256, 384, (g, r) => {
  g.fillStyle = "#7a2432"; g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${110 + r() * 60},${30 + r() * 30},${40 + r() * 30},${0.14 + r() * 0.22})`;
    g.fillRect(r() * 256, r() * 384, 3 + r() * 8, 2 + r() * 6);
  }
  g.strokeStyle = "#d8c48a"; g.lineWidth = 7; g.strokeRect(14, 14, 228, 356);
  g.lineWidth = 3; g.strokeRect(30, 30, 196, 324);
  // lengkung mihrab sajadah (motif geometris, tanpa teks)
  g.beginPath(); g.moveTo(58, 330); g.lineTo(58, 150);
  g.quadraticCurveTo(58, 62, 128, 48); g.quadraticCurveTo(198, 62, 198, 150); g.lineTo(198, 330); g.stroke();
  g.beginPath(); g.moveTo(128, 110); g.lineTo(158, 160); g.lineTo(128, 210); g.lineTo(98, 160); g.closePath(); g.stroke();
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private ilyas = new Actor(this.root);
  private pocong = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private halos: THREE.Mesh[] = []; private bulbs: THREE.Mesh[] = [];
  private winPanes: THREE.Mesh[] = []; private moon: THREE.Mesh;
  private warmGlow: THREE.Mesh; private sajadahFolded: THREE.Group;
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#ffe8c8", "#4a3b28", 0.8);
    this.sun = new THREE.DirectionalLight("#ffcf96", 2.2);
    this.sun.castShadow = false;
    R.add(this.hemi, this.sun, this.sun.target);
    const K = new THREE.Group(); R.add(K);

    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D = K) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
    };
    const lamC = (c: string, e = "#000000") => new THREE.MeshLambertMaterial({ color: c, emissive: e });
    const contact = (x: number, y: number, z: number, rx: number, rz: number, op = 0.34, parent: THREE.Object3D = K) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ color: "#14100a", transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 1; m.layers.set(NOINK); parent.add(m);
    };

    // ---- karpet saf hijau-teal, garis saf krem menuju mihrab (vanishing point) ----
    const ct = carpetTex(); rep(ct, 3, 4);
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 11.5),
      lam("carpet48m", () => ({ map: ct, color: "#cfe0d2" })));
    carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0, -4.6);
    carpet.receiveShadow = true; K.add(carpet);
    for (const rz of [-3.05, -4.45, -5.85, -7.25]) // garis saf tegas antar-baris
      box(0, 0.012, rz, 6.6, 0.024, 0.07, lamC("#e8dcbc"));

    // ---- dinding belakang + mihrab lengkung + dinding samping + balok langit-langit ----
    const wt = wallTex(); rep(wt, 3, 1.4);
    const wallM = lam("wall48m", () => ({ map: wt, color: "#f0e6cc" }));
    box(0, 2.1, -9.1, 8.6, 4.2, 0.25, wallM);
    box(-3.55, 2.1, -4.6, 0.25, 4.2, 9.2, wallM);
    box(3.55, 2.1, -4.6, 0.25, 4.2, 9.2, wallM);
    for (const bz of [-3.2, -5.2, -7.2]) { const slab = box(0, 3.85, bz, 7.4, 0.22, 0.3, lamC("#5d4226")); slab.castShadow = false; }
    // mihrab: ceruk teal gelap + bingkai lengkung krem-emas
    const niche = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5),
      new THREE.MeshBasicMaterial({ color: "#14423e" }));
    niche.position.set(0, 1.45, -8.95); niche.layers.set(NOINK); K.add(niche);
    const archTop = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: "#14423e" }));
    archTop.position.set(0, 2.7, -8.95); archTop.layers.set(NOINK); K.add(archTop);
    const archFrame = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 10, 28, Math.PI), lamC("#c9a85a"));
    archFrame.position.set(0, 2.7, -8.92); K.add(archFrame);
    box(-0.82, 1.45, -8.92, 0.14, 2.5, 0.08, lamC("#c9a85a"));
    box(0.82, 1.45, -8.92, 0.14, 2.5, 0.08, lamC("#c9a85a"));
    box(0, 0.14, -8.8, 2.0, 0.28, 0.5, lamC("#1e6a62")); // undakan mihrab

    // ---- mimbar kayu kanan: tangga + kursi + kanopi kerucut ----
    const woodM = lamC("#7a5230"); const woodD = lamC("#5d3e22");
    for (let i = 0; i < 4; i++) box(2.35, 0.14 + i * 0.27, -7.15 + i * 0.34, 0.85, 0.28 + i * 0.0, 0.36, i % 2 ? woodD : woodM);
    box(2.35, 1.45, -5.95, 0.9, 0.16, 0.8, woodM); // lantai mimbar
    box(2.35, 1.95, -6.32, 0.9, 0.85, 0.1, woodD); // sandaran
    for (const [px, pz] of [[1.98, -6.3], [2.72, -6.3], [1.98, -5.62], [2.72, -5.62]] as [number, number][]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 10), woodD);
      post.position.set(px, 2.28, pz); K.add(post);
    }
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.72, 4), lamC("#1e6a62"));
    canopy.position.set(2.35, 3.38, -5.96); canopy.rotation.y = Math.PI / 4; K.add(canopy);
    box(2.35, 3.0, -5.96, 1.05, 0.1, 1.05, woodM);

    // ---- pilar kayu kiri-kanan ----
    for (const [px, pz] of [[-2.45, -4.4], [2.45, -4.4], [-2.45, -7.0], [2.45, -7.0]] as [number, number][]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.8, 14), woodM);
      pil.position.set(px, 1.9, pz); K.add(pil);
      box(px, 0.22, pz, 0.55, 0.44, 0.55, lamC("#1e6a62"));
      box(px, 3.55, pz, 0.55, 0.3, 0.55, woodD);
      contact(px, 0.015, pz, 0.42, 0.42, 0.3);
    }

    // ---- jendela lengkung kisi di dinding belakang (bulan kecil kiri) ----
    for (const wx of [-2.15, 2.15]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.9),
        new THREE.MeshBasicMaterial({ color: "#16324e" }));
      pane.position.set(wx, 2.25, -8.96); pane.layers.set(NOINK); K.add(pane); this.winPanes.push(pane);
      const paneTop = new THREE.Mesh(new THREE.CircleGeometry(0.525, 22, 0, Math.PI),
        new THREE.MeshBasicMaterial({ color: "#16324e" }));
      paneTop.position.set(wx, 3.2, -8.96); paneTop.layers.set(NOINK); K.add(paneTop); this.winPanes.push(paneTop);
      box(wx - 0.58, 2.25, -8.93, 0.1, 2.0, 0.07, woodD);
      box(wx + 0.58, 2.25, -8.93, 0.1, 2.0, 0.07, woodD);
      box(wx, 1.28, -8.93, 1.26, 0.1, 0.07, woodD);
      box(wx, 2.25, -8.93, 0.06, 1.9, 0.05, woodD); // kisi vertikal
      box(wx, 2.25, -8.93, 1.05, 0.06, 0.05, woodD); // kisi horizontal
      const wf = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 10, 26, Math.PI), woodD);
      wf.position.set(wx, 3.2, -8.93); K.add(wf);
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24),
      new THREE.MeshBasicMaterial({ color: "#f4ecd2" }));
    this.moon.position.set(-2.38, 2.95, -8.94); this.moon.layers.set(NOINK); K.add(this.moon);

    // ---- jam dinding pukul dua belas (jarum statis) ----
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.34, 28),
      new THREE.MeshBasicMaterial({ color: "#f4ecd8" }));
    clockFace.position.set(-1.35, 3.05, -8.94); clockFace.layers.set(NOINK); K.add(clockFace);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 10, 30), woodD);
    clockRim.position.set(-1.35, 3.05, -8.93); K.add(clockRim);
    box(-1.35, 3.18, -8.92, 0.035, 0.26, 0.02, lamC("#241c14")); // jarum menit ke 12
    box(-1.35, 3.14, -8.92, 0.05, 0.18, 0.02, lamC("#241c14")); // jarum jam ke 12

    // ---- lampu gantung kuningan (titik ambient + halo kecil, TANPA beam) ----
    for (const [lx, lz] of [[-1.25, -5.4], [1.25, -5.4], [0, -7.3]] as [number, number][]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 6), lamC("#3a2c1c"));
      cord.position.set(lx, 3.5, lz); K.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.26, 18, 1, true), lamC("#a8842e"));
      shade.position.set(lx, 3.12, lz); K.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#ffd98a" }));
      bulb.position.set(lx, 3.0, lz); bulb.layers.set(NOINK); K.add(bulb); this.bulbs.push(bulb);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24),
        new THREE.MeshBasicMaterial({ color: "#ffca6a", transparent: true, opacity: 0.14, depthWrite: false }));
      halo.position.set(lx, 3.0, lz - 0.05); halo.layers.set(NOINK); K.add(halo); this.halos.push(halo);
    }

    // ---- sajadah Pak Saman STATIS saf belakang + sajadah saf depan ----
    const st = sajadahTex();
    const sajM = lam("sajadah48m", () => ({ map: st, color: "#e8d8c8" }));
    const saj = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 1.18), sajM);
    saj.position.set(0.55, 0.02, -4.08); saj.receiveShadow = true; K.add(saj);
    const saj2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 1.18),
      lamC("#245a6e"));
    saj2.position.set(-0.45, 0.02, -5.55); saj2.receiveShadow = true; K.add(saj2);
    box(-0.45, 0.045, -5.55, 0.62, 0.012, 1.0, lamC("#d8c48a"));
    // glow hangat sajadah (F11 saja, statis berdenyut — sajadah tidak dipegang)
    this.warmGlow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26),
      new THREE.MeshBasicMaterial({ color: "#ffb45e", transparent: true, opacity: 0.0, depthWrite: false }));
    this.warmGlow.rotation.x = -Math.PI / 2; this.warmGlow.position.set(0.55, 0.055, -4.08);
    this.warmGlow.scale.set(0.85, 1.25, 1); this.warmGlow.renderOrder = 2;
    this.warmGlow.layers.set(NOINK); K.add(this.warmGlow);
    // sajadah terlipat rapi (F11: terlipat di tempatnya — tumpukan statis di atas sajadah)
    this.sajadahFolded = new THREE.Group(); this.sajadahFolded.position.set(0.55, 0, -4.08); K.add(this.sajadahFolded);
    const fold1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.72), sajM);
    fold1.position.y = 0.085; this.sajadahFolded.add(fold1);
    const fold2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.62), lamC("#8a2e3e"));
    fold2.position.y = 0.165; this.sajadahFolded.add(fold2);

    // ---- tumpukan sajadah terlipat statis kiri + rak buku abstrak (tanpa teks) ----
    const stackCols = ["#7a2432", "#245a6e", "#1e6a62", "#a8842e"];
    stackCols.forEach((c, i) => box(-2.0, 0.09 + i * 0.13, -4.15, 0.72, 0.12, 0.55, lamC(c)));
    contact(-2.0, 0.015, -4.15, 0.5, 0.4, 0.3);
    box(-2.95, 0.75, -6.4, 0.5, 1.5, 0.32, woodD);
    for (let shelf = 0; shelf < 3; shelf++) {
      box(-2.95, 0.32 + shelf * 0.46, -6.22, 0.44, 0.05, 0.05, woodM);
      for (let bk = 0; bk < 4; bk++)
        box(-3.1 + bk * 0.1, 0.5 + shelf * 0.46, -6.24, 0.07, 0.3, 0.04,
          lamC(["#7a2432", "#1e6a62", "#a8842e", "#245a6e"][(bk + shelf) % 4]));
    }
    // contact shadow posisi utama karakter (gelap-halus-sejajar-menempel)
    contact(0.55, 0.014, -4.05, 0.52, 0.42, 0.36);
    contact(-0.55, 0.014, -4.35, 0.46, 0.36, 0.32);
    contact(0.55, 0.014, -5.35, 0.46, 0.36, 0.3);
    void SIT_Y; void SIT_Z;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light];
    const night = light === "night";
    // lampu berkedip SEKALI F4 (narasi ~26,0-28,0 dtk) + udara lebih dingin
    const flick = id === 4 ? Math.exp(-Math.pow(f - 812, 2) / (2 * 7 * 7)) : 0;
    const pulse = 0.86 + 0.14 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1); // ambient anti-freeze
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = (L.hemiI + (night ? 1.5 : 0.55)) * (1 - 0.45 * flick) * (0.985 + 0.015 * Math.sin(t * 1.9));
    this.sun.color.set(night ? "#d6e4ff" : L.sunCol);
    this.sun.intensity = (night ? 1.95 : 2.3) * (1 - 0.4 * flick);
    this.sun.position.copy(MOON_DIR).multiplyScalar(30).add(new THREE.Vector3(0, 2, -5));
    this.sun.target.position.set(0, 1, -5);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; // C1 TANPA kabut/mist
    scene.background = new THREE.Color(night ? "#0d2036" : light === "golden" ? "#e8a878" : "#a8cce8");
    this.moon.visible = night;
    for (const p of this.winPanes)
      (p.material as THREE.MeshBasicMaterial).color.set(night ? "#16324e" : light === "golden" ? "#e8b478" : "#bcd8ee");
    for (const b of this.bulbs)
      (b.material as THREE.MeshBasicMaterial).color.set(night ? (flick > 0.5 ? "#8a7a5a" : "#ffd98a") : "#e8dcc0");
    for (const h of this.halos) {
      (h.material as THREE.MeshBasicMaterial).opacity = (night ? 0.15 : 0.05) * pulse * (1 - 0.85 * flick);
      h.visible = true;
    }
    // sajadah terlipat + hangat hanya F11 pagi; selain itu sajadah terbentang statis
    this.sajadahFolded.visible = id === 11;
    (this.warmGlow.material as THREE.MeshBasicMaterial).opacity =
      id === 11 ? 0.30 + 0.10 * Math.sin(t * 2.6) : 0;

    const placeIlyas = (x: number, y: number, z: number, expr: Expr, seed: number,
      opts: { scale?: number; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id)); // C16 kedip penuh
      const key = `F|ilyas48|${fkey({ expr, blink, seed, tilt: opts.tilt ?? 0 })}`;
      this.ilyas.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, ILYAS48, { mode: "stand", phase: 0, expr, blink, bigEyes: true, light: -2.1, seed, tilt: opts.tilt ?? 0, hideArms: true });
        const sleeve = "#e2d2ac", handC = "#c99067";
        p.line([[276, 712], [262, 950]], "#3a4a3a", 36);
        p.line([[324, 712], [338, 950]], "#3a4a3a", 36);
        p.ell(262, 958, 28, 13, "#2a2018", 3);
        p.ell(338, 958, 28, 13, "#2a2018", 3);
        // tepat 2 lengan tebal tergantung diam — tidak memegang sajadah apa pun (C2/C14)
        p.line([[224, 447], [188, 565], [184, 668]], sleeve, 24);
        p.dot(184, 668, 12, handC);
        p.line([[376, 447], [412, 565], [416, 668]], sleeve, 24);
        p.dot(416, 668, 12, handC);
        // sarung kotak hijau statis di pinggang
        p.poly([[238, 640], [362, 640], [372, 742], [228, 742]], "#2e5a44", 3);
        p.stroke([[268, 642], [264, 740]], 5, "#d8c49a");
        p.stroke([[332, 642], [336, 740]], 5, "#d8c49a");
        p.stroke([[232, 692], [368, 692]], 5, "#d8c49a");
        // peci hitam + jenggot putih marbot tua (di atas kepala bodyFront)
        p.poly([[230, 332], [240, 264], [300, 246], [360, 264], [370, 332], [300, 346]], "#1c1c22", 3.5);
        p.poly([[262, 488], [338, 488], [328, 552], [300, 572], [272, 552]], "#d8d0ba", 3);
        p.stroke([[300, 500], [300, 556]], 4, "#b8b09a");
      });
      this.ilyas.mesh.visible = true;
      this.ilyas.mesh.position.set(x, y, z);
      this.ilyas.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      this.ilyas.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      this.ilyas.mesh.castShadow = false;
    };

    // Pocong saf belakang: veil kafan pola Ep40 — wajah terbaca DUA MATA BESAR
    // + tepat 2 lengan di pangkuan (hideArms/hideLegs, satu lapis), simpul di
    // atas kepala, hem terlipat (duduk) / hem sampai lantai (berdiri F9-F10).
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof POCONG,
      opts: { mode?: "sit" | "stand"; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; scale?: number } = {}) => {
      const standing = opts.mode === "stand";
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, 61, blinkForFlight(id)); // C16 hantu ikut kedip
      const key = `F|poc48|${fkey({ blink, standing })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "sit", phase: 0, expr: "neutral", blink, bigEyes: true, light: -2.1, seed: 61, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
        const dy = standing ? -92 : 0; // kepala mode stand lebih tinggi: veil naik menutupinya (anti kepala ganda)
        p.poly([[205, 380 + dy], [240, 342 + dy], [300, 332 + dy], [360, 342 + dy], [395, 380 + dy], [408, 450 + dy], [398, 530 + dy], [370, 585 + dy], [300, 598 + dy], [230, 585 + dy], [202, 530 + dy], [192, 450 + dy]], "#f2ede0", 4);
        p.ell(300, 318 + dy, 40, 24, "#f2ede0", 3.5);
        p.ell(300, 292 + dy, 14, 18, "#f2ede0", 3);
        p.line([[300, 304 + dy], [300, 338 + dy]], "#d8d0ba", 4);
        p.line([[258, 370 + dy], [252, 550 + dy]], "#cfc7b0", 3, false);
        p.line([[342, 370 + dy], [348, 550 + dy]], "#cfc7b0", 3, false);
        p.line([[228, 390 + dy], [222, 540 + dy]], "#cfc7b0", 2.5, false);
        p.line([[372, 390 + dy], [378, 540 + dy]], "#cfc7b0", 2.5, false);
        p.line([[240, 410 + dy], [236, 530 + dy]], "#f7f3e8", 6, false);
        if (blink >= 1) {
          p.stroke([[238, 452 + dy], [278, 452 + dy]], 5, "#221627");
          p.stroke([[322, 452 + dy], [362, 452 + dy]], 5, "#221627");
        } else {
          const eyeRy = 27 * (1 - blink);
          p.ell(258, 452 + dy, 22, eyeRy, "#221627", 2.5);
          p.ell(342, 452 + dy, 22, eyeRy, "#221627", 2.5);
          p.dot(251, 443 + dy, 3, "#ffffff");
          p.dot(335, 443 + dy, 3, "#ffffff");
        }
        p.band([[215, 590 + dy], [385, 590 + dy]], "#8a6a42", 13, 1.5);
        if (standing) {
          // hem kafan panjang sampai lantai (berdiri salat), lengan terlipat di depan
          p.poly([[228, 752], [372, 752], [396, 968], [204, 968]], "#f2ede0", 4);
          p.band([[212, 940], [388, 940]], "#ddd5c0", 10, 1.5);
          p.poly([[222, 500], [378, 500], [372, 752], [228, 752]], "#f2ede0", 3);
          p.line([[300, 505], [300, 748]], "#cfc7b0", 3, false);
          p.line([[224, 520], [230, 650], [262, 740]], "#efe9da", 24);
          p.line([[376, 520], [370, 650], [338, 740]], "#efe9da", 24);
          p.dot(262, 740, 12, "#efe9da");
          p.dot(338, 740, 12, "#efe9da");
        } else {
          // hem terlipat di atas sajadah (duduk hormat, BUKAN kaki)
          p.poly([[228, 752], [372, 752], [408, 862], [192, 862]], "#f2ede0", 4);
          p.band([[205, 842], [395, 842]], "#ddd5c0", 10, 1.5);
          p.line([[300, 595], [300, 752]], "#f2ede0", 16, false);
          p.line([[300, 620], [300, 748]], "#cfc7b0", 3, false);
          // tepat 2 lengan tebal diam di pangkuan
          p.line([[224, 610], [222, 700], [252, 778]], "#efe9da", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#efe9da", 24);
          p.dot(252, 778, 12, "#efe9da");
          p.dot(348, 778, 12, "#efe9da");
        }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    const breathe = 0.008 * Math.sin(t * 1.6); // napas ambient anti-freeze
    const sway = 0.010 * Math.sin(t * 0.9); // kafan bernapas sangat halus, tetap statis hormat
    this.ilyas.mesh.visible = false;
    this.pocong.mesh.visible = false;
    const showPocong = id === 1 || id === 5 || id === 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 12;
    switch (id) {
      case 1: place(this.pocong, 0.55, -0.20 + sway, -4.05, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 }); break; // hook saf belakang terisi satu
      case 2: placeIlyas(-0.45, breathe, -4.55, "neutral", 73, { scale: 0.98, yawOff: 0.2 }); break; // marbot merapikan saf kosong
      case 3: placeIlyas(-0.52, breathe, -4.3, "nervous", 73, { scale: 0.98, yawOff: 0.35 }); break; // pukul 12, sajadah Saman kosong di kanan
      case 4: placeIlyas(-0.2, breathe, -4.2, "nervous", 73, { scale: 1.0, yawOff: 0.15 }); break; // menyebut nama, lampu berkedip
      case 5: placeIlyas(-0.72, breathe, -3.9, "shock", 73, { scale: 0.96, yawOff: 0.45 });
        place(this.pocong, 0.6, -0.20 + sway, -4.1, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.98 }); break; // menoleh: pocong duduk
      case 6: place(this.pocong, 0.6, -0.20 + sway, -4.1, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.02 }); break; // close mata + lengan
      case 7: placeIlyas(-0.68 + 0.012 * Math.sin(t * 9), breathe, -4.0, "shock", 73, { scale: 0.96, yawOff: 0.3 });
        place(this.pocong, 0.65, -0.20 + sway, -4.2, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.98 }); break; // gemetar, tidak berlari
      case 8: placeIlyas(-0.55, breathe, -3.85, "nervous", 73, { scale: 1.0, yawOff: 0.25 });
        place(this.pocong, 0.78, -0.20 + sway, -5.25, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.92 }); break; // pocong menunggu di belakang
      case 9: placeIlyas(-0.45, breathe, -4.6, "neutral", 73, { scale: 0.98 });
        place(this.pocong, 0.6, sway, -5.4, POCONG, { mode: "stand", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.95 }); break; // iqamah, kain putih ikut berdiri
      case 10: placeIlyas(-0.55, breathe, -4.85, "neutral", 73, { scale: 0.98 });
        place(this.pocong, 0.55, sway, -4.85, POCONG, { mode: "stand", shroudVeil: true, hideLegs: true, hideArms: true, scale: 0.98 }); break; // salat subuh bersama sunyi
      case 11: placeIlyas(-0.55, breathe, -3.95, "shock", 73, { scale: 0.96, yawOff: 0.4 }); break; // saf kosong, sajadah terlipat hangat
      case 12: placeIlyas(-0.62, breathe, -3.85, "shock", 73, { scale: 0.96, yawOff: 0.35 });
        place(this.pocong, 0.5, -0.20 + sway, -4.05, POCONG, { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, scale: 1.0 }); break; // seseorang menyebut namanya
    }
    if (!showPocong) this.pocong.mesh.visible = false;
    this.pool.flush();
    if (this.ilyas.mesh.visible) this.ilyas.bind();
    if (this.pocong.mesh.visible) this.pocong.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 1: case 6: return this.focus.set(0.58, 0.95, -4.08);
      case 4: return this.focus.set(-0.2, 1.15, -4.2);
      case 9: case 10: return this.focus.set(0.05, 1.1, -4.9);
      case 11: return this.focus.set(0.1, 0.8, -4.1);
      default: return this.focus.set(0, 1.05, -4.5);
    }
  }
}
