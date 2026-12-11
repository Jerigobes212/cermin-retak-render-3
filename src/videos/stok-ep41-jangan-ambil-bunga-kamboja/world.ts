// Dunia "Jangan Ambil Bunga Kamboja" (Stok 50 Ep 41): kebun karet sebelum
// subuh + pohon kamboja tua di tepi kebun. Subuh gelap -> fajar golden ->
// subuh gelap -> pagi day.
// ANTI-DEFECT: TANPA kabut (C1); TANPA prop dipegang (C2 — bunga STATIS di
// pohon lalu di atas bantal, alat sadap + mangkuk getah STATIS, tidak ada
// tangan yang memegang/memetic visual); TANPA beam (C3 — cahaya bulan/fajar/
// pagi ambient saja). Kuntilanak: gaun putih, rambut panjang, 2 mata besar
// gelap (C15), tepat 2 lengan tebal overlay (C14, hideArms), kedip C16.
// Istri hanya di narasi — F11 close-up bantal + bunga, tanpa karakter istri.
// Bayangan gelap-halus-sejajar (contact shadow).
import * as THREE from "three";
import { bodyFront, SADAP, KUNTILANAK, Expr } from "./toon";
import { lam } from "./build";
import { ctex, rep, grassHD } from "./paint";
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
const SIT_Y = 0; // telapak Pak Sadap duduk di tanah
const SIT_Z = -4.0; // kartu duduk di DEPAN batang rebah (-4,22)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize(); // satu arah cahaya bulan
const KAMBOJA = { x: 0.95, z: -5.7 }; // pohon kamboja tua di tepi kebun
const GHOST_SPOT = { x: 0.78, z: -5.08 }; // di bawah pohon kamboja

const skyTex = (light: Light) => ctex("sky41" + light, 512, 512, (g, r) => {
  const stops: Record<Light, [string, string, string]> = {
    night: ["#02060c", "#0a1828", "#1a3247"],
    golden: ["#7a6a8e", "#e8967c", "#ffc47c"],
    day: ["#3373cc", "#6a9fe0", "#c8dcf0"],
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
const dirtTex = () => ctex("dirt41", 512, 512, (g, r) => {
  g.fillStyle = "#5d4832"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(${36 + r() * 64},${26 + r() * 46},${16 + r() * 28},0.35)`;
    g.fillRect(r() * 512, r() * 512, 3 + r() * 7, 2 + r() * 4);
  }
  for (let i = 0; i < 110; i++) {
    g.fillStyle = `rgba(${140 + r() * 55},${130 + r() * 45},${110 + r() * 36},0.75)`;
    g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 3, 0, 7); g.fill();
  }
});
const barkTex = () => ctex("bark41", 256, 512, (g, r) => {
  g.fillStyle = "#6a5a48"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 90; i++) { // serat kulit batang vertikal
    g.strokeStyle = `rgba(${40 + r() * 50},${32 + r() * 40},${22 + r() * 26},0.55)`;
    g.lineWidth = 2 + r() * 4;
    const x = r() * 256;
    g.beginPath(); g.moveTo(x, -10); g.lineTo(x + (r() - 0.5) * 26, 522); g.stroke();
  }
  for (let i = 0; i < 46; i++) { // lumut/bercak terang
    g.fillStyle = `rgba(${150 + r() * 50},${148 + r() * 44},${120 + r() * 34},0.35)`;
    g.beginPath(); g.ellipse(r() * 256, r() * 512, 6 + r() * 16, 14 + r() * 30, 0, 0, 7); g.fill();
  }
});
const plasterTex = () => ctex("plaster41", 512, 512, (g, r) => {
  g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${190 + r() * 50},${172 + r() * 44},${138 + r() * 36},0.30)`;
    g.fillRect(r() * 512, r() * 512, 4 + r() * 12, 3 + r() * 7);
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private sadap = new Actor(this.root);
  private kuntilanak = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private skyMat: THREE.MeshBasicMaterial;
  private moonDisc: THREE.Mesh; private sunDisc: THREE.Mesh;
  private kebun = new THREE.Group();
  private bantalSet = new THREE.Group();
  private newFlower: THREE.Group;
  private heroFlower: THREE.Group;
  private canopies: { g: THREE.Group; lean: number; ph: number }[] = [];
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#ffe8c8", "#4a3b28", 0.8);
    this.sun = new THREE.DirectionalLight("#ffcf96", 2.2);
    this.sun.castShadow = false;
    R.add(this.hemi, this.sun, this.sun.target);
    this.skyMat = new THREE.MeshBasicMaterial({ map: skyTex("night") });
    R.add(this.kebun, this.bantalSet);
    const K = this.kebun;

    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D = K) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
    };
    const lamC = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const contact = (x: number, y: number, z: number, rx: number, rz: number, op = 0.34, parent: THREE.Object3D = K) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ color: "#14100a", transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 1; m.layers.set(NOINK); parent.add(m);
    };

    // ---- langit + bulan/matahari (disc kecil, B4) ----
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(46, 20), this.skyMat);
    sky.position.set(0, 6.5, -16); sky.layers.set(NOINK); R.add(sky);
    this.moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32),
      new THREE.MeshBasicMaterial({ color: "#e8f0ff" }));
    this.moonDisc.position.set(-3.2, 5.6, -15.8); this.moonDisc.layers.set(NOINK); R.add(this.moonDisc);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32),
      new THREE.MeshBasicMaterial({ color: "#8aa8d8", transparent: true, opacity: 0.16, depthWrite: false }));
    halo.position.set(-3.2, 5.6, -15.85); halo.layers.set(NOINK); R.add(halo);
    this.moonDisc.userData.halo = halo;
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32),
      new THREE.MeshBasicMaterial({ color: "#ffcf9e" }));
    this.sunDisc.position.set(3.4, 3.6, -15.8); this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);

    // ---- tanah kebun: rumput bertekstur + jalan tanah menyempit (vanishing) ----
    const gt = grassHD(); rep(gt, 26, 26);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), lam("grass41", () => ({ map: gt, color: "#38522c" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -6); ground.receiveShadow = true; K.add(ground);
    const dt = dirtTex(); rep(dt, 3, 9);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 13), lam("dirt41m", () => ({ map: dt, color: "#947452" })));
    path.rotation.x = -Math.PI / 2; path.rotation.z = -0.05; path.position.set(-0.15, 0.012, -5.5);
    path.receiveShadow = true; K.add(path);
    // gundukan makam tua di bawah pohon kamboja + batu penanda
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), lam("mound41", () => ({ map: dt, color: "#7d6244" })));
    mound.position.set(KAMBOJA.x + 0.55, 0.05, KAMBOJA.z + 0.35); mound.scale.set(1.25, 0.42, 0.8); K.add(mound);
    box(KAMBOJA.x + 1.18, 0.3, KAMBOJA.z + 0.3, 0.3, 0.6, 0.12, lamC("#8a8d90"));
    contact(KAMBOJA.x + 0.55, 0.016, KAMBOJA.z + 0.35, 0.95, 0.62, 0.36);

    // ---- bunga kamboja STATIS: 5 kelopak putih + tengah kuning ----
    const petalM = new THREE.MeshBasicMaterial({ color: "#f3ead8" });
    const petalM2 = new THREE.MeshBasicMaterial({ color: "#e6cfe0" });
    const centreM = new THREE.MeshBasicMaterial({ color: "#ffc93e" });
    const flower = (x: number, y: number, z: number, s: number, parent: THREE.Object3D = K, bright = false) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const pm = bright ? new THREE.MeshBasicMaterial({ color: "#fffdf4" }) : petalM;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.5;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.055 * s, 12, 10), i % 2 && !bright ? petalM2 : pm);
        p.position.set(Math.cos(a) * 0.062 * s, Math.sin(a) * 0.062 * s, 0);
        p.scale.set(1.25, 0.78, 0.42); p.rotation.z = a; g.add(p);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.03 * s, 12, 10), centreM);
      c.position.z = 0.02 * s; c.scale.z = 0.6; g.add(c);
      parent.add(g); return g;
    };

    // ---- deretan batang karet: lurus, rapat, satu vanishing point ----
    const barkM = lam("bark41m", () => ({ map: barkTex(), color: "#d0bda2", emissive: "#241a12" }));
    const leafM = new THREE.MeshLambertMaterial({ color: "#2e5226", emissive: "#0e1e0a" });
    const leafM2 = new THREE.MeshLambertMaterial({ color: "#3a6330", emissive: "#12240e" });
    let seed = 41;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const rubber = (x: number, z: number, h: number, tapped = false) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, h, 10), barkM);
      trunk.position.y = h / 2; g.add(trunk);
      const canopy = new THREE.Group(); canopy.position.y = h;
      for (let i = 0; i < 4; i++) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(0.72 - i * 0.1, 12, 10), i % 2 ? leafM : leafM2);
        blob.position.set((rnd() - 0.5) * 0.9, 0.25 + i * 0.3, (rnd() - 0.5) * 0.7);
        blob.scale.y = 0.72; canopy.add(blob);
      }
      g.add(canopy);
      const lean = (rnd() - 0.5) * 0.03;
      g.rotation.z = lean; K.add(g);
      this.canopies.push({ g: canopy, lean, ph: rnd() * 6.28 });
      contact(x, 0.014, z, 0.34, 0.26, 0.3);
      if (tapped) {
        // alur sadap miring + corong + mangkuk getah — semua STATIS di batang
        const cut = box(x + 0.02, 1.32, z + 0.17, 0.3, 0.07, 0.03, lamC("#e8dcc0"));
        cut.rotation.z = -0.6;
        const cut2 = box(x + 0.02, 1.12, z + 0.175, 0.3, 0.05, 0.03, lamC("#d8c8a8"));
        cut2.rotation.z = -0.6;
        box(x + 0.13, 0.98, z + 0.19, 0.05, 0.14, 0.05, lamC("#6a6f76")); // corong
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.16, 14), lamC("#3a3f46"));
        cup.position.set(x + 0.14, 0.8, z + 0.24); K.add(cup);
        const latex = new THREE.Mesh(new THREE.CircleGeometry(0.105, 14),
          new THREE.MeshBasicMaterial({ color: "#f2ecd8" }));
        latex.rotation.x = -Math.PI / 2; latex.position.set(x + 0.14, 0.875, z + 0.24); latex.layers.set(NOINK); K.add(latex);
        // alat sadap (pisau) TERGELETAK diam di tanah samping batang — tidak dipegang
        const tool = box(x + 0.42, 0.035, z + 0.42, 0.34, 0.035, 0.07, lamC("#9aa0a8"));
        tool.rotation.y = 0.7;
        const grip = box(x + 0.56, 0.04, z + 0.53, 0.16, 0.05, 0.08, lamC("#5d4630"));
        grip.rotation.y = 0.7;
        contact(x + 0.45, 0.015, z + 0.45, 0.3, 0.2, 0.3);
      }
      return g;
    };
    for (let x = -4.8; x <= 4.8; x += 1.15) rubber(x + (rnd() - 0.5) * 0.24, -8.2 - rnd() * 0.5, 3.6 + rnd() * 0.7);
    for (let x = -5.4; x <= 5.4; x += 1.35) rubber(x + (rnd() - 0.5) * 0.3, -10.2 - rnd() * 0.7, 4.0 + rnd() * 0.8);
    for (let z = -3.4; z >= -7.4; z -= 1.25) {
      rubber(-2.75 - rnd() * 0.4, z, 3.5 + rnd() * 0.6);
      rubber(2.95 + rnd() * 0.4, z - 0.5, 3.5 + rnd() * 0.6);
    }
    rubber(-1.15, -5.55, 3.7, true); // batang sadapan Pak Sadap (alat + mangkuk statis)
    rubber(-2.05, -4.6, 3.4);
    rubber(2.2, -4.35, 3.55); // bingkai foreground kanan

    // ---- pohon kamboja tua: batang tebal bengkok, cabang menyebar, bunga statis ----
    const kamM = lam("kam41", () => ({ map: barkTex(), color: "#c4b298", emissive: "#201812" }));
    const kamLeaf = new THREE.MeshLambertMaterial({ color: "#3d6a34", emissive: "#14280f" });
    const trunkPts: [number, number, number, number][] = [
      [KAMBOJA.x, 0.45, KAMBOJA.z, 0.34], [KAMBOJA.x - 0.08, 1.15, KAMBOJA.z, 0.28],
      [KAMBOJA.x - 0.2, 1.8, KAMBOJA.z + 0.05, 0.22],
    ];
    for (const [tx, ty, tz, tr] of trunkPts) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.88, tr, 0.85, 12), kamM);
      seg.position.set(tx, ty, tz); seg.rotation.z = 0.14; K.add(seg);
    }
    for (const [rx, rz] of [[-0.42, 0.18], [0.4, 0.22], [-0.1, 0.48], [0.28, -0.3]] as [number, number][]) {
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 0.85, 8), kamM);
      root.position.set(KAMBOJA.x + rx, 0.13, KAMBOJA.z + rz * 0.55);
      root.rotation.set(rz * 1.1, 0, -rx * 1.1); K.add(root);
    }
    contact(KAMBOJA.x, 0.015, KAMBOJA.z + 0.2, 0.85, 0.6, 0.4);
    const branches: [number, number, number, number, number][] = [
      // x, y, z, panjang, rotZ
      [KAMBOJA.x - 0.75, 2.45, KAMBOJA.z + 0.1, 1.5, 0.95],
      [KAMBOJA.x + 0.55, 2.6, KAMBOJA.z, 1.4, -0.85],
      [KAMBOJA.x - 0.25, 2.95, KAMBOJA.z - 0.15, 1.25, 0.35],
      [KAMBOJA.x + 0.3, 2.2, KAMBOJA.z + 0.4, 1.1, -1.15],
    ];
    for (const [bx, by, bz, bl, brz] of branches) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, bl, 9), kamM);
      br.position.set(bx, by, bz); br.rotation.z = brz; K.add(br);
      for (let i = 0; i < 3; i++) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.07, 12, 10), kamLeaf);
        blob.position.set(bx + Math.sin(brz) * -bl * 0.42 + (rnd() - 0.5) * 0.5,
          by + Math.cos(brz) * bl * 0.42 + (rnd() - 0.5) * 0.3, bz + (rnd() - 0.5) * 0.4);
        blob.scale.y = 0.7; K.add(blob);
      }
    }
    // bunga-bunga statis di cabang (tidak dipegang siapa pun)
    flower(KAMBOJA.x - 1.28, 2.95, KAMBOJA.z + 0.35, 1.15);
    flower(KAMBOJA.x - 0.95, 3.25, KAMBOJA.z + 0.2, 0.95);
    flower(KAMBOJA.x + 1.05, 3.05, KAMBOJA.z + 0.3, 1.05);
    flower(KAMBOJA.x + 0.55, 3.4, KAMBOJA.z + 0.15, 0.9);
    flower(KAMBOJA.x - 0.45, 3.5, KAMBOJA.z + 0.25, 1.0);
    flower(KAMBOJA.x + 0.78, 2.5, KAMBOJA.z + 0.65, 0.95);
    // bunga utama (hook): rendah, besar, statis di ujung cabang dekat kamera
    this.heroFlower = flower(KAMBOJA.x - 0.62, 2.08, KAMBOJA.z + 0.72, 1.9);
    // bunga BARU mekar (F12 pagi): lebih terang + kuncup di sampingnya
    this.newFlower = new THREE.Group(); K.add(this.newFlower);
    flower(KAMBOJA.x - 0.62, 2.08, KAMBOJA.z + 0.74, 2.15, this.newFlower, true);
    flower(KAMBOJA.x - 0.3, 2.3, KAMBOJA.z + 0.66, 1.0, this.newFlower, true);
    // bunga jatuh dibiarkan membusuk di tanah (statis, F3 larangan)
    for (const [fx, fz, fs] of [[0.35, -4.7, 1.0], [1.5, -4.85, 0.9], [0.7, -4.45, 0.85], [1.85, -5.2, 0.95]] as [number, number, number][]) {
      const fg = flower(fx, 0.045, fz, fs);
      fg.rotation.x = -Math.PI / 2.4;
      contact(fx, 0.014, fz, 0.17, 0.13, 0.28);
    }
    // batang kayu rebah untuk duduk istirahat (F6)
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 1.5, 12), kamM);
    slab.rotation.z = Math.PI / 2; slab.position.set(-0.55, 0.18, -4.22);
    slab.castShadow = false; K.add(slab); // batang rebah duduk, tanpa bayangan slab
    contact(-0.55, 0.015, -4.5, 0.85, 0.36, 0.36);
    contact(-0.55, 0.017, -5.05, 0.55, 0.4, 0.36);
    contact(GHOST_SPOT.x, 0.017, GHOST_SPOT.z, 0.58, 0.42, 0.34);

    // ---- set bantal (F11 pagi): dinding plaster, jendela pagi, kasur + bantal
    // + bunga kamboja STATIS di atas bantal (close-up, tanpa istri, tanpa tangan) ----
    const B = this.bantalSet;
    const wallM = lam("plaster41m", () => ({ map: plasterTex(), color: "#f2e6cc" }));
    box(0, 1.7, -6.1, 7.5, 3.6, 0.15, wallM, B);
    box(-2.05, 2.05, -5.98, 1.15, 1.5, 0.08, lamC("#6a4c2c"), B); // bingkai jendela
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.3),
      new THREE.MeshBasicMaterial({ color: "#ffe3ae" }));
    pane.position.set(-2.05, 2.05, -5.93); pane.layers.set(NOINK); B.add(pane);
    box(-2.05, 2.05, -5.9, 0.07, 1.3, 0.05, lamC("#6a4c2c"), B);
    box(-2.05, 2.05, -5.9, 0.95, 0.07, 0.05, lamC("#6a4c2c"), B);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), lam("floor41", () => ({ map: dirtTex(), color: "#a8825e" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -3.5); B.add(floor);
    box(0, 0.32, -5.05, 3.1, 0.34, 1.5, lamC("#7a4a3a"), B); // rangka kasur
    box(0, 0.58, -5.05, 3.0, 0.22, 1.42, lamC("#e8e0ce"), B); // kasur
    box(0.55, 0.66, -4.95, 1.85, 0.14, 1.3, lamC("#4a6a8a"), B); // selimut terlipat
        box(-1.52, 0.95, -5.05, 0.14, 1.35, 1.5, lamC("#6a4230"), B); // kepala ranjang
    const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), new THREE.MeshBasicMaterial({ color: "#f7efdc" }));
    pillow.position.set(-0.75, 0.82, -5.05); pillow.scale.set(1.15, 0.42, 0.78); B.add(pillow);
    const pillow2 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 16), new THREE.MeshBasicMaterial({ color: "#efe4cc" }));
    pillow2.position.set(0.72, 0.8, -5.12); pillow2.scale.set(1.1, 0.4, 0.75); B.add(pillow2);
    // bunga di atas bantal — STATIS, besar, terbaca close-up
    const bf = flower(-0.68, 1.14, -4.9, 2.6, B, true);
    bf.rotation.x = -0.5;
    contact(0, 0.015, -4.9, 1.8, 0.95, 0.34, B);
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
    this.sunDisc.visible = light !== "night";
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(light === "golden" ? "#ffab5e" : "#fff3d0");
    for (const c of this.canopies) c.g.rotation.z = c.lean + 0.008 * Math.sin(t * 0.9 + c.ph);
    this.kebun.visible = id !== 11;
    this.bantalSet.visible = id === 11;
    this.newFlower.visible = id === 12;
    this.heroFlower.visible = id !== 12;

    const placeSadap = (x: number, y: number, z: number, expr: Expr, seed: number,
      opts: { mode?: "stroll" | "stand" | "sit"; phase?: number; scale?: number; tilt?: number; yawOff?: number; folded?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id)); // C16 kedip penuh
      const key = `F|sadap41|${fkey({ expr, blink, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), tilt: opts.tilt ?? 0, folded: !!opts.folded })}`;
      this.sadap.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, SADAP, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: -2.1, seed, tilt: opts.tilt ?? 0, hideArms: true });
        const sleeve = "#7a4a2e", handC = "#c99067";
        if (opts.mode !== "sit") {
          const sw = opts.mode === "stroll" ? Math.sin((opts.phase ?? 0) * Math.PI * 2) * 20 : 0;
          p.line([[276, 712], [262 + sw, 950]], "#5a5442", 36);
          p.line([[324, 712], [338 - sw, 950]], "#5a5442", 36);
          p.ell(262 + sw, 958, 28, 13, "#2a2018", 3);
          p.ell(338 - sw, 958, 28, 13, "#2a2018", 3);
        }
        if (opts.mode === "sit") {
          // kaki duduk tebal terlihat: paha ke depan, betis ke bawah, sepatu di tanah
          p.line([[262, 748], [222, 828], [228, 948]], "#5a5442", 36);
          p.line([[338, 748], [378, 828], [372, 948]], "#5a5442", 36);
          p.ell(228, 958, 28, 13, "#2a2018", 3);
          p.ell(372, 958, 28, 13, "#2a2018", 3);
        }
        // tepat 2 lengan tebal — tidak memegang bunga/alat apa pun (C2/C14)
        if (opts.folded) {
          // kedua tangan terlipat di pangkuan (narasi F6)
          p.line([[230, 568], [202, 680], [272, 776]], sleeve, 24);
          p.dot(272, 776, 12, handC);
          p.line([[370, 568], [398, 680], [328, 776]], sleeve, 24);
          p.dot(328, 776, 12, handC);
        } else if (opts.mode === "sit") {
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
      });
      this.sadap.mesh.visible = true;
      this.sadap.mesh.position.set(x, y, z);
      this.sadap.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      this.sadap.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      this.sadap.mesh.castShadow = false;
    };

    // Kuntilanak: gaun putih panjang, rambut hitam terurai, wajah pucat,
    // DUA MATA BESAR GELAP + tepat 2 lengan putih menggantung (C14/C15/C16).
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof KUNTILANAK, opts: { scale?: number; tilt?: number; veil?: boolean; hideArms?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, 97, blinkForFlight(id));
      const key = `F|kuntilanak41|${fkey({ blink, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: "stand", phase: 0, expr: "neutral", blink, bigEyes: true, light: -2.1, seed: 97, tilt: opts.tilt ?? 0, hideLegs: true, hideArms: true });
        if (opts.veil) {
        // gaun putih panjang sampai tanah (menutup kaki/dress bodyFront)
        p.poly([[224, 520], [376, 520], [436, 968], [164, 968]], "#f5f2ea", 4);
        // rambut menutup SELURUH kepala bodyFront (tanpa wajah ganda)
        p.poly([[186, 330], [214, 262], [262, 238], [300, 232], [338, 238], [386, 262], [414, 330], [420, 470], [408, 580], [192, 580], [180, 470]], "#0d0d12", 0);
        p.stroke([[262, 620], [238, 950]], 6, "#d8d2c2");
        p.stroke([[338, 620], [362, 950]], 6, "#d8d2c2");
        p.stroke([[300, 640], [300, 955]], 5, "#e2dccb");
        // rambut panjang terurai menutup sisi wajah + bahu
        p.poly([[212, 372], [236, 322], [268, 306], [300, 300], [332, 306], [364, 322], [388, 372],
          [402, 470], [390, 560], [406, 660], [392, 760], [352, 720], [360, 580], [352, 470],
          [248, 470], [240, 580], [248, 720], [208, 760], [194, 660], [210, 560], [198, 470]], "#0d0d12", 4);
        // wajah pucat + DUA MATA BESAR GELAP (catchlight) + kedip C16
        p.ell(300, 448, 58, 70, "#f7ead9", 2.5);
        p.line([[244, 378], [240, 512]], "#0d0d12", 11, false);
        p.line([[356, 378], [360, 512]], "#0d0d12", 11, false);
        if (blink >= 1) {
          p.stroke([[240, 448], [278, 448]], 5, "#221627");
          p.stroke([[322, 448], [360, 448]], 5, "#221627");
        } else {
          const eyeRy = 27 * (1 - blink);
          p.ell(258, 448, 22, eyeRy, "#221627", 2.5);
          p.ell(342, 448, 22, eyeRy, "#221627", 2.5);
          p.dot(251, 439, 3, "#ffffff");
          p.dot(335, 439, 3, "#ffffff");
        }
        p.stroke([[288, 508], [300, 514], [312, 508]], 3, "#8a5a5a");
        // tepat 2 lengan tebal berlengan gaun putih, tangan pucat menggantung
        p.line([[228, 560], [196, 668], [192, 778]], "#f5f2ea", 24);
        p.dot(192, 778, 12, "#f7ead9");
        p.line([[372, 560], [404, 668], [408, 778]], "#f5f2ea", 24);
        p.dot(408, 778, 12, "#f7ead9");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    const showKuntilanak = id === 6 || id === 7 || id === 8 || id === 9 || id === 10;
    void showKuntilanak;
    const sway = 0.012 * Math.sin(t * 1.4);
    this.sadap.mesh.visible = false;
    this.kuntilanak.mesh.visible = false;
    switch (id) {
      case 1: // hook: Pak Sadap menatap bunga statis di pohon tua
        placeSadap(-0.2, sway, -5.05, "neutral", 61, { mode: "stand", tilt: -4, yawOff: 0.3 });
        break;
      case 2: // menyadap sebelum subuh: di samping batang, alat+mangkuk statis
        placeSadap(-0.3, sway, -5.1, "neutral", 61, { mode: "stand", yawOff: -0.25 });
        break;
      case 3: // pohon kamboja tua + larangan: Pak Sadap kecil menatap pohon
        placeSadap(-0.12, sway, -4.85, "nervous", 61, { mode: "stand", scale: 0.94, tilt: -5, yawOff: 0.35 });
        break;
      case 4: // fajar: teringat istri, bunga statis di pohon (istri hanya narasi)
        placeSadap(-0.15, sway, -5.05, "neutral", 61, { mode: "stand", tilt: -4, yawOff: 0.25 });
        break;
      case 5: // keesokan subuh: kembali, alat sadap tergeletak, mangkuk kosong
        placeSadap(-0.55, sway, -5.1, "nervous", 61, { mode: "stand", tilt: 5, yawOff: -0.2 });
        break;
      case 6: { // duduk di batang rebah, tangan terlipat; lalu melihatnya
        placeSadap(-0.55, SIT_Y, SIT_Z, f >= 1380 ? "shock" : "neutral", 61,
          { mode: "sit", folded: true, tilt: f >= 1380 ? -3 : 3, yawOff: 0.3 });
        if (f >= 1420) place(this.kuntilanak, GHOST_SPOT.x, sway, GHOST_SPOT.z, KUNTILANAK, { veil: true, hideArms: true, scale: 0.98 });
        break;
      }
      case 7: // perempuan gaun putih berdiri diam menghadap, mata besar menatap
        place(this.kuntilanak, GHOST_SPOT.x, sway, GHOST_SPOT.z, KUNTILANAK, { veil: true, hideArms: true, scale: 1.04 });
        placeSadap(-0.55, SIT_Y, SIT_Z, "shock", 61, { mode: "sit", folded: true, scale: 0.92, yawOff: 0.35 });
        break;
      case 8: // dikubur di bawah pohon: two-shot Pak Sadap + kuntilanak + makam
        placeSadap(-0.35, sway, -4.95, "nervous", 61, { mode: "stand", yawOff: 0.3 });
        place(this.kuntilanak, GHOST_SPOT.x, sway, GHOST_SPOT.z, KUNTILANAK, { veil: true, hideArms: true, scale: 1.0 });
        break;
      case 9: // berjanji mengembalikan, suara gemetar
        placeSadap(-0.5, sway, -5.05, "nervous", 61, { mode: "stand", tilt: 6, yawOff: 0.25 });
        place(this.kuntilanak, 1.15, sway, -5.55, KUNTILANAK, { veil: true, hideArms: true, scale: 0.9 });
        break;
      case 10: { // menunduk, lalu menghilang di antara batang karet
        placeSadap(-0.7, sway, -4.95, "shock", 61, { mode: "stand", yawOff: 0.3 });
        if (f < 2345) {
          const u = smooth((f - 2242) / 103);
          place(this.kuntilanak, GHOST_SPOT.x + 0.55 * u, sway, GHOST_SPOT.z - 0.45 * u, KUNTILANAK,
            { veil: true, hideArms: true, scale: 1.0 - 0.12 * u, tilt: 14 * u });
        }
        break;
      }
      case 11: break; // close-up bantal + bunga statis, tanpa karakter
      case 12: // pagi: bergegas kembali, bunga baru mekar di pohon tua
        placeSadap(-0.22, 0, -5.0, "shock", 61, { mode: "stroll", phase: (f - 2584) / 30, tilt: -5, yawOff: 0.3 });
        break;
    }
    this.pool.flush();
    if (this.sadap.mesh.visible) this.sadap.bind();
    if (this.kuntilanak.mesh.visible) this.kuntilanak.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 1: case 4: return this.focus.set(0.35, 1.5, -5.2);
      case 3: case 12: return this.focus.set(0.7, 1.6, -5.6);
      case 7: return this.focus.set(GHOST_SPOT.x, 1.15, GHOST_SPOT.z);
      case 11: return this.focus.set(-0.75, 0.95, -5.0);
      default: return this.focus.set(0.0, 1.1, -5.2);
    }
  }
}
