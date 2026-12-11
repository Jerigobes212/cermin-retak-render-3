// Dunia "Babi Ngepet" (Stok 50 Ep 36): kebun tebu di tepi kampung + gubuk
// kecil atap jerami. Sore golden -> pagi day -> malam bulan terang -> pagi.
// ANTI-DEFECT: TANPA kabut (C1); TANPA prop dipegang (C2 — uang/koin STATIS
// di meja/tanah, tidak dihitung tangan visual; gembok gubuk statis); TANPA
// beam (C3 — cahaya bulan/sore ambient saja). Babi = siluet datar/bentuk
// sederhana (kartu canvas), mata besar + kedip C16; transformasi ke lelaki
// bersarung ANTAR-SHOT (F8->F9 titik sama), bukan morph. Lelaki mata besar
// tepat 2 lengan overlay. Bayangan gelap-halus-sejajar (contact shadow).
import * as THREE from "three";
import { bodyFront, MANDOR, BABINGEPET, Expr } from "./toon";
import { lam } from "./build";
import { ctex, rep, planksHD, grassHD } from "./paint";
import { LIGHTS } from "./lights";
import { TONE, CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile, Light } from "./story";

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
const SIT_Y = 0; // telapak Pak Mandor duduk di tanah
const SIT_Z = -4.0; // kartu duduk di DEPAN tepi bangku (-4,22)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize(); // satu arah cahaya bulan

const skyTex = (light: Light) => ctex("sky36" + light, 512, 512, (g, r) => {
  const stops: Record<Light, [string, string, string]> = {
    night: ["#02060c", "#0a1828", "#1a3247"],
    golden: ["#8a6f8a", "#e8967c", "#ffc47c"],
    day: ["#3373cc", "#6a9fe0", "#b8d0ec"],
  };
  const [top, mid, hor] = stops[light];
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (light === "night") for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
    g.fillRect(r() * 512, r() * 300, 2, 2);
  }
});
const dirtTex = () => ctex("dirt36", 512, 512, (g, r) => {
  g.fillStyle = "#6a5138"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(${40 + r() * 70},${30 + r() * 50},${18 + r() * 30},0.35)`;
    g.fillRect(r() * 512, r() * 512, 3 + r() * 7, 2 + r() * 4);
  }
  for (let i = 0; i < 130; i++) { // kerikil
    g.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 50},${120 + r() * 40},0.8)`;
    g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 3, 0, 7); g.fill();
  }
});
const caneTex = () => ctex("cane36", 128, 512, (g, r) => {
  g.fillStyle = "#8aa04a"; g.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 64) { // ruas tebu
    g.fillStyle = "#c9c98a"; g.fillRect(0, y, 128, 10);
    g.fillStyle = "rgba(60,80,30,0.55)"; g.fillRect(0, y + 10, 128, 5);
  }
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${90 + r() * 60},${120 + r() * 60},40,0.3)`;
    g.fillRect(r() * 128, r() * 512, 3, 14 + r() * 30);
  }
});
const thatchTex = () => ctex("thatch36", 512, 256, (g, r) => {
  g.fillStyle = "#a8843e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(${120 + r() * 90},${90 + r() * 60},30,0.6)`;
    g.lineWidth = 2;
    const x = r() * 512, y = r() * 200;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y + 34 + r() * 30); g.stroke();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private mandor = new Actor(this.root);
  private lelaki = new Actor(this.root);
  private babi = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private skyMat: THREE.MeshBasicMaterial;
  private moonDisc: THREE.Mesh; private sunDisc: THREE.Mesh;
  private paneMat: THREE.MeshBasicMaterial;
  private pileA: THREE.Group; private pileB: THREE.Group;
  private coins: THREE.Group; private prints: THREE.Group;
  private stalks: { g: THREE.Group; lean: number; ph: number }[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#ffe8c8", "#4a3b28", 0.8);
    this.sun = new THREE.DirectionalLight("#ffcf96", 2.2);
    this.sun.castShadow = false;
    R.add(this.hemi, this.sun, this.sun.target);
    this.skyMat = new THREE.MeshBasicMaterial({ map: skyTex("night") });
    this.paneMat = new THREE.MeshBasicMaterial({ color: "#ffd9a0" });

    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D = R) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
    };
    const lamC = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const contact = (x: number, y: number, z: number, rx: number, rz: number, op = 0.34) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ color: "#14100a", transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 1; m.layers.set(NOINK); R.add(m);
    };

    // ---- langit + bulan/matahari (disc kecil, B4) ----
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(46, 20), this.skyMat);
    sky.position.set(0, 6.5, -16); sky.layers.set(NOINK); R.add(sky);
    this.moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32),
      new THREE.MeshBasicMaterial({ color: "#e8f0ff" }));
    this.moonDisc.position.set(3.1, 5.4, -15.8); this.moonDisc.layers.set(NOINK); R.add(this.moonDisc);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32),
      new THREE.MeshBasicMaterial({ color: "#8aa8d8", transparent: true, opacity: 0.18, depthWrite: false }));
    halo.position.set(3.1, 5.4, -15.85); halo.layers.set(NOINK); R.add(halo);
    this.moonDisc.userData.halo = halo;
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32),
      new THREE.MeshBasicMaterial({ color: "#ffcf9e" }));
    this.sunDisc.position.set(-3.4, 4.2, -15.8); this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);

    // ---- tanah: rumput bertekstur + jalan tanah + tanah kosong ----
    const gt = grassHD(); rep(gt, 26, 26);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), lam("grass36", () => ({ map: gt, color: "#3d5c2e" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -6); ground.receiveShadow = true; R.add(ground);
    const dt = dirtTex(); rep(dt, 3, 9);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 13), lam("dirt36m", () => ({ map: dt, color: "#9a7a56" })));
    path.rotation.x = -Math.PI / 2; path.rotation.z = 0.06; path.position.set(0.25, 0.012, -5.5);
    path.receiveShadow = true; R.add(path);
    const bare = new THREE.Mesh(new THREE.CircleGeometry(1, 28), lam("bare36", () => ({ map: dt, color: "#8a6a48" })));
    bare.rotation.x = -Math.PI / 2; bare.position.set(0.45, 0.02, -5.15); bare.scale.set(1.25, 0.95, 1);
    bare.receiveShadow = true; R.add(bare);
    // gundukan tanah terkorek di tepi kebun
    for (const [mx, mz, ms] of [[1.35, -4.55, 0.34], [1.05, -4.35, 0.24], [-0.55, -4.5, 0.26], [0.95, -5.85, 0.28]] as [number, number, number][]) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(ms, 14, 10), lamC("#7a5c3e"));
      mound.position.set(mx, ms * 0.32, mz); mound.scale.y = 0.55; R.add(mound);
      contact(mx, 0.016, mz, ms * 1.25, ms * 0.95, 0.3);
    }

    // ---- rumpun tebu: batang beruas + daun panjang (satu vanishing point) ----
    const caneM = lam("cane36m", () => ({ map: caneTex(), color: "#b8c47a" }));
    const leafM = new THREE.MeshLambertMaterial({ color: "#5d8f3e", emissive: "#16280f" }), leafM2 = new THREE.MeshLambertMaterial({ color: "#6fa34a", emissive: "#1a3012" });
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const stalk = (x: number, z: number, h: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const lean = (rnd() - 0.5) * 0.09;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 8), caneM);
      stem.position.y = h / 2; g.add(stem);
      for (let i = 0; i < 5; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 1.05, 6), i % 2 ? leafM : leafM2);
        const a = (i / 5) * Math.PI * 2 + rnd() * 0.7;
        leaf.position.set(Math.cos(a) * 0.26, h - 0.05 + rnd() * 0.2, Math.sin(a) * 0.26);
        leaf.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
        leaf.scale.z = 0.28; g.add(leaf);
      }
      g.rotation.z = lean; R.add(g);
      this.stalks.push({ g, lean, ph: rnd() * 6.28 });
      contact(x, 0.014, z, 0.17, 0.13, 0.26);
    };
    for (let x = -4.6; x <= 4.6; x += 0.52) stalk(x + (rnd() - 0.5) * 0.2, -7.6 - rnd() * 0.5, 3.1 + rnd() * 0.8);
    for (let x = -5.2; x <= 5.2; x += 0.62) stalk(x + (rnd() - 0.5) * 0.25, -8.9 - rnd() * 0.6, 3.5 + rnd() * 0.9);
    for (let z = -3.1; z >= -7.2; z -= 0.58) {
      stalk(-2.85 - rnd() * 0.5, z, 3.0 + rnd() * 0.8);
      stalk(2.9 + rnd() * 0.5, z - 0.25, 3.0 + rnd() * 0.8);
    }
    stalk(-2.25, -3.3, 3.3); stalk(2.35, -3.5, 3.4); // bingkai foreground
    stalk(-1.78, -4.25, 3.2); stalk(-1.62, -4.4, 3.0); // celah intip F8/F9

    // ---- gubuk kecil: tiang kayu, dinding papan, atap jerami, gembok statis ----
    const G = { x: -1.7, z: -6.3 };
    const woodM = lam("gubuk36", () => ({ map: planksHD(), color: "#d8b088" }));
    const darkWood = lamC("#5d4630");
    box(G.x, 1.05, G.z - 0.75, 2.3, 2.1, 0.1, woodM); // dinding belakang
    box(G.x - 1.12, 1.05, G.z, 0.1, 2.1, 1.6, woodM); // dinding kiri
    box(G.x + 1.12, 1.05, G.z, 0.1, 2.1, 1.6, woodM); // dinding kanan
    box(G.x - 0.72, 1.05, G.z + 0.78, 0.85, 2.1, 0.09, woodM); // depan kiri
    box(G.x + 0.88, 1.05, G.z + 0.78, 0.55, 2.1, 0.09, woodM); // depan kanan
    box(G.x + 0.12, 1.82, G.z + 0.78, 1.05, 0.55, 0.09, woodM); // ambang atas pintu
    const door = box(G.x + 0.12, 0.78, G.z + 0.76, 0.95, 1.55, 0.07, lamC("#6a4c2c"));
    door.castShadow = false;
    box(G.x + 0.12, 1.15, G.z + 0.81, 0.8, 0.07, 0.03, darkWood);
    box(G.x + 0.12, 0.45, G.z + 0.81, 0.8, 0.07, 0.03, darkWood);
    // gembok STATIS di pintu (tidak dipegang siapa pun)
    box(G.x + 0.48, 0.92, G.z + 0.84, 0.15, 0.17, 0.06, lamC("#c9a441"));
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 16, Math.PI), lamC("#6a6f76"));
    shackle.position.set(G.x + 0.48, 1.0, G.z + 0.84); R.add(shackle);
    // jendela kecil hangat (ambient, TANPA beam)
    box(G.x - 0.72, 1.35, G.z + 0.84, 0.5, 0.55, 0.05, darkWood);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.45), this.paneMat);
    pane.position.set(G.x - 0.72, 1.35, G.z + 0.87); pane.layers.set(NOINK); R.add(pane);
    // atap jerami miring dua sisi
    const thatchM = lam("thatch36m", () => ({ map: thatchTex(), color: "#e8c478" }));
    const slab = box(G.x - 0.72, 2.42, G.z, 1.75, 0.09, 2.15, thatchM); slab.rotation.z = 0.42; slab.castShadow = false;
    const roofR = box(G.x + 0.72, 2.42, G.z, 1.75, 0.09, 2.15, thatchM); roofR.rotation.z = -0.42;
    box(G.x, 2.78, G.z, 0.24, 0.14, 2.2, lamC("#8a6a34")); // bubungan
    for (const gz of [G.z + 0.79, G.z - 0.79]) { // segitiga pelana tertutup
      const shape = new THREE.Shape([new THREE.Vector2(-1.15, 2.08), new THREE.Vector2(1.15, 2.08), new THREE.Vector2(0, 2.72)]);
      const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape), woodM);
      gable.position.set(G.x, 0, gz); R.add(gable);
    }
    for (const px of [-1.05, 1.05]) for (const pz of [-0.7, 0.7])
      box(G.x + px, 1.0, G.z + pz, 0.11, 2.0, 0.11, darkWood);
    contact(G.x, 0.015, G.z + 0.3, 1.55, 1.05, 0.38);

    // ---- bangku + meja kecil + uang STATIS (tidak dihitung tangan) ----
    box(-1.5, 0.34, -4.22, 1.15, 0.09, 0.42, woodM);
    for (const lx of [-1.95, -1.05]) box(lx, 0.16, -4.22, 0.09, 0.32, 0.36, darkWood);
    contact(-1.5, 0.015, -4.15, 0.75, 0.4, 0.34);
    box(-0.72, 0.72, -5.25, 0.85, 0.08, 0.6, woodM);
    for (const lx of [-1.05, -0.4]) for (const lz of [-5.45, -5.05])
      box(lx, 0.35, lz, 0.08, 0.7, 0.08, darkWood);
    contact(-0.72, 0.015, -5.25, 0.6, 0.45, 0.34);
    const billM = lamC("#9ac48a"), billM2 = lamC("#e0cc78"), coinM = lamC("#e8c45a");
    const mkPile = (bills: number, coins: number) => {
      const grp = new THREE.Group();
      for (let i = 0; i < bills; i++) {
        const b = box(-0.88 + (i % 3) * 0.17, 0.785 + Math.floor(i / 3) * 0.035, -5.32 + (i % 2) * 0.13,
          0.26, 0.018, 0.14, i % 2 ? billM : billM2, grp);
        b.rotation.y = (i % 3 - 1) * 0.22;
      }
      for (let i = 0; i < coins; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 14), coinM);
        c.position.set(-0.52 + (i % 4) * 0.1, 0.77 + Math.floor(i / 4) * 0.018, -5.12 - (i % 2) * 0.09);
        grp.add(c);
      }
      R.add(grp); return grp;
    };
    this.pileA = mkPile(9, 8);  // sore: uang panen penuh
    this.pileB = mkPile(4, 3);  // pagi: berkurang sepuluh ribu

    // ---- koin berserakan di tanah terkorek (statis) ----
    this.coins = new THREE.Group();
    const coinSpots: [number, number][] = [[1.15, -4.5], [1.35, -4.7], [0.95, -4.42], [1.5, -4.42],
      [0.8, -4.62], [1.25, -4.3], [-0.35, -4.55], [0.15, -4.4], [1.6, -4.62], [0.6, -4.35]];
    for (const [cx, cz] of coinSpots) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 14), coinM);
      c.position.set(cx, 0.035, cz); c.rotation.y = cx * 3; this.coins.add(c);
    }
    R.add(this.coins);

    // ---- jejak: babi (belah dua) berubah jadi manusia (F12 pagi) ----
    this.prints = new THREE.Group();
    const printM = new THREE.MeshBasicMaterial({ color: "#241708", transparent: true, opacity: 0.88, depthWrite: false });
    const flatEll = (x: number, z: number, rx: number, rz: number, rot: number) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 18), printM);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
      m.position.set(x, 0.028, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 2; m.layers.set(NOINK); this.prints.add(m);
    };
    // 4 jejak babi: dua oval kecil berdampingan
    for (let i = 0; i < 4; i++) {
      const x = -0.62 + i * 0.34, z = -4.28 - i * 0.13 + (i % 2) * 0.2;
      flatEll(x - 0.075, z, 0.07, 0.12, 0.5);
      flatEll(x + 0.075, z + 0.04, 0.07, 0.12, 0.5);
    }
    // 4 jejak manusia: telapak panjang + jari
    for (let i = 0; i < 4; i++) {
      const x = 0.78 + i * 0.34, z = -4.72 - i * 0.12 + (i % 2) * 0.24;
      flatEll(x, z, 0.105, 0.23, 0.45);
      for (let toe = 0; toe < 4; toe++)
        flatEll(x + 0.14 + toe * 0.02, z - 0.2 + (toe % 2) * 0.06, 0.04, 0.04, 0);
    }
    R.add(this.prints);

    contact(0.1, 0.017, -4.9, 0.62, 0.42, 0.36);
    contact(0.45, 0.017, -5.15, 0.66, 0.44, 0.36);
    contact(-0.15, 0.017, -5.1, 0.5, 0.36, 0.34);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light];
    const night = light === "night";
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI + 0.25;
    this.sun.color.set(L.sunCol); this.sun.intensity = night ? 1.1 : 2.2;
    this.sun.position.copy(MOON_DIR).multiplyScalar(30).add(new THREE.Vector3(0, 2, -5));
    this.sun.target.position.set(0, 1, -5);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; // C1 TANPA kabut
    scene.background = new THREE.Color(night ? "#0a1828" : light === "golden" ? "#e8967c" : "#6a9fe0");
    this.skyMat.map = skyTex(light);
    this.moonDisc.visible = night;
    (this.moonDisc.userData.halo as THREE.Mesh).visible = night;
    this.sunDisc.visible = light === "golden";
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(light === "golden" ? "#ffab5e" : "#fff3d0");
    this.paneMat.color.set(night ? "#c98a3e" : light === "golden" ? "#ffd9a0" : "#bcd8e8");
    // daun tebu bergesekan: goyang pelan, lebih terasa F4 (angin pelan)
    const swayAmp = id === 4 ? 0.02 : 0.011;
    for (const s of this.stalks) s.g.rotation.z = s.lean + swayAmp * Math.sin(t * 1.1 + s.ph);
    this.pileA.visible = id === 2;
    this.pileB.visible = id === 3;
    this.coins.visible = [1, 9, 12, 13].includes(id);
    this.prints.visible = id === 12;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof MANDOR, expr: Expr, seed: number,
      opts: { mode?: "stroll" | "stand" | "sit"; phase?: number; scale?: number; tilt?: number; yawOff?: number; veil?: boolean; hideArms?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id)); // C16 kedip penuh
      const lightAng = -2.1;
      const key = `F|${outfit === BABINGEPET ? "lelaki36" : "mandor"}|${fkey({ expr, blink, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), tilt: opts.tilt ?? 0, veil: !!opts.veil })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: !!opts.veil, hideArms: true });
        if (opts.veil) {
          // sarung kotak menutup pangkuan sampai tanah; tepat 2 lengan tebal
          // ke pangkuan — tangan TIDAK menghitung koin (koin statis di tanah)
          p.poly([[222, 688], [378, 688], [424, 962], [176, 962]], "#5a3a6a", 4);
          for (let i = 0; i < 5; i++) p.stroke([[205 + i * 48, 700], [192 + i * 54, 955]], 7, "#c9a441");
          for (let i = 0; i < 4; i++) p.stroke([[196 - i * 4, 748 + i * 56], [404 + i * 4, 748 + i * 56]], 7, "#8a4a5a");
          p.line([[232, 568], [202, 668], [252, 778]], "#2e2a3a", 24);
          p.dot(252, 778, 13, "#c99067");
          p.line([[368, 568], [398, 668], [348, 778]], "#2e2a3a", 24);
          p.dot(348, 778, 13, "#c99067");
          p.ell(212, 958, 26, 12, "#c99067", 3);
          p.ell(388, 958, 26, 12, "#c99067", 3);
        } else {
          // Pak Mandor: tepat 2 lengan tebal menggantung — tidak memegang apa pun
          const sleeve = "#5a6a34", handC = "#d9a878";
          if (opts.mode !== "sit") {
            const sw = opts.mode === "stroll" ? Math.sin((opts.phase ?? 0) * Math.PI * 2) * 20 : 0;
            p.line([[276, 712], [262 + sw, 950]], "#3a3428", 27);
            p.line([[324, 712], [338 - sw, 950]], "#3a3428", 27);
            p.ell(262 + sw, 958, 24, 11, "#2a2018", 3);
            p.ell(338 - sw, 958, 24, 11, "#2a2018", 3);
          }
          if (opts.mode === "sit") {
            p.line([[230, 568], [198, 672], [196, 782]], sleeve, 24);
            p.dot(196, 782, 12, handC);
            p.line([[370, 568], [402, 672], [404, 782]], sleeve, 24);
            p.dot(404, 782, 12, handC);
          } else {
            p.line([[224, 447], [188, 555], [182, 652]], sleeve, 24);
            p.dot(182, 652, 12, handC);
            p.line([[376, 447], [412, 555], [418, 652]], sleeve, 24);
            p.dot(418, 652, 12, handC);
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Babi siluet datar/bentuk sederhana: badan hitam, mata besar + kedip.
    const placeBabi = (x: number, y: number, z: number, pose: "front" | "side" | "dig" | "walk", scale: number, phase = 0) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 0.9, z)) / scale;
      const [w, h, k] = tier(d);
      const blink = lidAt(t, 97, blinkForFlight(id));
      const key = `F|babi36|${fkey({ pose, blink, phase: q(phase, 20) })}`;
      this.babi.r = this.pool.req(key, w, h, k, (p) => {
        const body = "#211d26", dark = "#17141c", snout = "#453a44";
        const eye = (cx: number, cy: number, rx: number, ry: number) => {
          if (blink >= 1) { p.stroke([[cx - rx, cy], [cx + rx, cy]], 7, "#e8e2d2"); return; }
          p.ell(cx, cy, rx, ry * (1 - blink * 0.55), "#f4efe2", 3);
          p.dot(cx, cy + 4, rx * 0.48, "#14101a");
          p.dot(cx - rx * 0.3, cy - ry * 0.35, 4.5, "#ffffff");
        };
        if (pose === "front") {
          p.line([[222, 780], [212, 948]], dark, 46); p.line([[378, 780], [388, 948]], dark, 46);
          p.ell(212, 955, 30, 13, "#0f0d13", 3); p.ell(388, 955, 30, 13, "#0f0d13", 3);
          p.ell(300, 660, 178, 205, body, 4);
          p.poly([[188, 372], [222, 268], [272, 348]], dark, 4); // telinga
          p.poly([[412, 372], [378, 268], [328, 348]], dark, 4);
          p.ell(300, 452, 152, 140, body, 4);
          eye(243, 428, 35, 46); eye(357, 428, 35, 46); // dua mata besar
          p.ell(300, 528, 64, 46, snout, 4);
          p.dot(278, 528, 9, "#17141c"); p.dot(322, 528, 9, "#17141c");
          p.arc(468, 620, 34, 44, -80, 190, 9, dark); // ekor keriting
        } else {
          const dig = pose === "dig";
          const headY = dig ? 648 : 545, snoutY = dig ? 712 : 575;
          const step = pose === "walk" ? Math.sin(phase * Math.PI * 2) * 26 : 0;
          p.line([[168, 640], [158 + step, 948]], dark, 44);
          p.line([[248, 650], [252 - step, 948]], dark, 44);
          p.line([[378, 650], [372 - step, 948]], dark, 44);
          p.line([[448, 640], [458 + step, 948]], dark, 44);
          for (const hx of [158 + step, 252 - step, 372 - step, 458 + step]) p.ell(hx, 955, 27, 12, "#0f0d13", 3);
          p.arc(108, 500, 36, 48, 60, 330, 9, dark); // ekor
          p.ell(292, 545, 196, 138, body, 4);
          p.poly([[408, headY - 78], [448, headY - 168], [486, headY - 66]], dark, 4); // telinga
          p.ell(462, headY, 98, 88, body, 4);
          eye(452, headY - 26, 31, 41); // mata besar terlihat dari samping
          p.ell(548, snoutY, 46, 37, snout, 4);
          p.dot(552, snoutY, 8, "#17141c");
          if (dig) { // tanah terkorek beterbangan kecil di moncong
            p.dot(585, 790, 10, "#5d4530"); p.dot(545, 830, 8, "#6a5138"); p.dot(600, 855, 7, "#5d4530");
          }
        }
      });
      this.babi.mesh.visible = true;
      this.babi.mesh.position.set(x, y, z);
      this.babi.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      this.babi.mesh.scale.set(scale, scale, scale);
      this.babi.mesh.castShadow = false;
    };

    const sway = 0.012 * Math.sin(t * 1.4);
    this.mandor.mesh.visible = false;
    this.lelaki.mesh.visible = false;
    this.babi.mesh.visible = false;
    switch (id) {
      case 1: placeBabi(0.1, 0, -4.9, "front", 0.92); break;
      case 2: place(this.mandor, -1.5, SIT_Y, SIT_Z, MANDOR, "neutral", 61, { mode: "sit", yawOff: 0.25 }); break;
      case 3: place(this.mandor, -0.5, sway, -4.95, MANDOR, "shock", 61, { mode: "stand", tilt: -3, yawOff: -0.3 }); break;
      case 4: place(this.mandor, -0.15, sway, -5.1, MANDOR, "nervous", 61, { mode: "stand", yawOff: 0.2 }); break;
      case 5: placeBabi(0.2, Math.abs(Math.sin(t * 2.6)) * 0.03, -5.1, "dig", 0.96, q(t * 2.6, 20)); break;
      case 6: placeBabi(0.1, 0, -4.9, "front", 0.98); break;
      case 7: {
        const u = smooth((f - 1295) / 226);
        placeBabi(0.75 - 0.85 * u, 0, -5.65, "walk", 0.8, (f - 1295) / 30);
        place(this.mandor, -1.02 + 0.58 * u, 0, -4.85, MANDOR, "nervous", 61,
          { mode: "stroll", phase: (f - 1295) / 34, scale: 0.94, yawOff: 0.3 });
        break;
      }
      case 8:
        placeBabi(0.45, 0, -5.2, "side", 0.86);
        place(this.mandor, -0.4, sway, -4.4, MANDOR, "nervous", 61, { mode: "stand", tilt: 4, yawOff: 0.35 });
        break;
      case 9:
        // transformasi ANTAR-SHOT: titik sama dengan babi F8, kini lelaki
        place(this.lelaki, 0.45, -0.42, -5.15, BABINGEPET, "neutral", 97,
          { mode: "sit", scale: 1.25, tilt: 7, veil: true, hideArms: true });
        place(this.mandor, -0.35, sway, -4.45, MANDOR, "shock", 61, { mode: "stand", tilt: 4, yawOff: 0.35 });
        break;
      case 10:
        place(this.lelaki, 0.45, -0.44, -5.15, BABINGEPET, "neutral", 97,
          { mode: "sit", scale: 1.3, tilt: 0, veil: true, hideArms: true });
        break;
      case 11: {
        const u = smooth((f - 2148) / 185);
        place(this.mandor, 0.95 - 2.1 * u, 0, -5.0, MANDOR, "shock", 61,
          { mode: "stroll", phase: (f - 2148) / 17, yawOff: -0.25 });
        break;
      }
      case 12: place(this.mandor, -0.6, sway, -4.85, MANDOR, "nervous", 61, { mode: "stand", tilt: 5, yawOff: 0.3 }); break;
      case 13:
        placeBabi(0.4, 0, -5.15, "front", 0.9);
        place(this.mandor, -0.55, sway, -4.55, MANDOR, "shock", 61, { mode: "stand", scale: 0.96, yawOff: 0.35 });
        break;
    }
    this.pool.flush();
    if (this.mandor.mesh.visible) this.mandor.bind();
    if (this.lelaki.mesh.visible) this.lelaki.bind();
    if (this.babi.mesh.visible) this.babi.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 2: return this.focus.set(-1.3, 1.1, -5.4);
      case 3: return this.focus.set(-0.7, 1.1, -5.4);
      case 12: return this.focus.set(0.1, 0.6, -5.0);
      case 9: case 10: return this.focus.set(0.45, 0.95, -5.15);
      default: return this.focus.set(0.15, 1.0, -5.0);
    }
  }
}
