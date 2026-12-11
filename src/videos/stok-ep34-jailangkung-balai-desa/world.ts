// Dunia "Jailangkung Balai Desa" (Stok 50 Ep 34): ruang rapat balai desa —
// lemari arsip berkaca + gembok statis (kiri), meja panjang tengah, kursi
// plastik berderet, kursi kepala desa kayu besar (kanan belakang), papan
// pengumuman, jendela tinggi. Sore -> malam -> pagi (satu lokasi).
// ANTI-DEFECT: TANPA kabut (C1); TANPA prop dipegang (C2 — Pak RT tidak
// memegang boneka/kertas/kunci, kertas statis di meja, gembok statis);
// TANPA beam (C3 — cahaya teras ambient dari jendela saja). Boneka pindah
// ANTAR-SHOT saja, mata besar digambar (cat, tidak kedip), tepat 2 lengan.
// Bayangan gelap-halus-sejajar-menempel (contact shadow, castShadow mati).
import * as THREE from "three";
import { bodyFront, PAKRT, JAILANGKUNG, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, rep, planksHD } from "./paint";
import { LIGHTS } from "./lights";
import { TONE, CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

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

// layout
const CAB = { x: -2.0, z: -6.5 };           // lemari arsip kaca
const TABLE = { x: 0.2, z: -4.7, topY: 0.78 };
const KEPALA = { x: 1.65, z: -5.95, seatY: 0.58 }; // kursi kepala desa
const MOON_DIR = new THREE.Vector3(0.35, 0.3, -0.8).normalize(); // satu arah cahaya malam (teras)
const SIT_Y = 0; // telapak Pak RT di tanah
const SIT_Z = -4.0; // baris depan meja / posisi berdiri Pak RT F12
const DOLL_CAB: [number, number, number] = [CAB.x + 0.34, 0.87, -6.45]; // tengah daun kanan, tiang tengah tidak membelah boneka
const DOLL_END: [number, number, number] = [-1.05, TABLE.topY - 0.12, -4.7];
const DOLL_MID: [number, number, number] = [0.2, TABLE.topY - 0.12, -4.9];

const wallTex = () => ctex("wall34", 512, 512, (g, r) => {
  g.fillStyle = "#e6d9b8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${150 + r() * 60},${130 + r() * 50},${90 + r() * 40},0.12)`; g.fillRect(r() * 512, r() * 512, 3 + r() * 8, 2 + r() * 5); }
  g.fillStyle = "rgba(90,110,80,0.25)"; g.fillRect(0, 470, 512, 42);
});
const floorTex = () => ctex("floor34", 512, 512, (g, r) => {
  const cols = ["#cfc4a8", "#7d8b74"];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = cols[(x + y) % 2]; g.fillRect(x * 128, y * 128, 128, 128);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,55,40,${0.05 + r() * 0.1})`; g.fillRect(x * 128 + r() * 128, y * 128 + r() * 128, 3, 3); }
  }
  g.strokeStyle = "#5a5546"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
const boardTex = () => ctex("board34", 512, 320, (g, r) => {
  g.fillStyle = "#8a6a42"; g.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${100 + r() * 80},${70 + r() * 50},30,0.25)`; g.fillRect(r() * 512, r() * 320, 4, 3); }
  const papers: [number, number, number, number][] = [[30, 30, 120, 160], [180, 45, 110, 140], [320, 25, 150, 110], [70, 215, 150, 80], [260, 200, 120, 95], [410, 160, 80, 130]];
  for (const [x, y, w, h] of papers) {
    g.fillStyle = "#f2ecd8"; g.fillRect(x, y, w, h);
    g.fillStyle = "#b03a2e"; g.beginPath(); g.arc(x + w / 2, y + 10, 6, 0, 7); g.fill();
    g.strokeStyle = "rgba(70,70,90,0.7)"; g.lineWidth = 3;
    for (let ly = y + 34; ly < y + h - 12; ly += 18) { g.beginPath(); g.moveTo(x + 12, ly); g.lineTo(x + w - 12 - r() * 30, ly); g.stroke(); }
  }
});
/** kertas rapat: baris 1 besar-besar LEPASIN AKU. (tulisan boneka, huruf
 *  goyah arang); baris 2 lebih kecil tulisan tangan Pak RT: JANGAN. */
const paperTex = (second: boolean) => ctex(second ? "paper34b" : "paper34a", 512, 640, (g) => {
  g.fillStyle = "#f4eedd"; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = "rgba(120,140,180,0.35)"; g.lineWidth = 2;
  for (let y = 70; y < 620; y += 46) { g.beginPath(); g.moveTo(28, y); g.lineTo(484, y); g.stroke(); }
  g.fillStyle = "#26202a"; g.textAlign = "center"; g.textBaseline = "middle";
  const word = "LEPASIN AKU.";
  g.font = "900 64px Arial, sans-serif";
  const jit = [3, -4, 2, -3, 4, -2, 3, 0, -4, 3, -2, 2];
  let x = 256 - g.measureText(word).width / 2;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i], w = g.measureText(ch).width;
    g.save(); g.translate(x + w / 2, 215 + jit[i % jit.length]); g.rotate(jit[(i + 3) % jit.length] * 0.012);
    g.fillText(ch, 0, 0); g.restore(); x += w;
  }
  if (second) {
    g.font = "italic 700 52px Georgia, serif"; g.fillStyle = "#333a55";
    g.save(); g.translate(256, 360); g.rotate(-0.03); g.fillText("JANGAN.", 0, 0); g.restore();
  }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private doll = new Actor(this.root);
  private pakrt = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private roomLight: THREE.PointLight;
  private paneMat: THREE.MeshBasicMaterial;
  private bulbMat: THREE.MeshBasicMaterial;
  private paper1: THREE.Mesh; private paper2: THREE.Mesh;
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#ffe8c8", "#4a3b28", 0.8);
    this.sun = new THREE.DirectionalLight("#ffcf96", 2.2);
    this.sun.castShadow = false;
    R.add(this.hemi, this.sun, this.sun.target);
    this.roomLight = new THREE.PointLight("#ffd9a0", 6, 14, 1.5);
    this.roomLight.position.set(0.2, 2.7, -3.4);
    R.add(this.roomLight);
    this.paneMat = new THREE.MeshBasicMaterial({ color: "#ffd9a0" });
    this.bulbMat = new THREE.MeshBasicMaterial({ color: "#fff2cc" });

    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; R.add(m); return m;
    };
    const lamC = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const contact = (x: number, y: number, z: number, rx: number, rz: number, op = 0.34) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ color: "#14100a", transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 1; m.layers.set(NOINK); R.add(m);
    };

    // ---- dinding belakang + lantai ubin (satu vanishing point) ----
    const wt = wallTex(); rep(wt, 3, 1.4);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(13, 4.6), lam("wall34m", () => ({ map: wt, color: "#e8dcbc" })));
    wall.position.set(0, 2.3, -7.2); wall.receiveShadow = true; R.add(wall);
    box(0, 0.55, -7.14, 13, 1.1, 0.06, lamC("#5d7263")); // wainscot hijau
    box(0, 1.12, -7.12, 13, 0.06, 0.08, lamC("#47604f"));
    const ft = floorTex(); rep(ft, 7, 7);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), lam("floor34m", () => ({ map: ft, color: "#cabd9e" })));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -3.5); floor.receiveShadow = true; R.add(floor);
    // dinding samping kiri/kanan (kedalaman ruang)
    for (const sx of [-4.6, 4.6]) {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.6), lam("side34" + sx, () => ({ map: wt, color: "#d9cba6" })));
      side.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      side.position.set(sx, 2.3, -3.2); R.add(side);
    }
    box(0, 4.05, -7.0, 13, 0.28, 0.5, lamC("#6a4c2c")); // balok atas
    const slab = new THREE.Mesh(boxGeo(V(-4.6, 4.18, -7.2), V(4.6, 4.3, 1.5)), lamC("#7a6248")); // plafon
    slab.castShadow = false;
    R.add(slab);

    // ---- jendela tinggi kanan (cahaya teras ambient, TANPA beam) ----
    for (const wx of [2.55, 3.45]) {
      box(wx, 2.0, -7.12, 0.78, 2.3, 0.08, lamC("#4a3a26"));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.12), this.paneMat);
      pane.position.set(wx, 2.0, -7.06); pane.layers.set(NOINK); R.add(pane);
      box(wx, 2.0, -7.03, 0.05, 2.12, 0.03, lamC("#4a3a26"));
      box(wx, 2.0, -7.03, 0.62, 0.05, 0.03, lamC("#4a3a26"));
      box(wx, 2.72, -7.03, 0.62, 0.04, 0.03, lamC("#4a3a26"));
      box(wx, 1.28, -7.03, 0.62, 0.04, 0.03, lamC("#4a3a26"));
    }
    // jam dinding + lampu gantung (padam malam)
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 28), lamC("#f0ead6"));
    clock.rotation.x = Math.PI / 2; clock.position.set(1.35, 3.25, -7.08); R.add(clock);
    box(1.35, 3.32, -7.04, 0.035, 0.16, 0.02, lamC("#26202a"));
    const hand = box(1.42, 3.22, -7.04, 0.14, 0.03, 0.02, lamC("#26202a")); hand.rotation.z = -0.5;
    box(0.2, 3.85, -4.7, 0.04, 0.7, 0.04, lamC("#3a342c"));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), lamC("#3d6a54"));
    shade.position.set(0.2, 3.42, -4.7); R.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), this.bulbMat);
    bulb.position.set(0.2, 3.3, -4.7); bulb.layers.set(NOINK); R.add(bulb);

    // ---- papan pengumuman ----
    box(0.35, 2.35, -7.1, 1.85, 1.15, 0.07, lamC("#5a4026"));
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0),
      new THREE.MeshBasicMaterial({ map: boardTex(), color: "#cbbfae" }));
    board.position.set(0.35, 2.35, -7.05); R.add(board);

    // ---- lemari arsip berkaca + map-map + gembok statis ----
    const cabM = lamC("#5d4630"), cabDark = lamC("#3d2c1c");
    box(CAB.x, 1.25, CAB.z - 0.32, 1.5, 2.5, 0.08, cabDark); // punggung
    box(CAB.x - 0.72, 1.25, CAB.z, 0.09, 2.5, 0.72, cabM);
    box(CAB.x + 0.72, 1.25, CAB.z, 0.09, 2.5, 0.72, cabM);
    box(CAB.x, 2.52, CAB.z, 1.56, 0.12, 0.78, cabM);
    box(CAB.x, 0.14, CAB.z, 1.56, 0.28, 0.78, cabM);
    for (const sy of [0.62, 0.98, 1.72]) box(CAB.x, sy, CAB.z, 1.36, 0.05, 0.64, cabM);
    // map-map tua berwarna di rak (boneka di rak tengah y0,98, map mengapit)
    const mapCols = ["#b03a2e", "#2e5a8a", "#c9a441", "#3d7a4a", "#7a4a8a", "#c96a2e"];
    let mi = 0;
    for (const [sy, xs] of [[0.645, [-0.55, -0.4, -0.25, 0.28, 0.43, 0.58]], [1.005, [-0.58, -0.45, -0.32, 0.62]], [1.745, [-0.55, -0.38, -0.21, 0.05, 0.3, 0.5]]] as [number, number[]][]) {
      for (const dx of xs) box(CAB.x + dx, sy + 0.21, CAB.z - 0.05, 0.11, 0.42, 0.4, lamC(mapCols[mi++ % mapCols.length]));
    }
    // pintu kaca dua daun + rangka + gagang + gembok STATIS tengah
    const glassM = new THREE.MeshBasicMaterial({ color: "#bcd8e8", transparent: true, opacity: 0.16, depthWrite: false });
    for (const dx of [-0.36, 0.36]) {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 2.14), glassM);
      gl.position.set(CAB.x + dx, 1.36, CAB.z + 0.37); gl.renderOrder = 3; gl.layers.set(NOINK); R.add(gl);
      box(CAB.x + dx, 2.45, CAB.z + 0.37, 0.72, 0.08, 0.05, cabM);
      box(CAB.x + dx, 0.3, CAB.z + 0.37, 0.72, 0.08, 0.05, cabM);
    }
    box(CAB.x, 1.36, CAB.z + 0.37, 0.07, 2.2, 0.05, cabM);
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.9),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.13, depthWrite: false }));
    shine.position.set(CAB.x - 0.42, 1.45, CAB.z + 0.39); shine.rotation.z = 0.28; shine.renderOrder = 4; shine.layers.set(NOINK); R.add(shine);
    box(CAB.x - 0.09, 1.28, CAB.z + 0.42, 0.035, 0.22, 0.035, lamC("#8a8f96"));
    box(CAB.x + 0.09, 1.28, CAB.z + 0.42, 0.035, 0.22, 0.035, lamC("#8a8f96"));
    box(CAB.x, 1.08, CAB.z + 0.44, 0.17, 0.2, 0.07, lamC("#c9a441")); // badan gembok
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 18, Math.PI), lamC("#6a6f76"));
    shackle.position.set(CAB.x, 1.18, CAB.z + 0.44); R.add(shackle);
    contact(CAB.x, 0.015, CAB.z + 0.25, 1.0, 0.62, 0.4);

    // ---- meja panjang rapat ----
    const topM = lam("table34", () => ({ map: planksHD(), color: "#9a7448" }));
    box(TABLE.x, TABLE.topY - 0.05, TABLE.z, 3.7, 0.1, 1.0, topM);
    box(TABLE.x, TABLE.topY - 0.22, TABLE.z + 0.42, 3.5, 0.26, 0.06, lamC("#6a4c2c"));
    for (const lx of [-1.55, 1.95]) for (const lz of [-5.05, -4.35])
      box(lx, 0.36, lz, 0.11, 0.72, 0.11, lamC("#4a3420"));
    // map + gelas statis di meja (bukan dipegang siapa pun)
    box(-1.45, TABLE.topY + 0.03, -4.95, 0.42, 0.06, 0.3, lamC("#2e5a8a"));
    box(1.45, TABLE.topY + 0.025, -4.5, 0.38, 0.05, 0.28, lamC("#b03a2e"));
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 14), lamC("#e8e2d2"));
    mug.position.set(0.95, TABLE.topY + 0.055, -4.45); R.add(mug);
    contact(TABLE.x, 0.015, TABLE.z, 2.1, 0.85, 0.36);
    contact(DOLL_END[0], TABLE.topY + 0.006, DOLL_END[2], 0.34, 0.2, 0.3);
    contact(DOLL_MID[0], TABLE.topY + 0.006, DOLL_MID[2], 0.34, 0.2, 0.3);

    // ---- kursi plastik berderet ----
    const plastic = (x: number, z: number, col: string, facing: 1 | -1) => {
      const m = lamC(col);
      box(x, 0.46, z, 0.52, 0.06, 0.48, m);
      box(x, 0.86, z - facing * 0.24, 0.52, 0.16, 0.06, m);
      box(x, 0.66, z - facing * 0.24, 0.52, 0.1, 0.06, m);
      box(x - 0.23, 0.68, z - facing * 0.24, 0.06, 0.48, 0.06, m);
      box(x + 0.23, 0.68, z - facing * 0.24, 0.06, 0.48, 0.06, m);
      for (const dx of [-0.22, 0.22]) for (const dz of [-0.2, 0.2])
        box(x + dx, 0.22, z + dz, 0.06, 0.44, 0.06, m);
      contact(x, 0.013, z, 0.36, 0.32, 0.28);
    };
    plastic(-1.95, -3.72, "#1f7a8a", -1); plastic(-0.3, -3.72, "#8a2e3a", -1);
    plastic(0.78, -3.72, "#1f7a8a", -1); plastic(1.8, -3.72, "#2e6a4a", -1);
    plastic(-1.1, -5.62, "#8a2e3a", 1); plastic(-0.1, -5.62, "#1f7a8a", 1);
    plastic(0.85, -5.62, "#c96a2e", 1);

    // ---- kursi kepala desa: kayu besar, sandaran tinggi, beda jelas ----
    const woodM = lamC("#6a4020"), woodD = lamC("#4a2c14");
    box(KEPALA.x, KEPALA.seatY, KEPALA.z, 0.95, 0.1, 0.8, woodM);
    box(KEPALA.x, KEPALA.seatY + 0.07, KEPALA.z + 0.03, 0.8, 0.07, 0.64, lamC("#8a2e3a")); // bantalan merah
    for (const dx of [-0.42, 0.42]) {
      box(KEPALA.x + dx, 1.25, KEPALA.z - 0.36, 0.11, 2.5, 0.11, woodD); // tiang sandaran
      box(KEPALA.x + dx, 0.28, KEPALA.z + 0.33, 0.11, 0.56, 0.11, woodD);
      box(KEPALA.x + dx, 0.92, KEPALA.z, 0.1, 0.07, 0.78, woodM); // sandaran tangan
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), woodM);
      finial.position.set(KEPALA.x + dx, 2.56, KEPALA.z - 0.36); R.add(finial);
    }
    box(KEPALA.x, 2.42, KEPALA.z - 0.36, 1.0, 0.2, 0.09, woodM); // rel atas
    box(KEPALA.x, 1.95, KEPALA.z - 0.36, 0.85, 0.72, 0.06, woodM); // panel sandaran
    box(KEPALA.x, 1.95, KEPALA.z - 0.32, 0.62, 0.5, 0.03, lamC("#8a5a2e"));
    box(KEPALA.x, 1.42, KEPALA.z - 0.36, 0.9, 0.12, 0.08, woodD);
    contact(KEPALA.x, 0.015, KEPALA.z, 0.68, 0.55, 0.4);
    contact(KEPALA.x, KEPALA.seatY + 0.115, KEPALA.z + 0.03, 0.36, 0.26, 0.3);

    // ---- kertas rapat di atas meja, di depan boneka tengah ----
    const paperGeo = new THREE.PlaneGeometry(0.58, 0.72);
    const mkPaper = (second: boolean) => {
      const m = new THREE.Mesh(paperGeo, new THREE.MeshBasicMaterial({ map: paperTex(second), color: "#d8d2c2" }));
      m.position.set(0.2, TABLE.topY + 0.16, -4.32);
      m.rotation.x = -Math.PI / 2 + 0.62; m.visible = false; R.add(m); return m;
    };
    this.paper1 = mkPaper(false);
    this.paper2 = mkPaper(true);
  }

  private exprPak(id: number): Expr {
    switch (id) {
      case 6: case 7: case 9: case 11: case 14: return "shock";
      case 8: case 12: return "nervous";
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light];
    const night = light === "night";
    this.hemi.color.set(night ? "#33415e" : "#ffe8c8");
    this.hemi.groundColor.set(night ? "#14100c" : "#4a3b28");
    this.hemi.intensity = night ? 0.55 : 0.85;
    this.sun.color.set(L.sunCol); this.sun.intensity = night ? 0.7 : 2.0;
    this.sun.position.copy(MOON_DIR).multiplyScalar(night ? 30 : 12).add(new THREE.Vector3(0, 2, -4)); this.sun.target.position.set(0, 1, -5);
    this.roomLight.intensity = night ? 1.2 : 5.5;
    this.roomLight.color.set(night ? "#8aa0c8" : "#ffd9a0");
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; scene.background = new THREE.Color(night ? "#0d1220" : "#2a2014");
    // jendela: sore/pagi terang keemasan; malam cahaya teras ambient redup hangat
    this.paneMat.color.set(night ? "#7a5c34" : "#ffd9a0");
    this.bulbMat.color.set(night ? "#4a4238" : "#fff2cc");
    // kertas: F10 baris 1; F11-F14 kedua baris (dibiarkan di meja)
    this.paper1.visible = id === 10;
    this.paper2.visible = id >= 11;

    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof PAKRT, expr: Expr, seed: number,
      opts: { mode?: "stroll" | "stand" | "sit"; phase?: number; scale?: number; veil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = opts.veil ? 0 : lidAt(t, seed, blinkForFlight(id)); // mata boneka = cat, tidak kedip
      const lightAng = -2.1;
      const key = `F|${outfit === JAILANGKUNG ? "jail34" : "pakrt"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.veil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.veil) {
          // JAILANGKUNG (rig Ep 15): boneka kayu, veil menutup seluruh kartu.
          // Mata besar DIGAMBAR arang (cat — statis, tidak kedip). Tepat 2
          // lengan kayu tebal ujung y778; hideArms mematikan lengan tipis.
          p.poly([[280, 310], [310, 322], [340, 315], [368, 340], [388, 380], [392, 430], [385, 480], [360, 515], [300, 528], [240, 515], [215, 480], [208, 430], [212, 380], [232, 340], [262, 322]], "#8a5a3c", 4);
          p.poly([[250, 330], [275, 300], [300, 318], [325, 298], [350, 330], [335, 348], [300, 340], [265, 348]], "#2a1a10", 3);
          p.stroke([[240, 380], [280, 372]], 2, "#5a3a22");
          p.stroke([[320, 372], [360, 380]], 2, "#5a3a22");
          p.stroke([[300, 340], [300, 360]], 2, "#5a3a22");
          p.ell(258, 452, 24, 30, "#221627", 2.5);
          p.ell(342, 452, 24, 30, "#221627", 2.5);
          p.dot(250, 442, 3.5, "#ffffff");
          p.dot(334, 442, 3.5, "#ffffff");
          p.stroke([[288, 518], [300, 522], [312, 518]], 3, "#3a2418");
          p.poly([[245, 530], [355, 530], [375, 600], [385, 700], [370, 780], [300, 800], [230, 780], [215, 700], [225, 600]], "#8a5a3c", 4);
          p.stroke([[270, 580], [270, 740]], 2, "#5a3a22");
          p.stroke([[330, 580], [330, 740]], 2, "#5a3a22");
          p.dot(245, 560, 6, "#5a3a22");
          p.dot(355, 560, 6, "#5a3a22");
          p.dot(230, 700, 5, "#5a3a22");
          p.dot(370, 700, 5, "#5a3a22");
          p.line([[255, 790], [245, 880]], "#6a4526", 20);
          p.line([[345, 790], [355, 880]], "#6a4526", 20);
          p.dot(245, 880, 10, "#5a3a22");
          p.dot(355, 880, 10, "#5a3a22");
          p.line([[215, 600], [235, 700], [262, 778]], "#6a4526", 24);
          p.line([[385, 600], [365, 700], [338, 778]], "#6a4526", 24);
          p.dot(262, 778, 12, "#c9a06a");
          p.dot(338, 778, 12, "#c9a06a");
        } else {
          // Pak RT: tepat 2 lengan tebal menggantung — tidak memegang apa pun
          const sleeve = "#8a5f30", handC = "#d9a878";
          p.line([[224, 447], [188, 555], [182, 652]], sleeve, 24);
          p.dot(182, 652, 12, handC);
          p.line([[376, 447], [412, 555], [418, 652]], sleeve, 24);
          p.dot(418, 652, 12, handC);
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };

    // ---- Boneka: pindah ANTAR-SHOT saja, diam total di dalam shot ----
    const dollAt = (pos: [number, number, number], scale: number, yawOff = 0) =>
      place(this.doll, pos[0], pos[1], pos[2], JAILANGKUNG, "neutral", 71,
        { mode: "sit", veil: true, hideLegs: true, hideArms: true, scale, yawOff });
    if (id === 1 || id === 6 || id === 7) dollAt(DOLL_END, 0.58, id === 6 ? 0.3 : 0.1);
    else if (id === 9 || id === 10 || id === 11 || id === 12) dollAt(DOLL_MID, 0.58, -0.28);
    else if (id === 14) dollAt([KEPALA.x, KEPALA.seatY - 0.02, KEPALA.z + 0.05], 0.62, 0);
    else dollAt(DOLL_CAB, 0.5, 0); // F2 F3 F4 F5 F8 F13 di lemari kaca

    // ---- Pak RT ----
    const showPak = [2, 4, 6, 7, 8, 9, 11, 12, 14].includes(id);
    this.pakrt.mesh.visible = showPak;
    if (showPak) {
      const sway = 0.012 * Math.sin(t * 1.4);
      if (id === 2) place(this.pakrt, -0.9, sway, -5.15, PAKRT, "neutral", 51, { mode: "stand", hideArms: true, yawOff: -0.35 });
      else if (id === 4) {
        const u = smooth((f - 597) / 277);
        place(this.pakrt, -0.55 + 0.9 * u, SIT_Y, -3.95, PAKRT, "neutral", 51,
          { mode: "stroll", phase: (f - 597) / 26, hideArms: true, yawOff: 0.2 });
      }
      else if (id === 6) place(this.pakrt, 0.35, sway, -3.9, PAKRT, "shock", 51, { mode: "stand", hideArms: true, tilt: -4, yawOff: -0.3 });
      else if (id === 7) place(this.pakrt, -1.1, sway, -5.25, PAKRT, "shock", 51, { mode: "stand", hideArms: true, tilt: 3, yawOff: -0.25 });
      else if (id === 8) place(this.pakrt, -1.12, sway, -5.3, PAKRT, "nervous", 51, { mode: "stand", hideArms: true, tilt: 2, yawOff: -0.3 });
      else if (id === 9) place(this.pakrt, 0.85, sway, -3.95, PAKRT, "shock", 51, { mode: "stand", hideArms: true, tilt: -3, yawOff: -0.35 });
      else if (id === 11) place(this.pakrt, 0.95, sway, -4.0, PAKRT, "shock", 51, { mode: "stand", hideArms: true, tilt: 4, yawOff: -0.3 });
      else if (id === 12) place(this.pakrt, -0.62, sway, SIT_Z, PAKRT, "nervous", 51, { mode: "stand", hideArms: true, tilt: 5, yawOff: 0.3 });
      else place(this.pakrt, 0.55, sway, -4.15, PAKRT, "shock", 51,
        { mode: "stand", hideArms: true, tilt: -2 + Math.round(Math.sin(t * 1.3) * 1.2) / 2, yawOff: 0.35 }); // napas outro
    }
    this.pool.flush();
    this.doll.bind();
    if (showPak) this.pakrt.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 1: return this.focus.set(DOLL_END[0], 1.1, DOLL_END[2]);
      case 2: return this.focus.set(-1.45, 1.2, -5.6);
      case 3: return this.focus.set(CAB.x, 1.3, CAB.z);
      case 4: return this.focus.set(0.1, 1.05, -5.2);
      case 5: return this.focus.set(-0.6, 1.1, -5.8);
      case 6: return this.focus.set(-0.4, 1.05, -4.6);
      case 7: return this.focus.set(-1.7, 1.25, -6.0);
      case 8: return this.focus.set(-1.55, 1.2, -5.8);
      case 9: return this.focus.set(0.25, 1.05, -4.8);
      case 10: return this.focus.set(0.2, 0.95, -4.6);
      case 11: return this.focus.set(0.25, 1.0, -4.7);
      case 12: return this.focus.set(-0.3, 1.05, -4.7);
      case 13: return this.focus.set(-1.0, 1.1, -5.7);
      case 14: return this.focus.set(1.3, 1.1, -5.6);
      default: return this.focus.set(0, 1.1, -5);
    }
  }
}
