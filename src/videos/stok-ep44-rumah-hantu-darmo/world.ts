// Dunia "Rumah Hantu Darmo" (Stok 50 Ep 44): ruang makan kolonial rumah
// kosong Darmo, Surabaya. Malam lampu gantung kuning -> pagi jendela berdebu.
// ANTI-DEFECT: TANPA kabut (C1); TANPA prop dipegang (C2 — piring STATIS di
// meja, kosong/nasi/kosong-bersih beda antar-shot; kursi tertarik beda posisi
// ANTAR-shot saja, tidak ada tangan mendorong); TANPA beam (C3 — lampu
// gantung ambient, bola lampu titik saja). Ibu pucat: 2 mata besar TIDAK
// berkedip (narasi), tepat 2 lengan terlipat di pangkuan (C14/C15). Bayangan
// keluarga tipis: mata kecil + kedip C16, 2 lengan tipis terlipat. Agus
// satpam 2 lengan tebal overlay, kedip C16. Bayangan gelap-halus-sejajar.
import * as THREE from "three";
import { bodyFront, AGUS44, IBU44, Expr } from "./toon";
import { lam } from "./build";
import { ctex, rep } from "./paint";
import { LIGHTS } from "./lights";
import { TONE, CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, blinkForFlight, BlinkProfile, Light } from "./story";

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
const SIT_Y = 0; // telapak di lantai (konstanta checker C10)
const SIT_Z = -4.0; // kartu duduk di depan tepi bangku (konstanta checker C10)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize(); // satu arah cahaya
const IBU = { x: 0, y: 0.52, z: -7.02 }; // ujung meja, duduk menghadap kamera
const TABLE_Y = 0.95;

const wallTex = () => ctex("wall44", 512, 512, (g, r) => {
  g.fillStyle = "#557a68"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { // garis damask vertikal
    g.fillStyle = "rgba(214,196,150,0.16)"; g.fillRect(x, 0, 7, 512);
    g.fillStyle = "rgba(16,30,22,0.35)"; g.fillRect(x + 30, 0, 16, 512);
    for (let y = 28; y < 512; y += 86) {
      g.fillStyle = "rgba(226,204,156,0.20)";
      g.beginPath(); g.ellipse(x + 38, y, 9, 15, 0, 0, 7); g.fill();
    }
  }
  for (let i = 0; i < 46; i++) { // noda lembap/debu 30 tahun kosong
    g.fillStyle = `rgba(${22 + r() * 30},${30 + r() * 26},${20 + r() * 18},${0.12 + r() * 0.2})`;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 18 + r() * 60, 12 + r() * 44, r(), 0, 7); g.fill();
  }
});
const floorTex = () => ctex("floor44", 512, 512, (g, r) => {
  const s = 128;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? "#4c4a44" : "#cfc4a8";
    g.fillRect(i * s, j * s, s, s);
    g.strokeStyle = "rgba(30,26,20,0.55)"; g.lineWidth = 5;
    g.strokeRect(i * s + 3, j * s + 3, s - 6, s - 6);
  }
  for (let i = 0; i < 1600; i++) { // debu
    g.fillStyle = `rgba(${120 + r() * 70},${104 + r() * 56},${76 + r() * 40},${0.10 + r() * 0.22})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 7, 2 + r() * 5);
  }
});
const woodTex = () => ctex("wood44", 512, 256, (g, r) => {
  g.fillStyle = "#6e4a2c"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 110; i++) {
    g.strokeStyle = `rgba(${52 + r() * 46},${32 + r() * 30},${16 + r() * 18},0.55)`;
    g.lineWidth = 1.5 + r() * 3.5;
    const y = r() * 256;
    g.beginPath(); g.moveTo(-8, y); g.bezierCurveTo(150, y + (r() - 0.5) * 14, 360, y + (r() - 0.5) * 14, 520, y); g.stroke();
  }
  for (let i = 0; i < 420; i++) { // lapisan debu tipis di permukaan
    g.fillStyle = `rgba(216,200,168,${0.05 + r() * 0.13})`;
    g.fillRect(r() * 512, r() * 256, 3 + r() * 12, 2 + r() * 4);
  }
});
const paneTex = (light: Light) => ctex("pane44" + light, 256, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (light === "day") { gr.addColorStop(0, "#ffe9b8"); gr.addColorStop(1, "#cfe0e8"); }
  else { gr.addColorStop(0, "#16283e"); gr.addColorStop(1, "#2c4258"); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 260; i++) { // debu + coretan di kaca
    g.fillStyle = `rgba(232,220,192,${0.08 + r() * 0.24})`;
    g.fillRect(r() * 256, r() * 512, 2 + r() * 9, 2 + r() * 22);
  }
  for (let i = 0; i < 22; i++) {
    g.strokeStyle = `rgba(240,230,205,${0.10 + r() * 0.18})`; g.lineWidth = 2 + r() * 4;
    const x = r() * 256; g.beginPath(); g.moveTo(x, r() * 160); g.lineTo(x + (r() - 0.5) * 30, 320 + r() * 190); g.stroke();
  }
});
const rugTex = () => ctex("rug44", 512, 512, (g, r) => {
  g.fillStyle = "#6e2430"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#c9a85a"; g.lineWidth = 10; g.strokeRect(26, 26, 460, 460);
  g.strokeStyle = "rgba(232,220,192,0.5)"; g.lineWidth = 4; g.strokeRect(58, 58, 396, 396);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    g.fillStyle = "rgba(201,168,90,0.30)";
    g.beginPath(); g.ellipse(96 + i * 80, 96 + j * 80, 9, 14, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(210,192,158,${0.04 + r() * 0.12})`;
    g.fillRect(r() * 512, r() * 512, 3 + r() * 8, 2 + r() * 4);
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private agus = new Actor(this.root);
  private ibu = new Actor(this.root);
  private shadows: Actor[] = [new Actor(this.root), new Actor(this.root), new Actor(this.root), new Actor(this.root)];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private bulbs: THREE.Mesh[] = [];
  private halos: THREE.Mesh[] = [];
  private panes: THREE.Mesh[] = [];
  private nasi: THREE.Group;
  private heroPlate: THREE.Group;
  private emptyChair: THREE.Group;
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#ffe8c8", "#4a3b28", 0.8);
    this.sun = new THREE.DirectionalLight("#ffcf96", 2.2);
    this.sun.castShadow = false;
    R.add(this.hemi, this.sun, this.sun.target);
    const room = new THREE.Group(); R.add(room);
    const K = room;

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

    // ---- ruangan: dinding hijau tua, panel kayu, lantai ubin, karpet ----
    const wt = wallTex(); rep(wt, 3, 1.4);
    const wallM = lam("wall44m", () => ({ map: wt, color: "#e2ecd4" }));
    box(0, 1.95, -7.65, 8.6, 3.9, 0.18, wallM); // dinding belakang
    const sideL = box(-3.55, 1.95, -4.4, 0.18, 3.9, 6.8, wallM);
    const sideR = box(3.55, 1.95, -4.4, 0.18, 3.9, 6.8, wallM);
    void sideL; void sideR;
    const slab = box(0, 3.78, -4.6, 8.6, 0.16, 7.4, lamC("#4a3a2c")); // plafon
    slab.castShadow = false;
    // wainscot panel kayu bawah dinding belakang + lis emas
    box(0, 0.55, -7.52, 8.6, 1.1, 0.08, lamC("#4e3620"));
    box(0, 1.13, -7.5, 8.6, 0.07, 0.1, lamC("#c9a85a"));
    for (let x = -3.3; x <= 3.3; x += 1.1) box(x, 0.55, -7.47, 0.8, 0.82, 0.05, lamC("#5d4226"));
    const ft = floorTex(); rep(ft, 5, 5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8.4), lam("floor44m", () => ({ map: ft, color: "#e8dcc0" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -4.2); floor.receiveShadow = true; K.add(floor);
    const rt = rugTex(); rep(rt, 1, 1.6);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), lam("rug44m", () => ({ map: rt, color: "#d8c8b0" })));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -5.35); rug.receiveShadow = true; K.add(rug);

    // ---- jendela tinggi berdebu x2 + gorden merah tua ----
    for (const wx of [-2.15, 2.15]) {
      box(wx, 2.25, -7.53, 1.34, 2.5, 0.1, lamC("#3d2c1c"));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 2.3),
        new THREE.MeshBasicMaterial({ map: paneTex("night") }));
      pane.position.set(wx, 2.25, -7.47); pane.layers.set(NOINK); K.add(pane); this.panes.push(pane);
      box(wx, 2.25, -7.44, 0.07, 2.3, 0.05, lamC("#3d2c1c"));
      box(wx, 2.25, -7.44, 1.14, 0.07, 0.05, lamC("#3d2c1c"));
      box(wx, 2.83, -7.44, 1.14, 0.06, 0.05, lamC("#3d2c1c"));
      box(wx, 1.67, -7.44, 1.14, 0.06, 0.05, lamC("#3d2c1c"));
      for (const s of [-1, 1]) { // gorden: lipatan vertikal
        for (let i = 0; i < 3; i++) {
          const c = box(wx + s * (0.72 + i * 0.09), 2.18, -7.4, 0.11, 2.62, 0.09,
            lamC(i % 2 ? "#5d1f2a" : "#722633"));
          c.rotation.z = s * 0.03;
        }
      }
      box(wx, 3.56, -7.4, 1.95, 0.09, 0.09, lamC("#8a6a34")); // rel gorden
    }

    // ---- potret keluarga lama di tengah dinding (di atas ibu) ----
    box(0, 3.02, -7.52, 1.24, 0.92, 0.09, lamC("#8a6a34"));
    const portrait = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.76),
      new THREE.MeshBasicMaterial({ color: "#2c2620" }));
    portrait.position.set(0, 3.02, -7.46); portrait.layers.set(NOINK); K.add(portrait);
    for (const [px, py, pr] of [[-0.3, 3.1, 0.09], [0, 3.16, 0.11], [0.3, 3.1, 0.09]] as [number, number, number][]) {
      const head = new THREE.Mesh(new THREE.CircleGeometry(pr, 18),
        new THREE.MeshBasicMaterial({ color: "#5d5346" }));
      head.position.set(px, py, -7.45); head.layers.set(NOINK); K.add(head);
      const shoulders = new THREE.Mesh(new THREE.CircleGeometry(pr * 1.7, 18),
        new THREE.MeshBasicMaterial({ color: "#332c26" }));
      shoulders.position.set(px, py - pr * 1.9, -7.45); shoulders.scale.y = 0.62;
      shoulders.layers.set(NOINK); K.add(shoulders);
    }

    // ---- pintu kiri (Agus masuk/mundur) + bufet kanan + jam dinding ----
    box(-3.42, 1.25, -5.9, 0.12, 2.5, 1.15, lamC("#3d2c1c"));
    const doorway = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.3),
      new THREE.MeshBasicMaterial({ color: "#0c0f14" }));
    doorway.rotation.y = Math.PI / 2; doorway.position.set(-3.35, 1.2, -5.9);
    doorway.layers.set(NOINK); K.add(doorway);
    box(3.18, 0.62, -5.6, 0.55, 1.24, 1.9, lamC("#54381e")); // bufet
    box(3.18, 1.28, -5.6, 0.62, 0.08, 2.0, lamC("#6e4a2c"));
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.42, 14), lamC("#7a8a96"));
    vase.position.set(3.18, 1.53, -6.15); K.add(vase);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28),
      new THREE.MeshBasicMaterial({ color: "#e8dfc8" }));
    clockFace.rotation.y = -Math.PI / 2; clockFace.position.set(3.44, 2.75, -4.6);
    clockFace.layers.set(NOINK); K.add(clockFace);
    box(3.46, 2.75, -4.6, 0.06, 0.72, 0.72, lamC("#4e3620"));

    // ---- lampu gantung kuning: batang + cincin + 5 bola titik (tanpa beam) ----
    const brass = lamC("#a8843c", "#2a1e08");
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 10), brass);
    stem.position.set(0, 3.36, -5.95); K.add(stem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 10, 36), brass);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 2.96, -5.95); K.add(ring);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), brass);
    hub.position.set(0, 2.94, -5.95); K.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.5;
      const bx = Math.cos(a) * 0.44, bz = -5.95 + Math.sin(a) * 0.44;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), brass);
      arm.position.set(bx, 3.04, bz); K.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12),
        new THREE.MeshBasicMaterial({ color: "#ffd98a" }));
      bulb.position.set(bx, 3.21, bz); bulb.layers.set(NOINK); K.add(bulb); this.bulbs.push(bulb);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24),
        new THREE.MeshBasicMaterial({ color: "#ffca6a", transparent: true, opacity: 0.12, depthWrite: false }));
      halo.position.set(bx, 3.21, bz - 0.03); halo.layers.set(NOINK); K.add(halo); this.halos.push(halo);
    }

    // ---- meja kayu panjang (satu vanishing point) + taplak tengah ----
    const wdt = woodTex(); rep(wdt, 1.4, 2.6);
    const tableM = lam("table44m", () => ({ map: wdt, color: "#d8b98e" }));
    box(0, TABLE_Y - 0.05, -5.45, 1.66, 0.1, 3.15, tableM); // daun meja
    box(0, TABLE_Y - 0.16, -5.45, 1.44, 0.13, 2.9, lamC("#54381e")); // apron
    for (const [lx, lz] of [[-0.72, -6.85], [0.72, -6.85], [-0.72, -4.05], [0.72, -4.05]] as [number, number][]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, TABLE_Y - 0.1, 10), lamC("#4e3620"));
      leg.position.set(lx, (TABLE_Y - 0.1) / 2, lz); K.add(leg);
    }
    box(0, TABLE_Y + 0.012, -5.45, 0.5, 0.025, 2.95, lamC("#f4ead2")); // taplak runner berdebu
    contact(0, 0.02, -5.45, 1.25, 1.95, 0.36);

    // ---- kursi kayu: sandaran tinggi berukir sederhana ----
    const chairM = lamC("#5d3f22");
    const chairM2 = lamC("#6e4a2c");
    const makeChair = (x: number, z: number, rotY: number, tall = 1.28) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.54), chairM2);
      seat.position.y = 0.56; g.add(seat);
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.46), lamC("#722633"));
      cushion.position.y = 0.62; g.add(cushion);
      for (const [lx, lz] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]] as [number, number][]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.56, 8), chairM);
        leg.position.set(lx, 0.28, lz); g.add(leg);
      }
      for (const sx of [-0.25, 0.25]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, tall - 0.5, 8), chairM);
        post.position.set(sx, 0.5 + (tall - 0.5) / 2, -0.25); g.add(post);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), chairM2);
        knob.position.set(sx, tall + 0.03, -0.25); g.add(knob);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.06), chairM2);
      top.position.set(0, tall - 0.1, -0.25); g.add(top);
      for (const sx of [-0.15, 0, 0.15]) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.07, tall - 0.78, 0.045), chairM);
        slat.position.set(sx, 0.62 + (tall - 0.78) / 2, -0.25); g.add(slat);
      }
      K.add(g); return g;
    };
    makeChair(IBU.x, -7.18, 0, 1.72); // kursi kepala meja ibu, sandaran tinggi
    // kursi sisi (bayangan duduk) — sandaran menghadap keluar
    makeChair(-1.06, -6.25, Math.PI / 2); makeChair(1.06, -6.25, -Math.PI / 2);
    makeChair(-1.06, -5.25, Math.PI / 2); makeChair(1.06, -5.25, -Math.PI / 2);
    makeChair(-1.06, -4.35, Math.PI / 2);
    // kursi kosong foreground kanan — posisi berubah ANTAR-shot (tertarik)
    this.emptyChair = makeChair(1.06, -4.35, -Math.PI / 2);
    contact(-1.06, 0.02, -5.3, 0.5, 1.5, 0.3); contact(1.06, 0.02, -5.3, 0.5, 1.5, 0.3);

    // ---- piring STATIS di meja (kosong; tidak dipegang siapa pun) ----
    const plateM = new THREE.MeshBasicMaterial({ color: "#f2ecdc" });
    const plateInner = new THREE.MeshBasicMaterial({ color: "#ddd2ba" });
    const plate = (x: number, z: number, s = 1, parent: THREE.Object3D = K) => {
      const g = new THREE.Group(); g.position.set(x, TABLE_Y + 0.02, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * s, 0.13 * s, 0.035, 26), plateM);
      g.add(base);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.135 * s, 26), plateInner);
      inner.rotation.x = -Math.PI / 2; inner.position.y = 0.019; inner.layers.set(NOINK); g.add(inner);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185 * s, 0.012 * s, 8, 30),
        new THREE.MeshBasicMaterial({ color: "#c9a85a" }));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.018; rim.layers.set(NOINK); g.add(rim);
      parent.add(g); return g;
    };
    plate(0, -6.55, 1.05); // piring kosong di depan ibu
    plate(-0.52, -6.25); plate(0.52, -6.25);
    plate(-0.52, -5.25); plate(0.52, -5.25);
    plate(-0.52, -4.35); plate(0.52, -4.35); // piring kursi kosong
    // piring utama foreground: nasi hangat (F10-11) -> kosong bersih (F12-13)
    this.heroPlate = plate(0, -4.28, 1.5);
    this.nasi = new THREE.Group(); this.heroPlate.add(this.nasi);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14),
      new THREE.MeshBasicMaterial({ color: "#fffaf0" }));
    mound.position.y = 0.075; mound.scale.set(1, 0.62, 1); this.nasi.add(mound);
    const mound2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#f7efdc" }));
    mound2.position.set(0.05, 0.13, 0.03); mound2.scale.set(1, 0.66, 1); this.nasi.add(mound2);
    // sendok-garpu statis di samping piring-piring (tidak dipegang)
    for (const [sx, sz] of [[-0.78, -5.25], [0.78, -5.25], [-0.78, -6.25], [0.78, -6.25]] as [number, number][]) {
      box(sx, TABLE_Y + 0.025, sz, 0.035, 0.012, 0.3, lamC("#b9bec4"));
    }
    // gelas kosong statis
    for (const [gx, gz] of [[-0.68, -5.85], [0.68, -5.85], [-0.68, -4.8], [0.68, -4.8]] as [number, number][]) {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.15, 14),
        new THREE.MeshLambertMaterial({ color: "#cfdde2", transparent: true, opacity: 0.55 }));
      glass.position.set(gx, TABLE_Y + 0.09, gz); K.add(glass);
    }
    contact(IBU.x, 0.02, -7.0, 0.62, 0.45, 0.36);
    void SIT_Y; void SIT_Z;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light];
    const night = light === "night";
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI + (night ? 1.15 : 0.45); // ambient lampu gantung/pagi
    this.sun.color.set(night ? "#ffd98a" : L.sunCol);
    this.sun.intensity = night ? 2.1 : 2.2;
    this.sun.position.copy(MOON_DIR).multiplyScalar(30).add(new THREE.Vector3(0, 2, -5));
    this.sun.target.position.set(0, 1, -5);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; // C1 TANPA kabut
    scene.background = new THREE.Color(night ? "#141a20" : "#cfe0e8");
    for (const p of this.panes) (p.material as THREE.MeshBasicMaterial).map = paneTex(light);
    for (const b of this.bulbs) (b.material as THREE.MeshBasicMaterial).color.set(night ? "#ffd98a" : "#d8d2c2");
    for (const h of this.halos) h.visible = night;
    // piring utama: nasi hanya F10-F11; sebelum itu piring runner biasa,
    // F12-F13 kosong bersih. Semua perubahan ANTAR-shot (cut).
    this.nasi.visible = id === 10 || id === 11;
    this.heroPlate.visible = id >= 10;
    // kursi kosong tertarik: F11 sedikit, F13 jelas tertarik + miring (cut)
    if (id === 13) { this.emptyChair.position.set(1.4, 0, -4.18); this.emptyChair.rotation.y = -Math.PI / 2 - 0.38; }
    else if (id === 11) { this.emptyChair.position.set(1.22, 0, -4.28); this.emptyChair.rotation.y = -Math.PI / 2 - 0.16; }
    else { this.emptyChair.position.set(1.06, 0, -4.35); this.emptyChair.rotation.y = -Math.PI / 2; }

    const placeAgus = (x: number, z: number, expr: Expr, seed: number,
      opts: { scale?: number; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id)); // C16 kedip penuh
      const key = `F|agus44|${fkey({ expr, blink, seed, tilt: opts.tilt ?? 0 })}`;
      this.agus.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, AGUS44, { mode: "stand", phase: 0, expr, blink, bigEyes: true, light: -2.1, seed, tilt: opts.tilt ?? 0, hideArms: true });
        const sleeve = "#3d5a8a", handC = "#c99067";
        p.line([[276, 712], [262, 950]], "#2a3040", 36);
        p.line([[324, 712], [338, 950]], "#2a3040", 36);
        p.ell(262, 958, 28, 13, "#14161c", 3);
        p.ell(338, 958, 28, 13, "#14161c", 3);
        // tepat 2 lengan tebal seragam satpam — tidak memegang apa pun (C2/C14)
        p.line([[224, 447], [188, 555], [182, 652]], sleeve, 24);
        p.dot(182, 652, 12, handC);
        p.line([[376, 447], [412, 555], [418, 652]], sleeve, 24);
        p.dot(418, 652, 12, handC);
        // badge satpam statis di dada
        p.ell(252, 520, 13, 16, "#e8c45a", 2);
      });
      this.agus.mesh.visible = true;
      this.agus.mesh.position.set(x, 0, z);
      this.agus.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      this.agus.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      this.agus.mesh.castShadow = false;
    };

    // Ibu pucat duduk di ujung meja: kebaya marun tua, sanggul, wajah pucat,
    // DUA MATA BESAR GELAP TIDAK berkedip (narasi), tepat 2 lengan terlipat
    // di pangkuan terbaca di atas tepi meja (C14/C15).
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof IBU44,
      opts: { scale?: number; tilt?: number; veil?: boolean; hideArms?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = 0; // ibu TIDAK berkedip — narasi eksplisit
      const key = `F|ibu44|${fkey({ blink, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: "stand", phase: 0, expr: "neutral", blink, bigEyes: true, light: -2.1, seed: 97, tilt: opts.tilt ?? 0, hideLegs: true, hideArms: true });
        if (opts.veil) {
          // kebaya marun tua + kain panjang menutup badan/kaki (duduk)
          p.poly([[224, 520], [376, 520], [430, 968], [170, 968]], "#6e2c42", 4);
          p.poly([[262, 540], [300, 640], [338, 540], [376, 520], [224, 520]], "#e8dcc4", 3); // kerah kebaya
          p.stroke([[300, 640], [300, 950]], 6, "#47202e");
          p.stroke([[252, 700], [238, 950]], 5, "#47202e");
          p.stroke([[348, 700], [362, 950]], 5, "#47202e");
          // rambut hitam menutup seluruh kepala bodyFront (tanpa wajah ganda) + sanggul
          p.poly([[176, 360], [192, 282], [240, 244], [300, 232], [360, 244], [408, 282], [424, 360], [430, 470], [412, 575], [188, 575], [170, 470]], "#121016", 0);
          p.ell(300, 246, 34, 24, "#121016", 3); // sanggul
          p.dot(300, 242, 7, "#c9a85a"); // tusuk sanggul emas statis
          p.poly([[214, 374], [238, 324], [268, 308], [300, 302], [332, 308], [362, 324], [386, 374],
            [398, 466], [388, 552], [354, 520], [350, 468], [250, 468], [246, 520], [212, 552], [202, 466]], "#121016", 4);
          // wajah pucat + DUA MATA BESAR GELAP tanpa kedip + catchlight
          p.ell(300, 448, 67, 79, "#f3e7d6", 2.5);
          p.line([[238, 372], [233, 518]], "#121016", 13, false);
          p.line([[362, 372], [367, 518]], "#121016", 13, false);
          p.ell(256, 448, 26, 33, "#221627", 2.5);
          p.ell(344, 448, 26, 33, "#221627", 2.5);
          p.dot(251, 439, 3, "#ffffff");
          p.dot(335, 439, 3, "#ffffff");
          p.stroke([[288, 508], [300, 514], [312, 508]], 3, "#8a5a5a");
          // tepat 2 lengan tebal berkebaya, terlipat diam di pangkuan
          p.line([[228, 560], [208, 688], [272, 778]], "#8a3a52", 27);
          p.dot(272, 778, 14, "#f3e7d6");
          p.line([[372, 560], [392, 688], [328, 778]], "#8a3a52", 27);
          p.dot(328, 778, 14, "#f3e7d6");
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // Bayangan keluarga tipis duduk di kursi sisi: siluet pucat kebiruan,
    // 2 mata kecil berkedip C16, tepat 2 lengan tipis terlipat.
    const placeShadow = (idx: number, x: number, z: number, seed: number, scale = 0.94) => {
      const a = this.shadows[idx];
      const d = cam.position.distanceTo(this.v.set(x, 1.4, z)) / scale;
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const key = `F|bayangan44|${fkey({ blink, seed })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        p.poly([[252, 540], [348, 540], [392, 968], [208, 968]], "#5a6a7c", 3); // badan tipis
        p.ell(300, 448, 52, 64, "#aebfd0", 2.5); // kepala pucat
        p.poly([[248, 420], [258, 352], [300, 332], [342, 352], [352, 420], [344, 478], [256, 478]], "#33404e", 2); // rambut
        p.ell(300, 452, 44, 54, "#c3d2e0", 2);
        if (blink >= 1) {
          p.stroke([[264, 452], [292, 452]], 5, "#221627");
          p.stroke([[308, 452], [336, 452]], 5, "#221627");
        } else {
          const ry = 20 * (1 - blink);
          p.ell(278, 452, 15, ry, "#221627", 2);
          p.ell(322, 452, 15, ry, "#221627", 2);
          p.dot(273, 445, 2.5, "#ffffff");
          p.dot(317, 445, 2.5, "#ffffff");
        }
        p.stroke([[290, 506], [300, 511], [310, 506]], 3, "#5a6a7c");
        p.line([[256, 572], [238, 690], [278, 778]], "#5a6a7c", 19);
        p.dot(278, 778, 10, "#aebfd0");
        p.line([[344, 572], [362, 690], [322, 778]], "#5a6a7c", 19);
        p.dot(322, 778, 10, "#aebfd0");
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, 0.46, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(scale, scale, scale);
      a.mesh.castShadow = false;
    };
    const showShadows = () => {
      placeShadow(0, -1.0, -6.32, 31, 0.9);
      placeShadow(1, 1.0, -6.32, 47, 0.9);
      placeShadow(2, -0.96, -5.32, 59, 0.87);
      placeShadow(3, 0.96, -5.32, 71, 0.87);
    };
    const showIbu = (scale = 1.08) => place(this.ibu, IBU.x, IBU.y, IBU.z, IBU44, { veil: true, hideArms: true, scale });

    this.agus.mesh.visible = false;
    this.ibu.mesh.visible = false;
    for (const s of this.shadows) s.mesh.visible = false;
    switch (id) {
      case 1: showIbu(); showShadows(); break; // hook keluarga di meja
      case 2: placeAgus(-1.02, -4.55, "nervous", 61, { scale: 0.94, yawOff: 0.3 }); showIbu(1.0); break;
      case 3: placeAgus(-0.98, -4.3, "nervous", 61, { scale: 0.94, yawOff: 0.25 }); showIbu(1.02); break;
      case 4: showIbu(1.12); break; // close ibu: mata tak berkedip, lengan terlipat
      case 5: showIbu(); showShadows(); break;
      case 6: showIbu(1.12); break; // menatap piring kosong depannya
      case 7: placeAgus(-1.08, -4.4, "shock", 61, { scale: 0.94, yawOff: 0.35 }); showIbu(1.0); break;
      case 8: showIbu(); showShadows(); break;
      case 9: showIbu(1.1); showShadows(); break;
      case 10: placeAgus(-1.14, -4.8, "nervous", 61, { scale: 0.9, yawOff: 0.3 }); showIbu(1.0); break;
      case 11: placeAgus(-1.14, -4.8, "shock", 61, { scale: 0.9, yawOff: 0.3 }); showIbu(1.0); showShadows(); break;
      case 12: placeAgus(-0.86, -4.5, "neutral", 61, { scale: 0.92, yawOff: 0.25 }); break; // pagi, piring bersih
      case 13: placeAgus(-1.04, -4.6, "nervous", 61, { scale: 0.92, yawOff: 0.4 }); break; // kursi tertarik untuk Agus
    }
    this.pool.flush();
    if (this.agus.mesh.visible) this.agus.bind();
    if (this.ibu.mesh.visible) this.ibu.bind();
    for (const s of this.shadows) if (s.mesh.visible) s.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 4: case 6: return this.focus.set(IBU.x, 1.45, IBU.z);
      case 10: return this.focus.set(0, TABLE_Y, -4.6);
      case 13: return this.focus.set(1.3, 0.85, -4.35);
      default: return this.focus.set(0, 1.2, -5.6);
    }
  }
}
