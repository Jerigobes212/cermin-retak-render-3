// Dunia "Tanjakan Emen" (Stok 50 Ep 29): tanjakan jalan tanah curam di malam
// larut — pohon condong ke jalan, papan nama tanjakan, batu nisan tepi jalan,
// ambulans putih bergaris merah — + interior kabin ambulans (x=40: dashboard,
// kursi sopir + kursi penumpang, kaca depan menghadap tanjakan). Pagi F10 memakai
// kabin yang sama dengan cahaya pagi keemasan.
// ANTI-DEFECT: TANPA kabut kartu apa pun (C1); TANPA prop dipegang (daftar
// penumpang STATIS di kursi kosong, C2); TANPA cone cahaya (C3 — lampu ambulans
// hanya pool cahaya rata di tanah + glow kecil di lampu); Emen hilang = kursi
// penumpang KOSONG (bukan efek vanish); nama "Emen" sama persis di batu nisan
// dan baris bawah daftar penumpang. Emen: wajah pucat 2 mata besar (C15) +
// tepat 2 lengan tebal overlay (C14, hideArms). Kaki duduk terlihat (C10).
// ANTI-TEMPLATE: tanjakan + kabin ambulans — beda dari lobi Ep 28, kamar
// kolektor Ep 27, alun-alun Ep 26.
import * as THREE from "three";
import { Pen, bodyFront, PAKDE, EMEN, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, SU } from "./dcast";
import { FPS, lightForFlight, smooth, blinkForFlight, BlinkProfile } from "./story";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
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

// ---- layout eksterior: jalan tanah naik ke -z (tanjakan), permukaan jalan
// y = roadY(z); ambulans parkir menghadap turun (+z) di (-0,9,-6); Emen di
// tepi kanan (1,9,-8) bawah pohon condong; batu nisan (2,2,-4,5) di rumput.
// Interior kabin di x=40: kursi z=-4,0 (SIT_Z), telapak di lantai kabin y=0.
const roadY = (z: number) => -0.14 * z - 0.7;
const AMB = { x: -0.9, z: -6 };
const EMEN_SPOT = { x: 1.9, z: -8 };
const NISAN = { x: 2.2, z: -4.5 };
const CABX = 40;
const SIT_Y = 0;
const SIT_Z = -4.0;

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
const MOON_DIR = new THREE.Vector3(-0.20, 0.22, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.25, 0.12, 0.9).normalize();

/** jalan tanah: coklat hangat, dua jejak roda gelap, kerikil, rumput di tepi */
const dirtTex = () => ctex("dirtRoad29", 512, 1024, (g, r) => {
  g.fillStyle = "#6e5138"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 40; i++) {
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 90, dark = r() > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(46,30,16,0.35)" : "rgba(140,105,70,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (const tx of [128, 384]) {
    const gr = g.createLinearGradient(tx - 55, 0, tx + 55, 0);
    gr.addColorStop(0, "rgba(30,20,12,0)"); gr.addColorStop(0.5, "rgba(30,20,12,0.55)"); gr.addColorStop(1, "rgba(30,20,12,0)");
    g.fillStyle = gr; g.fillRect(tx - 55, 0, 110, 1024);
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(190,165,130,0.28)" : "rgba(40,28,18,0.35)";
    g.fillRect(r() * 512, r() * 1024, 2 + r() * 4, 2 + r() * 3);
  }
  for (const ex of [0, 512]) {
    const gr = g.createLinearGradient(ex, 0, ex + (ex === 0 ? 60 : -60), 0);
    gr.addColorStop(0, "rgba(40,60,30,0.8)"); gr.addColorStop(1, "rgba(40,60,30,0)");
    g.fillStyle = gr; g.fillRect(ex === 0 ? 0 : 452, 0, 60, 1024);
  }
});
const barkTex = () => ctex("bark29", 256, 512, (g, r) => {
  g.fillStyle = "#46543a"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(110,138,84,0.65)" : "rgba(28,38,20,0.65)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
});
/** batu nisan tua: batu abu berlumut, ukiran nama EMEN besar + garis ukir kecil */
const nisanTex = () => ctex("nisanEmen", 512, 640, (g, r) => {
  g.fillStyle = "#8a8d84"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 60; i++) {
    const x = r() * 512, y = r() * 640, rad = 15 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() > 0.45 ? "rgba(70,90,55,0.35)" : "rgba(50,52,48,0.30)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(40,42,38,0.7)"; g.lineWidth = 6; g.strokeRect(36, 36, 440, 568);
  g.fillStyle = "#2e302c"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 118px Arial";
  g.fillText("EMEN", 256, 250);
  g.fillRect(120, 350, 272, 7);
  g.font = "bold 44px Arial";
  g.fillText("SOPIR", 256, 430);
  g.fillRect(170, 500, 172, 6);
});
/** daftar penumpang: kertas putih bergaris, judul, nama-nama, baris bawah EMEN */
const daftarTex = () => ctex("daftarPenumpang", 512, 640, (g) => {
  g.fillStyle = "#f2ecd8"; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#3a3428"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 46px Arial";
  g.fillText("DAFTAR", 256, 62);
  g.fillText("PENUMPANG", 256, 118);
  g.fillRect(60, 158, 392, 5);
  g.textAlign = "left"; g.font = "bold 40px Arial";
  const names = ["1.  BU SARI", "2.  PAK RT", "3.  DEWI", "4.  —", "5.  —"];
  names.forEach((n, i) => {
    g.fillStyle = "#5a5244";
    g.fillText(n, 70, 220 + i * 62);
    g.fillStyle = "rgba(90,82,68,0.35)"; g.fillRect(60, 248 + i * 62, 392, 3);
  });
  g.fillStyle = "#8a1e1e"; g.font = "bold 52px Arial";
  g.fillText("6.  EMEN", 70, 220 + 5 * 62);
  g.fillStyle = "rgba(138,30,30,0.5)"; g.fillRect(60, 248 + 5 * 62, 392, 4);
});
/** papan nama tanjakan di tepi jalan */
const signTex = () => ctex("papanTanjakan", 1024, 384, (g) => {
  g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, 1024, 384);
  g.strokeStyle = "#e8e4da"; g.lineWidth = 12; g.strokeRect(20, 20, 984, 344);
  g.fillStyle = "#f2ecd8"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 118px Arial";
  g.fillText("TANJAKAN", 512, 120);
  g.fillText("EMEN", 512, 262);
});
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
  private emen = new Actor(this.root);
  private pakde = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private headLight: THREE.PointLight; private cabLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private passTrees = new THREE.Group(); // pohon lewat di kaca kabin (F6)
  private daftar: THREE.Mesh; // daftar penumpang statis di kursi (F10)
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, L = LIGHTS.night, K = LOOK.night;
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
    // lampu depan ambulans: titik hangat di hidung ambulans (pool di tanah, BUKAN cone)
    this.headLight = new THREE.PointLight("#ffd9a0", 10, 13, 1.6);
    this.headLight.position.set(AMB.x, roadY(AMB.z) + 0.8, AMB.z + 2.6);
    R.add(this.headLight);
    // lampu kabin kecil (dashboard) — wajah di kabin terbaca di malam
    this.cabLight = new THREE.PointLight("#ffd9a0", 5, 9, 1.5);
    this.cabLight.position.set(CABX, 1.9, -4.6);
    R.add(this.cabLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- tanah rumput + jalan tanah TANJAKAN (bidang miring naik ke -z) ----
    const gtex = grassHD(); rep(gtex, 160, 160);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600),
      lam("ground29", () => ({ map: gtex, color: "#33422f" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -1.9, -10); ground.receiveShadow = true;
    R.add(ground);
    const dtex = dirtTex(); rep(dtex, 1, 3);
    const road = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 38),
      lam("road29", () => ({ map: dtex, color: "#ffffff" })));
    road.position.set(0, roadY(-9) - 0.06, -9);
    road.rotation.x = Math.atan(0.14);
    road.receiveShadow = true; road.castShadow = false;
    R.add(road);
    // bahu rumput miring mengikuti tanjakan (kiri-kanan jalan)
    for (const sx of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 38),
        lam("bank29", () => ({ map: gtex, color: "#3a4c34" })));
      bank.position.set(sx * 6.0, roadY(-9) - 0.16, -9);
      bank.rotation.x = Math.atan(0.14);
      bank.receiveShadow = true; bank.castShadow = false;
      R.add(bank);
    }
    // bukit gelap di ujung tanjakan (siluet latar, vanishing point jalan)
    const hillM = new THREE.MeshBasicMaterial({ color: "#24382c" });
    const hill = new THREE.Mesh(new THREE.SphereGeometry(26, 16, 10), hillM);
    hill.position.set(-6, -4, -52); hill.scale.set(1.4, 0.55, 1); hill.castShadow = false;
    R.add(hill);
    const hill2 = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 10), new THREE.MeshBasicMaterial({ color: "#2a4232" }));
    hill2.position.set(16, -5, -46); hill2.scale.set(1.3, 0.5, 1); hill2.castShadow = false;
    R.add(hill2);

    // ---- pohon-pohon tepi jalan (condong; castShadow=false — bayangan panjang
    // bulan rendah terbaca pita, pelajaran C13) ----
    const barkM = lam("bark29m", () => ({ map: barkTex(), color: "#ffffff" }));
    const leafMats = [new THREE.MeshBasicMaterial({ color: "#2e5a26" }), new THREE.MeshBasicMaterial({ color: "#3a6a2e" })];
    const mkTree = (x: number, z: number, lean: number, s: number, parent: THREE.Object3D = R, baseY?: number) => {
      const g = new THREE.Group();
      const y0 = baseY ?? roadY(z) - 0.05;
      const top = new THREE.Vector3(lean * 1.05 * s, 4.6 * s, 0);
      const trunk = new THREE.Mesh(branchGeo(new THREE.Vector3(0, -1.4, 0), top, 0.22 * s), barkM);
      trunk.castShadow = false; trunk.receiveShadow = true;
      g.add(trunk);
      const br = new THREE.Mesh(branchGeo(top.clone().multiplyScalar(0.72), new THREE.Vector3(top.x + lean * 1.6 * s, 5.4 * s, 0.5 * s), 0.1 * s), barkM);
      br.castShadow = false;
      g.add(br);
      [[top.x, 5.6 * s, 0, 1.9 * s], [top.x + lean * 1.5 * s, 5.9 * s, 0.4 * s, 1.4 * s], [top.x - lean * 0.9 * s, 6.2 * s, -0.3 * s, 1.3 * s]].forEach(([cx, cy, cz, r], ci) => {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMats[ci % 2]);
        c.position.set(cx, cy, cz); c.scale.y = 0.66; c.castShadow = false;
        g.add(c);
      });
      g.position.set(x, y0, z);
      parent.add(g);
      return g;
    };
    // pohon condong utama di atas Emen (condong ke jalan, -x)
    mkTree(3.5, -9.2, -1, 1.05);
    mkTree(-3.4, -12, 1, 1.0);
    mkTree(3.6, -15, -1, 1.25);
    mkTree(-3.8, -19, 1, 1.35);
    mkTree(4.2, -23, -1, 1.5);
    mkTree(-4.4, -3.5, 1, 0.9);
    // semak + rumput liar tepi jalan
    const bushM = new THREE.MeshBasicMaterial({ color: "#22401e" });
    for (const [bx, bz, br2] of [[2.9, -5.6, 0.5], [-2.9, -8.5, 0.55], [3.0, -11, 0.6], [-3.1, -15.5, 0.6], [2.7, -6.8, 0.35]] as const) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br2, 10, 8), bushM);
      b.position.set(bx, roadY(bz) + br2 * 0.45, bz); b.scale.y = 0.7; b.castShadow = false;
      R.add(b);
    }

    // ---- papan nama TANJAKAN EMEN (kiri jalan, statis) ----
    const postM = lam("signPost29", () => ({ map: planksHD(), color: "#5a4630" }));
    for (const px of [-3.15, -1.95]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.0, 0.09), postM);
      post.position.set(px, roadY(-10.5) + 1.0, -10.5); post.castShadow = false;
      R.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.64, 0.06),
      new THREE.MeshBasicMaterial({ map: signTex() }));
    board.position.set(-2.55, roadY(-10.5) + 1.85, -10.5);
    board.rotation.y = 0.18; board.castShadow = false;
    R.add(board);

    // ---- batu nisan tua di rumput liar (nama EMEN — sama dengan daftar) ----
    const nisan = new THREE.Group();
    const stoneM = new THREE.MeshLambertMaterial({ color: "#7e8178" });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, 0.14), stoneM);
    slab.position.set(0, 0.48, 0); slab.castShadow = false; slab.receiveShadow = true;
    nisan.add(slab);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.88),
      new THREE.MeshBasicMaterial({ map: nisanTex() }));
    face.position.set(0, 0.5, 0.075);
    nisan.add(face);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.4), stoneM);
    base.position.set(0, 0.08, 0); base.castShadow = false; base.receiveShadow = true;
    nisan.add(base);
    nisan.position.set(NISAN.x, roadY(NISAN.z) - 0.02, NISAN.z);
    nisan.rotation.y = -0.12; nisan.rotation.z = 0.03; // miring tua sedikit
    R.add(nisan);

    // ---- ambulans eksterior: bodi putih, garis merah, palang merah, lampu ----
    const amb = new THREE.Group();
    const whiteM = new THREE.MeshBasicMaterial({ color: "#e9e7e0" });
    const redM = new THREE.MeshBasicMaterial({ color: "#c22e2e" });
    const glassM = new THREE.MeshBasicMaterial({ color: "#22384a" });
    const darkM = new THREE.MeshLambertMaterial({ color: "#1a1a1c" });
    const body = new THREE.Mesh(boxGeo(V(-0.95, 0.45, -2.3), V(0.95, 2.15, 1.5)), whiteM);
    body.castShadow = false; body.receiveShadow = true;
    amb.add(body);
    const nose = new THREE.Mesh(boxGeo(V(-0.92, 0.45, 1.5), V(0.92, 1.25, 2.3)), whiteM);
    nose.castShadow = false;
    amb.add(nose);
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.85), glassM);
    shield.position.set(0, 1.62, 1.52); shield.rotation.x = -0.18;
    amb.add(shield);
    for (const sx of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 4.55), redM);
      stripe.position.set(sx * 0.965, 1.05, -0.4); stripe.castShadow = false;
      amb.add(stripe);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), glassM);
      win.position.set(sx * 0.965, 1.68, 0.55); win.rotation.y = sx * Math.PI / 2;
      amb.add(win);
      const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), glassM);
      win2.position.set(sx * 0.965, 1.7, -1.35); win2.rotation.y = sx * Math.PI / 2;
      amb.add(win2);
      // palang merah di sisi bodi
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.2), redM);
      crossV.position.set(sx * 0.97, 1.62, -0.55); crossV.castShadow = false;
      amb.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.62), redM);
      crossH.position.set(sx * 0.97, 1.62, -0.55); crossH.castShadow = false;
      amb.add(crossH);
      for (const wz of [1.55, -1.55]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), darkM);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(sx * 0.88, 0.42, wz); wheel.castShadow = false;
        amb.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 12),
          new THREE.MeshLambertMaterial({ color: "#9aa0a6" }));
        hub.rotation.z = Math.PI / 2; hub.position.set(sx * 0.88, 0.42, wz); hub.castShadow = false;
        amb.add(hub);
      }
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.05),
      new THREE.MeshLambertMaterial({ color: "#3a3f45" }));
    grille.position.set(0, 0.78, 2.32); grille.castShadow = false;
    amb.add(grille);
    // lampu depan menyala + glow kecil (tanpa cone)
    for (const sx of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.3) }));
      lamp.position.set(sx * 0.62, 0.92, 2.32);
      amb.add(lamp);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.9, 1.35, 0.65), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
      glow.position.set(sx * 0.62, 0.92, 2.45); glow.scale.setScalar(1.15); glow.layers.set(NOINK);
      amb.add(glow);
    }
    // lampu atap merah-biru kecil
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.35, 0.3) }));
    barR.position.set(-0.3, 2.24, 0.9); barR.castShadow = false;
    amb.add(barR);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.5, 2.2) }));
    barB.position.set(0.3, 2.24, 0.9); barB.castShadow = false;
    amb.add(barB);
    amb.position.set(AMB.x, roadY(AMB.z), AMB.z);
    amb.rotation.x = Math.atan(0.14); // bodi mengikuti kemiringan tanjakan
    R.add(amb);
    // pool cahaya lampu di tanah depan ambulans (rata, BUKAN cone — C3)
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.85, 0.45), transparent: true, opacity: 0.34, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2 + Math.atan(0.14);
    pool.position.set(AMB.x, roadY(AMB.z + 3.6) + 0.05, AMB.z + 3.6);
    pool.scale.set(1, 1.5, 1); pool.layers.set(NOINK); pool.renderOrder = 2;
    R.add(pool);

    // ---- interior kabin ambulans (x=40) ----
    const cab = new THREE.Group();
    const cabWallM = new THREE.MeshBasicMaterial({ color: "#574c3e" });
    const cabDarkM = new THREE.MeshLambertMaterial({ color: "#2c2822" });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 5.4), cabDarkM);
    floor.position.set(0, -0.04, -3.4); floor.receiveShadow = true; floor.castShadow = false;
    cab.add(floor);
    // dashboard + panel
    const dash = new THREE.Mesh(boxGeo(V(-1.35, 0.72, -5.9), V(1.35, 1.18, -5.25)), cabWallM);
    dash.castShadow = false; dash.receiveShadow = true;
    cab.add(dash);
    const dashTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 0.75),
      new THREE.MeshLambertMaterial({ color: "#5d5346" }));
    dashTop.position.set(0, 1.2, -5.55); dashTop.castShadow = false;
    cab.add(dashTop);
    for (const gx of [-0.85, -0.5]) {
      const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.1, 0.6) }));
      gauge.position.set(gx, 1.02, -5.24);
      cab.add(gauge);
    }
    // setir statis di depan Pakde (tidak dipegang — tangan di pangkuan)
    const wheelT = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 24), cabDarkM);
    wheelT.position.set(-0.55, 1.02, -5.05); wheelT.rotation.x = -0.5; wheelT.castShadow = false;
    cab.add(wheelT);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), cabDarkM);
    column.position.set(-0.55, 0.88, -5.2); column.rotation.x = 0.9; column.castShadow = false;
    cab.add(column);
    // pilar kaca depan + atap kabin + kaca spion tengah
    for (const sx of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), cabWallM);
      pillar.position.set(sx * 1.32, 1.85, -5.7); pillar.rotation.x = 0.22; pillar.castShadow = false;
      cab.add(pillar);
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 4.6), cabWallM);
      sideWall.position.set(sx * 1.7, 1.3, -3.6); sideWall.castShadow = false; sideWall.receiveShadow = true;
      cab.add(sideWall);
      const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), glassM);
      sideWin.position.set(sx * 1.64, 1.85, -4.7); sideWin.rotation.y = -sx * Math.PI / 2;
      cab.add(sideWin);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 4.8), cabWallM);
    roof.position.set(0, 2.62, -3.7); roof.castShadow = false;
    cab.add(roof);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.05),
      new THREE.MeshBasicMaterial({ color: "#546e78" }));
    mirror.position.set(0, 2.32, -5.62); mirror.castShadow = false;
    cab.add(mirror);
    // kursi sopir + kursi penumpang (sandaran + alas; alas top 0,34 = tinggi duduk)
    const seatM = new THREE.MeshBasicMaterial({ color: "#6e453c" });
    const seatM2 = new THREE.MeshBasicMaterial({ color: "#86564a" });
    for (const sx of [-0.55, 0.6]) {
      const cushion = new THREE.Mesh(boxGeo(V(sx - 0.42, 0.26, -4.52), V(sx + 0.42, 0.34, -4.06)), seatM2);
      cushion.castShadow = false; cushion.receiveShadow = true;
      cab.add(cushion);
      const backrest = new THREE.Mesh(boxGeo(V(sx - 0.42, 0.34, -4.62), V(sx + 0.42, 1.35, -4.42)), seatM);
      backrest.castShadow = false; backrest.receiveShadow = true;
      cab.add(backrest);
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.4), cabDarkM);
      pedestal.position.set(sx, 0.13, -4.15); pedestal.castShadow = false;
      cab.add(pedestal);
    }
    // daftar penumpang STATIS tergeletak di kursi penumpang (F10 saja terlihat)
    this.daftar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78),
      new THREE.MeshBasicMaterial({ map: daftarTex() }));
    this.daftar.position.set(0.6, 0.62, -4.2);
    this.daftar.rotation.x = -0.42;
    this.daftar.visible = false;
    cab.add(this.daftar);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.84, 0.03),
      new THREE.MeshLambertMaterial({ color: "#7a5a34" }));
    clip.position.set(0.6, 0.6, -4.23); clip.rotation.x = -0.42; clip.castShadow = false;
    clip.name = "daftarClip";
    cab.add(clip);
    cab.position.set(CABX, 0, 0);
    R.add(cab);
    this.daftar.userData.clip = clip;
    // pemandangan lewat kaca depan kabin: jalan tanjakan + pool lampu + pohon
    const cabRoadTex = dirtTex(); rep(cabRoadTex, 1, 3);
    const cabRoad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 34),
      lam("cabRoad29", () => ({ map: cabRoadTex, color: "#ffffff" })));
    cabRoad.position.set(CABX, roadY(-16) - 0.55, -16);
    cabRoad.rotation.x = Math.atan(0.14);
    cabRoad.receiveShadow = true; cabRoad.castShadow = false;
    R.add(cabRoad);
    const cabPool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.85, 0.45), transparent: true, opacity: 0.36, depthWrite: false }));
    cabPool.rotation.x = -Math.PI / 2 + Math.atan(0.14);
    cabPool.position.set(CABX, roadY(-10) - 0.42, -10);
    cabPool.scale.set(1, 1.6, 1); cabPool.layers.set(NOINK); cabPool.renderOrder = 2;
    R.add(cabPool);
    for (const sx of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 34),
        lam("cabBank29", () => ({ map: gtex, color: "#3a4c34" })));
      bank.position.set(CABX + sx * 6.0, roadY(-16) - 0.65, -16);
      bank.rotation.x = Math.atan(0.14);
      bank.receiveShadow = true; bank.castShadow = false;
      R.add(bank);
    }
    // pohon-pohon yang "lewat" saat ambulans turun (F6 menggeser grup ini)
    for (let i = 0; i < 6; i++) {
      const sx = i % 2 === 0 ? -1 : 1;
      mkTree(CABX + sx * (3.4 + (i % 3) * 0.5), -9 - i * 4.5, -sx, 1.0 + (i % 3) * 0.15,
        this.passTrees, roadY(-9 - i * 4.5) - 0.55);
    }
    R.add(this.passTrees);
  }

  private exprPakde(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral";
      case 5: return "nervous";
      case 6: return "nervous";
      case 7: return "shock";
      case 8: return "nervous";
      case 10: return f < 2630 ? "neutral" : "shock";
      default: return "neutral";
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, light = lightForFlight(id), L = LIGHTS[light], K = LOOK[light];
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
    const night = light === "night";
    this.headLight.intensity = night ? 10 : 0;
    this.cabLight.intensity = night ? 5 : 2.5;
    // pohon lewat di kaca: hanya bergerak di F6 (ambulans turun), diam lainnya
    this.passTrees.position.z = id === 6 ? ((f - 1267) / FPS) * 1.15 % 9 : 0;
    // daftar penumpang hanya di pagi F10
    this.daftar.visible = id === 10;
    (this.daftar.userData.clip as THREE.Mesh).visible = id === 10;

    type Pose = "wave" | "point" | "lap" | "hang";
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof PAKDE, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; pose?: Pose; wavePh?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const pose = opts.pose ?? "hang";
      const wv = opts.wavePh ?? 0;
      const key = `F|${outfit === EMEN ? "eme" : "pak"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, pose, wv: q(wv, 24) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // LENGAN EMEN (C14): tepat 2 lengan TEBAL (24u) overlay, hideArms:true
          // mematikan lengan tipis bodyFront. Pose: wave (melambai), point
          // (menunjuk turun), lap (di pangkuan saat duduk), hang (tergantung).
          // Warna lengan = jaket lama lebih terang supaya terbaca di badan.
          const armC = "#8a7554", handC = "#e8dcc4";
          if (pose === "lap") {
            p.line([[215, 600], [235, 700], [262, 778]], armC, 24);
            p.line([[385, 600], [365, 700], [338, 778]], armC, 24);
            p.dot(262, 778, 12, handC);
            p.dot(338, 778, 12, handC);
          } else if (pose === "wave") {
            const wx = Math.sin(wv) * 26;
            p.line([[224, 447], [188, 555], [182, 652]], armC, 24);
            p.dot(182, 652, 12, handC);
            p.line([[376, 447], [438 + wx * 0.5, 372], [452 + wx, 262]], armC, 24);
            p.dot(452 + wx, 262, 13, handC);
          } else if (pose === "point") {
            p.line([[224, 447], [188, 555], [182, 652]], armC, 24);
            p.dot(182, 652, 12, handC);
            p.line([[376, 447], [462, 505], [532, 572]], armC, 24);
            p.dot(532, 572, 12, handC);
          } else {
            p.line([[224, 447], [188, 555], [182, 652]], armC, 24);
            p.dot(182, 652, 12, handC);
            p.line([[376, 447], [412, 555], [418, 652]], armC, 24);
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

    // ---- Pakde: F2/F5/F6/F7 duduk sopir di kabin; F8 berdiri di batu nisan;
    // F10 duduk pagi di samping daftar ----
    const showPakde = id === 2 || id === 5 || id === 6 || id === 7 || id === 8 || id === 10;
    this.pakde.mesh.visible = showPakde;
    if (showPakde) {
      if (id === 8) {
        place(this.pakde, 1.15, roadY(-4.3), -4.3, PAKDE, this.exprPakde(id, f), 71,
          { mode: "stand", tilt: 6 });
      } else {
        place(this.pakde, CABX - 0.55, SIT_Y, SIT_Z, PAKDE, this.exprPakde(id, f), 71,
          { mode: "sit", tilt: id === 7 ? -6 : id === 10 ? 7 : 2 });
      }
    }
    // ---- Emen: F1/F3/F11 melambai tepi jalan; F4 berjalan ke pintu lalu
    // menunjuk; F5/F6 duduk kursi penumpang diam menatap lurus ----
    const showEmen = id === 1 || id === 3 || id === 4 || id === 5 || id === 6 || id === 11;
    this.emen.mesh.visible = showEmen;
    if (showEmen) {
      if (id === 5 || id === 6) {
        place(this.emen, CABX + 0.6, SIT_Y, SIT_Z, EMEN, "neutral", 83,
          { mode: "sit", shroudVeil: true, hideArms: true, pose: "lap" });
      } else if (id === 4) {
        // berjalan pelan dari tepi jalan ke pintu ambulans (f700-880), lalu
        // berhenti dan menunjuk ke bawah tanjakan (f880+)
        const u = smooth((f - 712) / 168);
        const ex = EMEN_SPOT.x + (0.55 - EMEN_SPOT.x) * u;
        const ez = EMEN_SPOT.z + (-5.4 - EMEN_SPOT.z) * u;
        const walking = f < 880;
        place(this.emen, ex, roadY(ez), ez, EMEN, "neutral", 83,
          { mode: walking ? "stroll" : "stand", phase: (f - 700) / 28, shroudVeil: true, hideArms: true, pose: walking ? "hang" : "point" });
      } else {
        place(this.emen, EMEN_SPOT.x, roadY(EMEN_SPOT.z), EMEN_SPOT.z, EMEN, "neutral", 83,
          { mode: "stand", shroudVeil: true, hideArms: true, pose: "wave", wavePh: t * 3.4 });
      }
    }
    this.pool.flush();
    if (showEmen) this.emen.bind();
    if (showPakde) this.pakde.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(EMEN_SPOT.x, roadY(EMEN_SPOT.z) + 1.1, EMEN_SPOT.z);
      case 2: return this.focus.set(CABX - 0.4, 1.0, SIT_Z);
      case 3: return this.focus.set(EMEN_SPOT.x, roadY(EMEN_SPOT.z) + 1.1, EMEN_SPOT.z);
      case 4: return this.focus.set(0.6, 1.1, -6);
      case 5: return this.focus.set(CABX + 0.1, 1.0, SIT_Z);
      case 6: return this.focus.set(CABX + 0.6, 1.0, SIT_Z);
      case 7: return this.focus.set(CABX + 0.3, 1.0, SIT_Z);
      case 8: return this.focus.set(1.6, 0.9, NISAN.z);
      case 9: return this.focus.set(NISAN.x, roadY(NISAN.z) + 0.6, NISAN.z);
      case 10: return this.focus.set(CABX + 0.45, 0.85, SIT_Z);
      case 11: return this.focus.set(EMEN_SPOT.x, roadY(EMEN_SPOT.z) + 1.1, EMEN_SPOT.z);
      default: return this.focus.set(0, 1.2, -7);
    }
  }
}
