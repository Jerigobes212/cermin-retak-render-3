// Dunia "Jangan Menyapu Malam Hari" (Stok 50 Ep 45): tambak tepi rawa —
// petak air kiri-kanan level KONSISTEN, pematang tanah satu vanishing point,
// pondok panggung bambu atap rumbia di ujung pematang, mangrove latar.
// Sore golden -> malam -> pagi -> malam -> pagi -> malam.
// ANTI-DEFECT: TANPA kabut (C1); TANPA prop dipegang (C2 — sapu lidi STATIS
// bersandar di dinding pondok, sapu patah dua STATIS sejajar di pematang,
// ember pakan statis; tidak ada tangan memegang/menggerakkan apa pun);
// TANPA beam (C3 — teplok pondok ambient, bola titik saja). Perempuan
// bersisik: 2 mata besar TIDAK berkedip (narasi), tepat 2 lengan tergantung
// diam bersisik perak (C14/C15). Pakde 2 lengan tebal overlay, kedip C16.
// Bayangan gelap-halus-sejajar (contact shadow).
import * as THREE from "three";
import { bodyFront, PAKDE45, SISIK45, Expr } from "./toon";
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
const SIT_Y = 0; // telapak di tanah (konstanta checker C10)
const SIT_Z = -4.0; // kartu di depan tepi bangku (konstanta checker C10)
const MOON_DIR = new THREE.Vector3(-0.5, 0.3, -0.8).normalize(); // satu arah cahaya
const WATER_Y = 0.18; // LEVEL AIR KONSISTEN semua shot — ikan hilang, bukan air
const DIKE_Y = 0.55; // permukaan pematang

const waterTex = () => ctex("water45", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#2e7d8c"); gr.addColorStop(1, "#1d5a6e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 130; i++) { // riak garis pendek
    g.strokeStyle = `rgba(210,240,238,${0.10 + r() * 0.22})`;
    g.lineWidth = 1.5 + r() * 2.5;
    const x = r() * 512, y = r() * 512, w = 18 + r() * 60;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4 - r() * 5, x + w, y); g.stroke();
  }
  for (let i = 0; i < 60; i++) { // bayangan gelap bawah air
    g.fillStyle = `rgba(10,40,52,${0.10 + r() * 0.16})`;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 6 + r() * 14, 0, 0, 7); g.fill();
  }
});
const dikeTex = () => ctex("dike45", 512, 512, (g, r) => {
  g.fillStyle = "#6e5a3c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) { // tanah basah berbintik
    g.fillStyle = `rgba(${60 + r() * 70},${46 + r() * 54},${26 + r() * 34},${0.16 + r() * 0.3})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 9, 2 + r() * 6);
  }
  for (let i = 0; i < 260; i++) { // rumput pematang
    g.strokeStyle = `rgba(${70 + r() * 60},${120 + r() * 70},${50 + r() * 40},0.7)`;
    g.lineWidth = 2;
    const x = r() * 512, y = r() * 512;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 8 - r() * 14); g.stroke();
  }
});
const bambooTex = () => ctex("bamboo45", 512, 512, (g, r) => {
  g.fillStyle = "#a8845a"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 42) { // anyaman bilik bambu
    g.fillStyle = (x / 42) % 2 ? "#96754c" : "#b89468"; g.fillRect(x, 0, 40, 512);
    g.fillStyle = "rgba(60,40,20,0.5)"; g.fillRect(x + 38, 0, 4, 512);
    for (let y = 30; y < 512; y += 92) { g.fillStyle = "rgba(70,48,24,0.45)"; g.fillRect(x, y, 40, 5); }
  }
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${90 + r() * 60},${66 + r() * 44},${34 + r() * 26},${0.10 + r() * 0.2})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 8, 2 + r() * 5);
  }
});
const rumbiaTex = () => ctex("rumbia45", 512, 256, (g, r) => {
  g.fillStyle = "#7a6438"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { // serat daun rumbia vertikal
    g.strokeStyle = `rgba(${96 + r() * 70},${76 + r() * 54},${34 + r() * 30},0.65)`;
    g.lineWidth = 1.5 + r() * 2.5;
    const x = r() * 512, y = r() * 180;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + 40 + r() * 60); g.stroke();
  }
  for (let y = 52; y < 256; y += 52) { g.fillStyle = "rgba(52,38,18,0.5)"; g.fillRect(0, y, 512, 6); }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private pakde = new Actor(this.root);
  private sisik = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sapuUtuh: THREE.Group; private sapuPatah: THREE.Group;
  private jejak: THREE.Group; private ikan: THREE.Group; private riak: THREE.Group;
  private ember: THREE.Group; private teplok: THREE.Mesh; private halo: THREE.Mesh;
  private moon: THREE.Mesh; private stars: THREE.Group;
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

    // ---- petak air kiri-kanan (level sama) + pematang satu vanishing point ----
    const wt = waterTex(); rep(wt, 2.2, 4);
    const waterM = lam("water45m", () => ({ map: wt, color: "#cfe8e2" }));
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 11), waterM);
      w.rotation.x = -Math.PI / 2; w.position.set(sx * 3.45, WATER_Y, -4.9);
      w.receiveShadow = true; K.add(w);
      // pematang sisi jauh petak (bingkai petak tambak)
      box(sx * 3.45, 0.34, -9.6, 5.4, 0.68, 0.55, lamC("#5d4c30"));
    }
    const dt = dikeTex(); rep(dt, 1, 5);
    const dike = new THREE.Mesh(new THREE.BoxGeometry(1.75, DIKE_Y, 10.5),
      lam("dike45m", () => ({ map: dt, color: "#d8c8a8" })));
    dike.position.set(0, DIKE_Y / 2, -4.9); dike.receiveShadow = true; K.add(dike);
    // tepi pematang basah gelap (garis air konsisten)
    for (const sx of [-1, 1]) box(sx * 0.92, 0.3, -4.9, 0.12, 0.6, 10.5, lamC("#4a3a24"));

    // ---- latar rawa: mangrove siluet + langit ----
    for (let i = 0; i < 9; i++) {
      const x = -5.6 + i * 1.4 + (i % 2) * 0.3, z = -10.6 - (i % 3) * 0.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.7, 8), lamC("#2c3a2c"));
      trunk.position.set(x, 1.15, z); K.add(trunk);
      for (const [ox, oy, rr] of [[0, 2.45, 0.95], [-0.55, 2.1, 0.62], [0.55, 2.15, 0.66]] as [number, number, number][]) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(rr, 14, 10), lamC(i % 2 ? "#2e4d33" : "#385c3a"));
        c.position.set(x + ox, oy, z); c.scale.y = 0.78; K.add(c);
      }
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28),
      new THREE.MeshBasicMaterial({ color: "#f4ecd2" }));
    this.moon.position.set(-2.9, 4.6, -11.5); this.moon.layers.set(NOINK); K.add(this.moon);
    this.stars = new THREE.Group(); K.add(this.stars);
    for (let i = 0; i < 46; i++) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.025 + (i % 3) * 0.012, 8),
        new THREE.MeshBasicMaterial({ color: "#e8f0ff", transparent: true, opacity: 0.8 }));
      s.position.set(-5 + ((i * 37) % 100) / 10, 3.4 + ((i * 53) % 26) / 10, -11.6);
      s.layers.set(NOINK); this.stars.add(s);
    }

    // ---- pondok panggung bambu atap rumbia di ujung pematang ----
    const PX = 1.18, PZ = -7.85, FLOOR = 1.02;
    for (const [lx, lz] of [[-1.05, -0.75], [1.05, -0.75], [-1.05, 0.75], [1.05, 0.75]] as [number, number][]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, FLOOR, 10), lamC("#5d4226"));
      leg.position.set(PX + lx, FLOOR / 2, PZ + lz); K.add(leg);
    }
    const bt = bambooTex(); rep(bt, 1.6, 1);
    const bambooM = lam("bamboo45m", () => ({ map: bt, color: "#e2d2b2" }));
    box(PX, FLOOR - 0.05, PZ, 2.5, 0.1, 1.9, lamC("#7a5a34")); // lantai papan
    box(PX, FLOOR + 0.78, PZ - 0.88, 2.5, 1.66, 0.1, bambooM); // dinding belakang
    box(PX - 1.2, FLOOR + 0.78, PZ, 0.1, 1.66, 1.85, bambooM); // dinding kiri
    box(PX + 1.2, FLOOR + 0.78, PZ, 0.1, 1.66, 1.85, bambooM); // dinding kanan
    // dinding depan: dua panel + pintu terbuka gelap di tengah-kiri
    box(PX + 0.82, FLOOR + 0.78, PZ + 0.88, 0.86, 1.66, 0.1, bambooM);
    box(PX - 0.98, FLOOR + 0.78, PZ + 0.88, 0.54, 1.66, 0.1, bambooM);
    const doorway = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.62),
      new THREE.MeshBasicMaterial({ color: "#14100a" }));
    doorway.position.set(PX - 0.28, FLOOR + 0.81, PZ + 0.86); doorway.layers.set(NOINK); K.add(doorway);
    box(PX - 0.28, FLOOR + 1.66, PZ + 0.88, 1.0, 0.12, 0.12, lamC("#5d4226")); // ambang atas pintu
    // jendela kecil panel kanan + tirai kain
    box(PX + 0.82, FLOOR + 1.05, PZ + 0.94, 0.52, 0.62, 0.05, lamC("#2c2114"));
    box(PX + 0.68, FLOOR + 1.05, PZ + 0.97, 0.2, 0.62, 0.04, lamC("#7a4a3a"));
    // atap rumbia dua lereng
    const rt = rumbiaTex(); rep(rt, 2, 1);
    const roofM = lam("rumbia45m", () => ({ map: rt, color: "#d8c49a" }));
    const slab = box(PX, FLOOR + 1.98, PZ + 0.52, 2.95, 0.09, 1.55, roofM);
    slab.rotation.x = 0.52; slab.castShadow = false;
    const slab2 = box(PX, FLOOR + 1.98, PZ - 0.52, 2.95, 0.09, 1.55, roofM);
    slab2.rotation.x = -0.52; slab2.castShadow = false;
    box(PX, FLOOR + 2.32, PZ, 3.0, 0.12, 0.24, lamC("#6e5630")); // bubungan
    // teras depan + tangga bambu turun ke pematang
    box(PX - 0.28, FLOOR - 0.03, PZ + 1.25, 1.5, 0.08, 0.85, lamC("#8a6a42"));
    for (let i = 0; i < 3; i++) box(PX - 0.28, FLOOR - 0.28 - i * 0.24, PZ + 1.78 + i * 0.24, 0.8, 0.06, 0.3, lamC("#7a5a34"));
    // lumpur kering di lantai teras (narasi F3)
    for (const [mx, mz, mr] of [[-0.55, 1.15, 0.3], [0.05, 1.38, 0.24], [-0.25, 0.95, 0.2]] as [number, number, number][]) {
      const mud = new THREE.Mesh(new THREE.CircleGeometry(mr, 16),
        new THREE.MeshBasicMaterial({ color: "#8a7350", transparent: true, opacity: 0.85, depthWrite: false }));
      mud.rotation.x = -Math.PI / 2; mud.position.set(PX + mx, FLOOR + 0.015, PZ + mz);
      mud.scale.y = 0.62; mud.layers.set(NOINK); K.add(mud);
    }
    // teplok ambient di teras (titik cahaya, TANPA beam)
    this.teplok = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10),
      new THREE.MeshBasicMaterial({ color: "#ffd98a" }));
    this.teplok.position.set(PX + 0.42, FLOOR + 0.32, PZ + 1.05); this.teplok.layers.set(NOINK); K.add(this.teplok);
    box(PX + 0.42, FLOOR + 0.16, PZ + 1.05, 0.09, 0.24, 0.09, lamC("#3a2c1c"));
    this.halo = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24),
      new THREE.MeshBasicMaterial({ color: "#ffca6a", transparent: true, opacity: 0.13, depthWrite: false }));
    this.halo.position.set(PX + 0.42, FLOOR + 0.32, PZ + 1.0); this.halo.layers.set(NOINK); K.add(this.halo);
    contact(PX, DIKE_Y + 0.02, PZ + 0.6, 1.5, 0.9, 0.3);

    // ---- SAPU LIDI STATIS bersandar di dinding depan pondok (tidak dipegang) ----
    const makeSapu = (broken: boolean) => {
      const g = new THREE.Group();
      const lidiM = new THREE.MeshBasicMaterial({ color: "#e8c87a" }); const lidiM2 = new THREE.MeshBasicMaterial({ color: "#c9a85a" });
      const fan = (parent: THREE.Object3D, y0: number) => {
        for (let i = 0; i < 11; i++) {
          const a = (i - 5) * 0.13;
          const s = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.52, 6), i % 2 ? lidiM : lidiM2);
          s.position.set(Math.sin(a) * 0.26, y0 - 0.24, 0); s.rotation.z = a; parent.add(s);
        }
        const bind = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.09, 10), lamC("#6e4a2c"));
        bind.position.y = y0; parent.add(bind);
      };
      if (!broken) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.95, 8), lidiM2);
        handle.position.y = 0.72; g.add(handle);
        fan(g, 0.28);
      } else {
        // potong 1: gagang patah (ujung runcing), potong 2: kipas lidi + sisa gagang
        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 0.62, 8), lidiM2);
        h1.position.y = 0.31; g.add(h1);
        const g2 = new THREE.Group(); g2.position.x = 0.34; g.add(g2);
        const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.014, 0.4, 8), lidiM2);
        h2.position.y = 0.62; g2.add(h2);
        fan(g2, 0.44);
      }
      return g;
    };
    this.sapuUtuh = makeSapu(false);
    this.sapuUtuh.position.set(PX - 0.82, FLOOR + 0.02, PZ + 1.02);
    this.sapuUtuh.rotation.z = 0.3; this.sapuUtuh.rotation.x = -0.16; // bersandar dinding
    K.add(this.sapuUtuh);
    // SAPU PATAH DUA STATIS sejajar di pematang basah (F12+)
    this.sapuPatah = makeSapu(true);
    this.sapuPatah.position.set(-0.02, DIKE_Y + 0.06, -4.02);
    this.sapuPatah.rotation.set(-Math.PI / 2 + 0.06, 0, 0.12); // tergeletak sejajar
    K.add(this.sapuPatah);
    contact(-0.15, DIKE_Y + 0.015, -4.25, 0.55, 0.5, 0.28);

    // ---- ember pakan STATIS di pematang + jaring statis di tiang kanan ----
    this.ember = new THREE.Group(); this.ember.position.set(-0.62, DIKE_Y, -4.15); K.add(this.ember);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.34, 16), lamC("#2e6a8a"));
    bucket.position.y = 0.17; this.ember.add(bucket);
    const feed = new THREE.Mesh(new THREE.CircleGeometry(0.165, 16),
      new THREE.MeshBasicMaterial({ color: "#c9a85a" }));
    feed.rotation.x = -Math.PI / 2; feed.position.y = 0.335; feed.layers.set(NOINK); this.ember.add(feed);
    contact(-0.62, DIKE_Y + 0.015, -4.15, 0.26, 0.26, 0.3);
    for (const nz of [-5.9, -4.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), lamC("#5d4226"));
      pole.position.set(1.55, 0.85, nz); K.add(pole);
    }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.85),
      new THREE.MeshBasicMaterial({ color: "#d8e2d2", transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
    net.rotation.y = Math.PI / 2; net.position.set(1.55, 1.05, -5.4); net.layers.set(NOINK); K.add(net);

    // ---- jejak kaki perempuan di pematang basah menuju pondok (F5) ----
    this.jejak = new THREE.Group(); K.add(this.jejak);
    for (let i = 0; i < 7; i++) {
      const fp = new THREE.Mesh(new THREE.CircleGeometry(0.085, 14),
        new THREE.MeshBasicMaterial({ color: "#3a2c1a", transparent: true, opacity: 0.75, depthWrite: false }));
      fp.rotation.x = -Math.PI / 2;
      fp.position.set((i % 2 ? 0.17 : -0.17), DIKE_Y + 0.012, -3.35 - i * 0.46);
      fp.scale.set(0.72, 1.5, 1); fp.layers.set(NOINK); this.jejak.add(fp);
    }

    // ---- ikan bandeng menyambar permukaan (F2/F11/F13) + riak (F6/F10) ----
    this.ikan = new THREE.Group(); K.add(this.ikan);
    const fishAt = (x: number, z: number, s: number, rot: number) => {
      const g = new THREE.Group(); g.position.set(x, WATER_Y + 0.46, z); g.rotation.z = rot; g.scale.setScalar(s);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12),
        new THREE.MeshBasicMaterial({ color: "#d8e4e6" }));
      body.scale.set(1.9, 0.62, 0.4); body.layers.set(NOINK); g.add(body);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12),
        new THREE.MeshBasicMaterial({ color: "#5d7d8a" }));
      back.scale.set(1.85, 0.5, 0.38); back.position.y = 0.045; back.layers.set(NOINK); g.add(back);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4),
        new THREE.MeshBasicMaterial({ color: "#8aa8b2" }));
      tail.rotation.z = Math.PI / 2; tail.scale.z = 0.25; tail.position.x = -0.38; tail.layers.set(NOINK); g.add(tail);
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10),
        new THREE.MeshBasicMaterial({ color: "#14161c" }));
      eye.position.set(0.24, 0.03, 0.07); eye.layers.set(NOINK); g.add(eye);
      this.ikan.add(g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 28),
        new THREE.MeshBasicMaterial({ color: "#e8f4f2", transparent: true, opacity: 0.75, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, WATER_Y + 0.02, z);
      ring.scale.set(1.4, 1, 1); ring.layers.set(NOINK); this.ikan.add(ring);
    };
    fishAt(-1.5, -5.6, 1.35, 0.5); fishAt(-1.85, -6.5, 1.15, -0.4); fishAt(1.55, -5.3, 1.3, 0.45);
    fishAt(2.0, -6.6, 1.1, -0.5); fishAt(-1.45, -4.7, 1.2, 0.35); fishAt(1.45, -4.45, 1.15, -0.35);
    this.riak = new THREE.Group(); K.add(this.riak);
    for (const [rx, rz, rr] of [[-1.05, -4.9, 0.42], [-1.05, -4.9, 0.66], [-1.05, -4.9, 0.92], [1.7, -5.6, 0.5], [1.7, -5.6, 0.78]] as [number, number, number][]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.018, 8, 36),
        new THREE.MeshBasicMaterial({ color: "#cfe4f2", transparent: true, opacity: 0.7, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.position.set(rx, WATER_Y + 0.02, rz);
      ring.scale.set(1.35, 1, 1); ring.layers.set(NOINK); this.riak.add(ring);
    }
    void SIT_Y; void SIT_Z;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light];
    const night = light === "night";
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI + (night ? 1.55 : 0.55);
    this.sun.color.set(night ? "#d6e4ff" : L.sunCol);
    this.sun.intensity = night ? 2.0 : 2.3;
    this.sun.position.copy(MOON_DIR).multiplyScalar(30).add(new THREE.Vector3(0, 2, -5));
    this.sun.target.position.set(0, 1, -5);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; // C1 TANPA kabut
    scene.background = new THREE.Color(night ? "#0d2036" : light === "golden" ? "#e8a878" : "#a8cce8");
    this.moon.visible = night; this.stars.visible = night;
    (this.teplok.material as THREE.MeshBasicMaterial).color.set(night ? "#ffd98a" : "#8a7a5a");
    this.halo.visible = night;
    // sapu utuh bersandar sampai F11; patah dua statis F12+ (antar-shot)
    this.sapuUtuh.visible = id <= 11;
    this.sapuPatah.visible = id >= 12;
    this.jejak.visible = id === 5;
    this.ikan.visible = id === 2 || id === 11 || id === 13; // ikan ADA; F4 pagi hilang
    this.riak.visible = id === 6 || id === 10;
    this.ember.visible = id === 2 || id === 4 || id === 11 || id === 13;

    const placePakde = (x: number, y: number, z: number, expr: Expr, seed: number,
      opts: { scale?: number; tilt?: number; yawOff?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id)); // C16 kedip penuh
      const key = `F|pakde45|${fkey({ expr, blink, seed, tilt: opts.tilt ?? 0 })}`;
      this.pakde.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, PAKDE45, { mode: "stand", phase: 0, expr, blink, bigEyes: true, light: -2.1, seed, tilt: opts.tilt ?? 0, hideArms: true });
        const sleeve = "#7a8a4a", handC = "#c99067";
        p.line([[276, 712], [262, 950]], "#4a3b2a", 36);
        p.line([[324, 712], [338, 950]], "#4a3b2a", 36);
        p.ell(262, 958, 28, 13, "#2a2018", 3);
        p.ell(338, 958, 28, 13, "#2a2018", 3);
        // tepat 2 lengan tebal tergantung diam — tidak memegang sapu apa pun (C2/C14)
        p.line([[224, 447], [188, 565], [184, 668]], sleeve, 24);
        p.dot(184, 668, 12, handC);
        p.line([[376, 447], [412, 565], [416, 668]], sleeve, 24);
        p.dot(416, 668, 12, handC);
        // sarung kotak statis di pinggang
        p.poly([[238, 640], [362, 640], [372, 742], [228, 742]], "#6e4a3a", 3);
        p.stroke([[268, 642], [264, 740]], 5, "#d8c49a");
        p.stroke([[332, 642], [336, 740]], 5, "#d8c49a");
        p.stroke([[232, 692], [368, 692]], 5, "#d8c49a");
      });
      this.pakde.mesh.visible = true;
      this.pakde.mesh.position.set(x, y, z);
      this.pakde.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z) + (opts.yawOff ?? 0), 0);
      this.pakde.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      this.pakde.mesh.castShadow = false;
    };

    // Perempuan bersisik penunggu tambak: rambut basah panjang, wajah pucat,
    // DUA MATA BESAR GELAP TIDAK berkedip (narasi), tepat 2 lengan tergantung
    // diam dengan sisik perak, gaun teal bersisik (C14/C15).
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof SISIK45,
      opts: { scale?: number; tilt?: number; veil?: boolean; hideArms?: boolean } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = 0; // perempuan bersisik TIDAK berkedip — narasi eksplisit
      const key = `F|sisik45|${fkey({ blink, tilt: opts.tilt ?? 0 })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: "stand", phase: 0, expr: "neutral", blink, bigEyes: true, light: -2.1, seed: 97, tilt: opts.tilt ?? 0, hideLegs: true, hideArms: true });
        if (opts.veil) {
          // gaun teal panjang bersisik menutup badan/kaki
          p.poly([[224, 520], [376, 520], [438, 968], [162, 968]], "#2e6a72", 4);
          for (let row = 0; row < 6; row++) for (let col = 0; col < 5; col++) {
            const sx = 216 + col * 42 + (row % 2) * 20, sy = 590 + row * 62;
            p.stroke([[sx - 18, sy], [sx, sy + 20], [sx + 18, sy]], 4, "#9fd4cc");
          }
          p.poly([[262, 540], [300, 628], [338, 540], [376, 520], [224, 520]], "#d8e8e2", 3); // kerah pucat
          // rambut basah hitam menutup kepala bodyFront (tanpa wajah ganda), menjuntai
          p.poly([[176, 360], [192, 282], [240, 244], [300, 232], [360, 244], [408, 282], [424, 360], [436, 520], [420, 700], [180, 700], [164, 520]], "#0e1a1e", 0);
          p.poly([[214, 374], [238, 324], [268, 308], [300, 302], [332, 308], [362, 324], [386, 374],
            [398, 466], [388, 552], [354, 520], [350, 468], [250, 468], [246, 520], [212, 552], [202, 466]], "#0e1a1e", 4);
          // wajah pucat + DUA MATA BESAR GELAP tanpa kedip + catchlight
          p.ell(300, 448, 67, 79, "#e2efe8", 2.5);
          p.line([[238, 372], [230, 640]], "#0e1a1e", 15, false); // helai rambut basah kiri
          p.line([[362, 372], [370, 640]], "#0e1a1e", 15, false); // helai rambut basah kanan
          p.ell(256, 448, 26, 33, "#10262e", 2.5);
          p.ell(344, 448, 26, 33, "#10262e", 2.5);
          p.dot(251, 439, 3, "#ffffff");
          p.dot(335, 439, 3, "#ffffff");
          p.stroke([[288, 508], [300, 514], [312, 508]], 3, "#5d7d7a");
          // tepat 2 lengan tebal tergantung diam di sisi, kulit bersisik perak
          p.line([[228, 560], [202, 678], [206, 778]], "#b8d8d2", 27);
          p.dot(206, 778, 14, "#e2efe8");
          p.line([[372, 560], [398, 678], [394, 778]], "#b8d8d2", 27);
          p.dot(394, 778, 14, "#e2efe8");
          // sisik perak di kedua lengan
          for (const [ax, ay] of [[214, 610], [206, 668], [206, 726], [386, 610], [394, 668], [394, 726]] as [number, number][]) {
            p.stroke([[ax - 13, ay], [ax, ay + 15], [ax + 13, ay]], 4, "#eef6f2");
            p.stroke([[ax - 13, ay + 22], [ax, ay + 37], [ax + 13, ay + 22]], 4, "#7fb8b0");
          }
        }
      });
      a.mesh.visible = true;
      a.mesh.position.set(x, y, z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
      a.mesh.scale.set(opts.scale ?? 1, opts.scale ?? 1, opts.scale ?? 1);
      a.mesh.castShadow = false;
    };
    const showSisik = id === 7 || id === 8 || id === 9 || id === 10;
    if (showSisik) {
      // posisi per flight diatur di switch bawah lewat place() ulang tidak perlu:
      // switch memanggil place dengan koordinat flight masing-masing.
    }

    this.pakde.mesh.visible = false;
    this.sisik.mesh.visible = false;
    switch (id) {
      case 1: placePakde(-0.18, DIKE_Y, -4.55, "nervous", 61, { scale: 0.98, yawOff: 0.25 }); break; // hook: pondok + sapu bersandar latar
      case 2: placePakde(-0.15, DIKE_Y, -4.6, "neutral", 61, { scale: 0.98, yawOff: -0.2 }); break; // sore memberi makan, ikan menyambar
      case 3: placePakde(-0.02, 1.02, -6.55, "nervous", 61, { scale: 0.92, yawOff: 0.2 }); break; // teras pondok, sapu bersandar di sampingnya
      case 4: placePakde(-0.3, DIKE_Y, -4.6, "shock", 61, { scale: 0.98 }); break; // pagi sunyi, ember pakan tak disambar
      case 5: placePakde(0.52, DIKE_Y, -4.35, "shock", 61, { scale: 0.92, yawOff: -0.3 }); break; // jejak menuju pondok
      case 6: placePakde(0.35, DIKE_Y, -4.6, "nervous", 61, { scale: 0.98, yawOff: 0.35 }); break; // menunggu, air beriak
      case 7: place(this.sisik, 0, DIKE_Y, -4.55, SISIK45, { veil: true, hideArms: true, scale: 1.06 }); break; // close perempuan bersisik
      case 8: placePakde(-0.55, DIKE_Y, -4.7, "nervous", 61, { scale: 0.92, yawOff: 0.3 });
        place(this.sisik, 0.55, DIKE_Y, -4.85, SISIK45, { veil: true, hideArms: true, scale: 0.96 }); break;
      case 9: placePakde(-0.5, DIKE_Y, -4.6, "nervous", 61, { scale: 0.94, yawOff: 0.3 });
        place(this.sisik, 0.58, DIKE_Y, -4.85, SISIK45, { veil: true, hideArms: true, scale: 0.96 }); break; // Pakde berjanji
      case 10: placePakde(0.45, DIKE_Y, -4.5, "shock", 61, { scale: 0.94, yawOff: -0.35 });
        place(this.sisik, -0.85, WATER_Y - 0.42, -4.9, SISIK45, { veil: true, hideArms: true, scale: 1.0 }); break; // masuk air sebatas pinggang, riak tanpa cipratan
      case 11: placePakde(-0.2, DIKE_Y, -4.6, "neutral", 61, { scale: 0.98 }); break; // pagi penuh ikan lagi
      case 12: placePakde(0.55, DIKE_Y, -4.55, "shock", 61, { scale: 0.94, yawOff: -0.3 }); break; // sapu patah dua di pematang
      case 13: placePakde(-0.25, DIKE_Y, -4.6, "neutral", 61, { scale: 0.98 }); break; // sore, tak menyapu malam lagi
      case 14: placePakde(-0.02, 1.02, -6.55, "shock", 61, { scale: 0.92, yawOff: 0.2 }); break; // tengah malam, suara sapu padahal patah
    }
    this.pool.flush();
    if (this.pakde.mesh.visible) this.pakde.bind();
    if (this.sisik.mesh.visible) this.sisik.bind();
    return this.focusFor(id);
  }

  private focusFor(id: number) {
    switch (id) {
      case 3: case 14: return this.focus.set(0.6, 1.7, -6.6);
      case 7: return this.focus.set(0, 1.7, -4.55);
      case 12: return this.focus.set(0, 0.8, -4.3);
      default: return this.focus.set(0, 1.3, -5.2);
    }
  }
}
