// Dunia "Jangan Menunjuk Kuburan" (Stok 50 Ep 31): lapangan bola desa —
// rumput bergaris putih + lingkaran tengah, gawang putih di kiri jauh, pagar
// kawat, kuburan tua berpohon kamboja di seberang pagar (kanan), bangku
// cadangan beratap dugout di tengah, tiang lampu lapangan di kanan, mesin
// pemotong rumput merah STATIS di tanah. Waktu: sore keemasan -> malam lampu
// lapangan -> pagi keemasan (satu lokasi, cahaya berubah).
// ANTI-DEFECT: TANPA kabut kartu apa pun (C1); TANPA prop dipegang (C2 —
// mesin pemotong statis, tangan Mang Udin tidak pernah menyentuhnya); TANPA
// cone cahaya (C3 — lampu lapangan hanya glow kecil + pool rata di tanah).
// Pocong: wajah 2 mata besar gelap (C15) + tepat 2 lengan pangkuan (C14,
// hideArms), hem kafan di atas bangku, 0 kaki stik (hideLegs, C10). Mang
// Udin: tepat 2 lengan tebal overlay (hideArms) — pose menunjuk / jari
// kebas STATIS / menurunkan tangan; kaki duduk terlihat F9 (C10).
// Bayangan gelap-halus-sejajar-menempel (C13): castShadow mati di caster
// besar, contact shadow elips gelap di bawah bangku/mesin/nisan.
// ANTI-TEMPLATE: lapangan bola + kuburan seberang pagar — beda dari tambak
// Ep 30, tanjakan Ep 29, lobi Ep 28.
import * as THREE from "three";
import { bodyFront, UDIN, POCONG, Expr } from "./toon";
import { lam, V, boxGeo } from "./build";
import { ctex, grassHD, cloudHD, rep, planksHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor } from "./dcast";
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

// ---- layout: bangku cadangan dugout z=-4,3 (seat top y=0,34, tepi depan
// z=-4,025); pocong duduk x=0,9, Mang Udin duduk x=-1,0; pagar kawat z=-7
// (segmen kanan x>=0, kuburan di baliknya), gawang kiri jauh, lampu kanan.
const BENCH = { x: 0, z: -4.3, seatY: 0.3 };
const POCONG_X = 0.9;
const SIT_Y = 0;
const SIT_Z = BENCH.z + 0.3; // -4.0, di DEPAN tepi depan bangku (-4,025)
const FENCE_Z = -7;
const LAMP = { x: 4.3, z: -6 };
const MOWER = { x: -1.58, z: -3.45 };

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
const MOON_DIR = new THREE.Vector3(-0.02, 0.30, -0.8).normalize();
const SUN_DIR_GOLDEN = new THREE.Vector3(0.30, 0.10, -0.85).normalize();

/** pagar kawat: pola belah ketupat tipis di atas transparan */
const chainTex = () => ctex("chainlink31", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(190,200,205,0.9)"; g.lineWidth = 3;
  for (let i = -8; i < 16; i++) {
    g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 256, 256); g.stroke();
    g.beginPath(); g.moveTo(i * 32 + 256, 0); g.lineTo(i * 32, 256); g.stroke();
  }
});
/** jaring gawang: kotak-kotak putih tipis */
const netTex = () => ctex("goalNet31", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(235,238,240,0.85)"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke();
  }
});
const barkTex = () => ctex("bark31", 256, 512, (g, r) => {
  g.fillStyle = "#4a4238"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 512, len = 40 + r() * 120;
    g.strokeStyle = r() > 0.5 ? "rgba(140,128,105,0.65)" : "rgba(35,30,24,0.65)";
    g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + len); g.stroke();
  }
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
  private pocong = new Actor(this.root);
  private udin = new Actor(this.root);
  private hemi: THREE.HemisphereLight; private moon: THREE.DirectionalLight;
  private floodLight: THREE.PointLight; private benchLight: THREE.PointLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1a3247", 30, 420);
  private moonDisc: THREE.Sprite; private moonHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private lampGlow: THREE.Sprite[] = [];
  private lampPool: THREE.Mesh;
  private tracks = new THREE.Group(); // jejak lompatan pagi (F12-F13)
  private focus = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor() {
    const R = this.root, K = LOOK.night;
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
    // lampu lapangan: titik hangat di kepala tiang (pool di tanah, BUKAN cone)
    this.floodLight = new THREE.PointLight("#ffd9a0", 13, 20, 1.6);
    this.floodLight.position.set(LAMP.x, 5.2, LAMP.z + 0.4);
    R.add(this.floodLight);
    // cahaya hangat lembut di depan bangku supaya wajah terbaca malam
    this.benchLight = new THREE.PointLight("#ffd9a0", 1.6, 10, 1.5);
    this.benchLight.position.set(0, 2.3, -1.8);
    R.add(this.benchLight);
    const cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, K.cloud));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4, d = 560 + (i % 3) * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudMaps[i % 4], color: new THREE.Color(0.85, 0.9, 1.0), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const w = 120 + (i % 3) * 50;
      m.position.set(Math.cos(a) * d, 190 + (i % 3) * 40, Math.sin(a) * d - 10); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- tanah rumput lapangan + garis putih + lingkaran tengah ----
    const gtex = grassHD(); rep(gtex, 90, 90);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500),
      lam("ground31", () => ({ map: gtex, color: "#3d5a34" })));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12); ground.receiveShadow = true;
    R.add(ground);
    // belang potongan rumput (stripes lapangan) — bidang rata sedikit beda hijau
    for (let i = 0; i < 7; i++) {
      if (i % 2) continue;
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 26),
        new THREE.MeshBasicMaterial({ color: "#46683c", transparent: true, opacity: 0.55, depthWrite: false }));
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(-6.6 + i * 2.2, 0.012, -6);
      stripe.renderOrder = 1; stripe.layers.set(NOINK);
      R.add(stripe);
    }
    const lineM = new THREE.MeshBasicMaterial({ color: "#e9ede4", transparent: true, opacity: 0.92, depthWrite: false });
    const touch = new THREE.Mesh(new THREE.PlaneGeometry(26, 0.14), lineM);
    touch.rotation.x = -Math.PI / 2; touch.position.set(0, 0.02, -2.55); touch.renderOrder = 2; touch.layers.set(NOINK);
    R.add(touch);
    const circle = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.2, 48), lineM);
    circle.rotation.x = -Math.PI / 2; circle.position.set(-3.6, 0.02, -5.4); circle.renderOrder = 2; circle.layers.set(NOINK);
    R.add(circle);
    const centre = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), lineM);
    centre.rotation.x = -Math.PI / 2; centre.position.set(-3.6, 0.02, -5.4); centre.renderOrder = 2; centre.layers.set(NOINK);
    R.add(centre);

    // contact shadow elips gelap-halus-menempel (C13, bukan pita biru)
    const contact = (x: number, z: number, rx: number, rz: number, op = 0.34) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ color: "#0c140c", transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.018, z); m.scale.set(rx, rz, 1);
      m.renderOrder = 1; m.layers.set(NOINK);
      R.add(m);
    };
    contact(0, -4.35, 2.3, 0.75, 0.4); // bawah bangku dugout
    contact(MOWER.x, MOWER.z, 0.62, 0.5, 0.38); // bawah mesin pemotong
    contact(-0.8, -4.0, 0.55, 0.32, 0.3); // titik berdiri Mang Udin

    // ---- bangku cadangan dugout: papan duduk + sandaran + atap + papan nama ----
    const plankM = lam("benchPlanks31", () => ({ map: planksHD(), color: "#8a6a44" }));
    const seat = new THREE.Mesh(boxGeo(V(-1.9, 0.26, -4.58), V(1.9, 0.34, -4.02)), plankM);
    seat.castShadow = false; seat.receiveShadow = true;
    R.add(seat);
    for (const by of [0.5]) {
      const back = new THREE.Mesh(boxGeo(V(-1.9, by, -4.66), V(1.9, by + 0.22, -4.56)),
        new THREE.MeshBasicMaterial({ color: "#6a4c2c" }));
      back.castShadow = false; back.receiveShadow = true;
      R.add(back);
    }
    const legM = new THREE.MeshLambertMaterial({ color: "#3c3f45" });
    for (const lx of [-1.7, -0.55, 0.55, 1.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.5), legM);
      leg.position.set(lx, 0.13, -4.3); leg.castShadow = false;
      R.add(leg);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.09), legM);
      post.position.set(lx, 0.85, -4.62); post.castShadow = false;
      R.add(post);
    }
    const roofPostM = new THREE.MeshLambertMaterial({ color: "#2e5a44" });
    for (const px of [-2.05, 2.05]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.12), roofPostM);
      post.position.set(px, 1.4, -4.75); post.castShadow = false;
      R.add(post);
    }
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.09, 1.5),
      new THREE.MeshLambertMaterial({ color: "#3a6a54" }));
    slab.position.set(0, 2.82, -4.35); slab.rotation.x = 0.16;
    slab.castShadow = false; slab.receiveShadow = true;
    R.add(slab);

    // ---- pagar kawat segmen kanan (kuburan di baliknya) ----
    const fenceM = new THREE.MeshBasicMaterial({ map: chainTex(), color: "#77828a", transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const fenceTexRep = fenceM.map as THREE.Texture; rep(fenceTexRep, 14, 2.4);
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.55), fenceM);
    fence.position.set(4.2, 0.85, FENCE_Z); fence.castShadow = false;
    R.add(fence);
    const postM = new THREE.MeshLambertMaterial({ color: "#4a5058" });
    for (let i = 0; i <= 5; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 8), postM);
      post.position.set(0.1 + i * 1.65, 0.87, FENCE_Z); post.castShadow = false;
      R.add(post);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8.4, 8), postM);
    rail.rotation.z = Math.PI / 2; rail.position.set(4.2, 1.66, FENCE_Z); rail.castShadow = false;
    R.add(rail);

    // ---- kuburan tua di seberang pagar: gundukan + nisan + pohon kamboja ----
    const moundM = new THREE.MeshLambertMaterial({ color: "#42543a" });
    const stoneM = new THREE.MeshBasicMaterial({ color: "#969b8c" });
    const stoneM2 = new THREE.MeshBasicMaterial({ color: "#82887a" });
    const graves: [number, number, number][] = [
      [1.3, -8.6, 0.9], [2.6, -9.4, 1.05], [4.1, -8.8, 0.95], [5.6, -9.6, 1.1],
      [1.9, -11.2, 1.15], [3.5, -11.8, 1.25], [5.2, -11.4, 1.15], [6.7, -10.6, 1.0],
      [2.8, -13.4, 1.35], [4.8, -13.8, 1.4],
    ];
    graves.forEach(([gx, gz, gs], gi) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.62 * gs, 12, 8), moundM);
      mound.position.set(gx, -0.18 * gs, gz); mound.scale.set(1, 0.55, 1.7);
      mound.castShadow = false; mound.receiveShadow = true;
      R.add(mound);
      const nisan = new THREE.Group();
      const slabN = new THREE.Mesh(new THREE.BoxGeometry(0.42 * gs, 0.72 * gs, 0.1), gi % 2 ? stoneM : stoneM2);
      slabN.position.set(0, 0.36 * gs, 0); slabN.castShadow = false; slabN.receiveShadow = true;
      nisan.add(slabN);
      const capN = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * gs, 0.21 * gs, 0.1, 14), gi % 2 ? stoneM : stoneM2);
      capN.rotation.x = Math.PI / 2; capN.position.set(0, 0.72 * gs, 0); capN.castShadow = false;
      nisan.add(capN);
      nisan.position.set(gx, 0.1, gz - 0.75 * gs);
      nisan.rotation.y = (gi % 3 - 1) * 0.14; nisan.rotation.z = (gi % 2 ? 1 : -1) * 0.045;
      R.add(nisan);
    });
    // pohon kamboja kuburan: batang bercabang + daun jarang + bunga putih
    const barkM = lam("bark31m", () => ({ map: barkTex(), color: "#ffffff" }));
    const leafMats = [new THREE.MeshBasicMaterial({ color: "#21451e" }), new THREE.MeshBasicMaterial({ color: "#2a5526" })];
    const kamboja = new THREE.Group();
    const trunkPts: [THREE.Vector3, THREE.Vector3, number][] = [
      [V(0, 0, 0), V(0.15, 1.6, 0), 0.24],
      [V(0.15, 1.6, 0), V(-1.0, 2.7, 0.2), 0.13],
      [V(0.15, 1.6, 0), V(1.15, 2.85, -0.15), 0.13],
      [V(0.15, 1.6, 0), V(0.25, 3.15, 0.35), 0.11],
    ];
    for (const [a, b, r] of trunkPts) {
      const br = new THREE.Mesh(branchGeo(a, b, r), barkM);
      br.castShadow = false;
      kamboja.add(br);
    }
    [[-1.0, 3.0, 0.2, 0.85], [1.15, 3.15, -0.15, 0.9], [0.25, 3.45, 0.35, 0.8]].forEach(([cx, cy, cz, r], ci) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMats[ci % 2]);
      c.position.set(cx, cy, cz); c.scale.y = 0.62; c.castShadow = false;
      kamboja.add(c);
    });
    const flowerM = new THREE.MeshBasicMaterial({ color: "#f5f0e2" });
    [[-1.3, 2.85, 0.55], [0.9, 3.35, 0.3], [0.1, 3.6, 0.65], [1.45, 2.95, 0.15], [-0.7, 3.25, 0.5]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), flowerM);
      fl.position.set(fx, fy, fz); fl.castShadow = false;
      kamboja.add(fl);
    });
    kamboja.position.set(4.6, 0, -11);
    R.add(kamboja);
    contact(4.6, -11, 1.15, 0.7, 0.3);

    // ---- gawang putih kiri jauh + jaring ----
    const goalM = new THREE.MeshBasicMaterial({ color: "#eef0ea" });
    const goal = new THREE.Group();
    for (const gx of [-1.5, 1.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 10), goalM);
      post.position.set(gx, 1.0, 0); post.castShadow = false;
      goal.add(post);
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.14, 10), goalM);
    cross.rotation.z = Math.PI / 2; cross.position.set(0, 2.0, 0); cross.castShadow = false;
    goal.add(cross);
    const netM = new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, depthWrite: false });
    rep(netM.map as THREE.Texture, 6, 4);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), netM);
    net.position.set(0, 1.0, -0.55); net.castShadow = false;
    goal.add(net);
    goal.position.set(-3.4, 0, -12.5);
    R.add(goal);

    // ---- pohon + semak latar ----
    const mkTree = (x: number, z: number, s: number) => {
      const g = new THREE.Group();
      const top = new THREE.Vector3(0.3 * s, 4.4 * s, 0);
      const trunk = new THREE.Mesh(branchGeo(new THREE.Vector3(0, -0.4, 0), top, 0.22 * s), barkM);
      trunk.castShadow = false; trunk.receiveShadow = true;
      g.add(trunk);
      [[top.x, 5.3 * s, 0, 1.85 * s], [top.x + 1.3 * s, 5.6 * s, 0.4 * s, 1.35 * s], [top.x - 1.2 * s, 5.8 * s, -0.3 * s, 1.25 * s]].forEach(([cx, cy, cz, r], ci) => {
        const c = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMats[ci % 2]);
        c.position.set(cx, cy, cz); c.scale.y = 0.66; c.castShadow = false;
        g.add(c);
      });
      g.position.set(x, 0, z);
      R.add(g);
    };
    mkTree(-6.2, -10, 1.1);
    mkTree(-5.4, -15, 1.35);
    mkTree(7.6, -13, 1.3);
    mkTree(-2.8, -17, 1.5);
    const bushM = new THREE.MeshBasicMaterial({ color: "#22401e" });
    for (const [bx, bz, br2] of [[-3.1, -7.4, 0.5], [6.9, -7.6, 0.55], [-4.6, -8.6, 0.45], [0.6, -8.2, 0.4]] as const) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br2, 10, 8), bushM);
      b.position.set(bx, br2 * 0.45, bz); b.scale.y = 0.7; b.castShadow = false;
      R.add(b);
    }

    // ---- tiang lampu lapangan kanan: kepala lampu + glow + pool tanah ----
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.6, 10), postM);
    pole.position.set(LAMP.x, 2.8, LAMP.z); pole.castShadow = false;
    R.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.16),
      new THREE.MeshLambertMaterial({ color: "#2c3138" }));
    head.position.set(LAMP.x, 5.55, LAMP.z + 0.12); head.rotation.x = 0.35; head.castShadow = false;
    R.add(head);
    for (const [lx, ly] of [[-0.3, 0.16], [0.3, 0.16], [-0.3, -0.18], [0.3, -0.18]] as const) {
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.3) }));
      lamp.position.set(LAMP.x + lx, 5.55 + ly, LAMP.z + 0.24);
      lamp.rotation.x = 0.35;
      R.add(lamp);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.9, 1.35, 0.65), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
      glow.position.set(LAMP.x + lx, 5.55 + ly, LAMP.z + 0.4); glow.scale.setScalar(1.5); glow.layers.set(NOINK);
      this.lampGlow.push(glow);
      R.add(glow);
    }
    this.lampPool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.72, 0.54, 0.28), transparent: true, opacity: 0.2, depthWrite: false }));
    this.lampPool.rotation.x = -Math.PI / 2;
    this.lampPool.position.set(3.5, 0.025, -5.0);
    this.lampPool.scale.set(1.25, 1, 1); this.lampPool.layers.set(NOINK); this.lampPool.renderOrder = 2;
    R.add(this.lampPool);

    // ---- mesin pemotong rumput merah STATIS (tidak dipegang siapa pun) ----
    const mower = new THREE.Group();
    const redM = new THREE.MeshBasicMaterial({ color: "#b53a2e" });
    const darkM = new THREE.MeshLambertMaterial({ color: "#23252a" });
    const deck = new THREE.Mesh(boxGeo(V(-0.34, 0.14, -0.42), V(0.34, 0.34, 0.42)), redM);
    deck.castShadow = false; deck.receiveShadow = true;
    mower.add(deck);
    const engine = new THREE.Mesh(boxGeo(V(-0.2, 0.34, -0.2), V(0.2, 0.58, 0.2)), darkM);
    engine.castShadow = false;
    mower.add(engine);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12),
      new THREE.MeshLambertMaterial({ color: "#3c4048" }));
    tank.position.set(0, 0.65, 0); tank.castShadow = false;
    mower.add(tank);
    for (const [wx, wz, wr] of [[-0.36, 0.34, 0.15], [0.36, 0.34, 0.15], [-0.36, -0.34, 0.19], [0.36, -0.34, 0.19]] as const) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.09, 14), darkM);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, wr, wz); wheel.castShadow = false;
      mower.add(wheel);
    }
    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(branchGeo(V(sx * 0.26, 0.3, -0.4), V(sx * 0.3, 1.02, -1.05), 0.03), postM);
      bar.castShadow = false;
      mower.add(bar);
    }
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 8), darkM);
    grip.rotation.z = Math.PI / 2; grip.position.set(0, 1.02, -1.05); grip.castShadow = false;
    mower.add(grip);
    mower.position.set(MOWER.x, 0, MOWER.z);
    mower.rotation.y = 0.55;
    mower.scale.setScalar(0.82);
    R.add(mower);

    // ---- jejak lompatan STATIS pagi: marka oval gelap dari bangku ke kuburan ----
    const trackM = new THREE.MeshBasicMaterial({ color: "#2e2418", transparent: true, opacity: 0.62, depthWrite: false });
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const tx = POCONG_X + (2.7 - POCONG_X) * u + (i % 2 ? 0.14 : -0.14);
      const tz = -3.5 + (-6.75 + 3.5) * u;
      const mark = new THREE.Mesh(new THREE.CircleGeometry(0.21, 18), trackM);
      mark.rotation.x = -Math.PI / 2; mark.rotation.z = -0.5;
      mark.position.set(tx, 0.028, tz); mark.scale.set(0.78, 1.35, 1);
      mark.renderOrder = 3; mark.layers.set(NOINK);
      this.tracks.add(mark);
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.235, 18),
        new THREE.MeshBasicMaterial({ color: "#57452c", transparent: true, opacity: 0.5, depthWrite: false }));
      rim.rotation.x = -Math.PI / 2; rim.rotation.z = -0.5;
      rim.position.set(tx, 0.027, tz); rim.scale.set(0.78, 1.35, 1);
      rim.renderOrder = 3; rim.layers.set(NOINK);
      this.tracks.add(rim);
    }
    this.tracks.visible = false;
    R.add(this.tracks);
  }

  private exprUdin(id: number, f: number): Expr {
    switch (id) {
      case 2: return "neutral";
      case 3: return "laugh";
      case 4: return "neutral";
      case 5: return "nervous";
      case 6: return "shock";
      case 8: return "shock";
      case 9: return "nervous";
      case 10: return "relief";
      case 11: return "relief";
      case 12: return "nervous";
      case 13: return f < 3050 ? "neutral" : "relief";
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
    const night = light === "night";
    this.moonDisc.visible = true; this.moonHalo.visible = true;
    this.moonDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
    this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 1.9 : 2.6)));
    if (night) this.moonDisc.material.color.setRGB(2.5, 2.7, 3.2); else this.moonDisc.material.color.setRGB(3.2, 2.1, 1.1);
    this.moonHalo.position.copy(this.moonDisc.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5)));
    if (night) this.moonHalo.material.color.setRGB(0.30, 0.36, 0.50); else this.moonHalo.material.color.setRGB(0.85, 0.5, 0.22);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    this.floodLight.intensity = night ? 13 : 0;
    this.benchLight.intensity = night ? 1.6 : 1.0;
    for (const g of this.lampGlow) g.visible = night;
    this.lampPool.visible = night;
    // jejak lompatan hanya pagi (F12-F13) — marka statis, bukan efek
    this.tracks.visible = id === 12 || id === 13;

    type Pose = "hang" | "point" | "kebas" | "kebasSit" | "lower" | "lap";
    const place = (a: Actor, x: number, y: number, z: number, outfit: typeof UDIN, expr: Expr, seed: number,
      opts: { mode?: "march" | "stroll" | "stand" | "sit"; phase?: number; scale?: number; shroudVeil?: boolean; hideLegs?: boolean; hideArms?: boolean; tilt?: number; yawOff?: number; pose?: Pose; lowerU?: number } = {}) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)) / (opts.scale ?? 1);
      const [w, h, k] = tier(d);
      const blink = lidAt(t, seed, blinkForFlight(id));
      const lightAng = -2.1;
      const pose = opts.pose ?? "hang";
      const lu = opts.lowerU ?? 0;
      const key = `F|${outfit === POCONG ? "poc" : "udi"}|${fkey({ expr, blink, light: lightAng, seed, mode: opts.mode ?? "stand", phase: q(opts.phase ?? 0, 30), veil: !!opts.shroudVeil, hideLegs: !!opts.hideLegs, hideArms: !!opts.hideArms, tilt: opts.tilt ?? 0, pose, lu: q(lu, 24) })}`;
      a.r = this.pool.req(key, w, h, k, (p) => {
        bodyFront(p, outfit, { mode: opts.mode ?? "stand", phase: opts.phase ?? 0, expr, blink, bigEyes: true, light: lightAng, seed, tilt: opts.tilt ?? 0, hideLegs: opts.hideLegs, hideArms: opts.hideArms });
        if (opts.shroudVeil) {
          // SHROUD VEIL pocong (pola v2 Ep 18, patokan C14/C15): kain kepala +
          // simpul besar di atas + lipatan kain + DUA MATA BESAR GELAP dengan
          // catchlight (kedip C16 dari sinyal blink yang sama) + tali leher
          // gelap pemisah kepala/badan + hem kafan terlipat DI ATAS bangku
          // (bawah y860, tepat di bawah seat-top y818 — hem di bangku, BUKAN
          // kaki; hideLegs: 0 kaki stik) + tepat 2 lengan tebal di pangkuan
          // (hideArms mematikan lengan tipis bodyFront — cacat 4 lengan).
          p.poly([[205, 380], [240, 342], [300, 332], [360, 342], [395, 380], [408, 450], [398, 530], [370, 585], [300, 598], [230, 585], [202, 530], [192, 450]], "#f2ede0", 4);
          p.ell(300, 318, 40, 24, "#f2ede0", 3.5);
          p.ell(300, 292, 14, 18, "#f2ede0", 3);
          p.line([[300, 304], [300, 338]], "#d8d0ba", 4);
          p.line([[258, 370], [252, 550]], "#cfc7b0", 3, false);
          p.line([[342, 370], [348, 550]], "#cfc7b0", 3, false);
          p.line([[228, 390], [222, 540]], "#cfc7b0", 2.5, false);
          p.line([[372, 390], [378, 540]], "#cfc7b0", 2.5, false);
          p.line([[240, 410], [236, 530]], "#f7f3e8", 6, false);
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
          p.band([[215, 590], [385, 590]], "#8a6a42", 13, 1.5);
          p.poly([[228, 752], [372, 752], [408, 860], [192, 860]], "#f2ede0", 4);
          p.band([[205, 840], [395, 840]], "#ddd5c0", 10, 1.5);
          p.line([[224, 610], [222, 700], [252, 778]], "#e0d5ba", 24);
          p.line([[376, 610], [378, 700], [348, 778]], "#e0d5ba", 24);
          p.dot(252, 778, 12, "#e0d5ba");
          p.dot(348, 778, 12, "#e0d5ba");
          p.line([[300, 595], [300, 752]], "#f2ede0", 16, false);
          p.line([[300, 620], [300, 748]], "#cfc7b0", 3, false);
        } else {
          // LENGAN MANG UDIN (C14): tepat 2 lengan TEBAL (24u) overlay,
          // hideArms:true mematikan lengan tipis bodyFront. Pose: hang,
          // point (menunjuk + jari telunjuk), kebas (menunjuk STATIS +
          // tanda getar statis di jari — lengan tidak bergerak sama sekali),
          // kebasSit (versi duduk F9), lower (tangan kiri menurunkan tangan
          // kanan yang kebas, lu 0->1), lap (duduk, tangan di pangkuan).
          const sleeve = "#1a6a5e", handC = "#d9a878";
          if (pose === "point" || pose === "kebas") {
            p.line([[224, 447], [188, 555], [182, 652]], sleeve, 24);
            p.dot(182, 652, 12, handC);
            p.line([[376, 447], [462, 468], [532, 452]], sleeve, 24);
            p.dot(532, 452, 12, handC);
            p.line([[532, 452], [580, 444]], handC, 10); // jari telunjuk menunjuk
            if (pose === "kebas") {
              // tanda kebas STATIS: tiga garis getar pendek di sekitar jari
              p.stroke([[548, 408], [566, 424]], 6, "#ffe330");
              p.stroke([[586, 420], [596, 442]], 6, "#ffe330");
              p.stroke([[552, 492], [570, 478]], 6, "#ffe330");
            }
          } else if (pose === "kebasSit") {
            p.line([[215, 600], [235, 700], [262, 778]], sleeve, 24);
            p.dot(262, 778, 12, handC);
            p.line([[385, 600], [462, 522], [528, 462]], sleeve, 24);
            p.dot(528, 462, 12, handC);
            p.line([[528, 462], [576, 452]], handC, 10);
            p.stroke([[544, 418], [562, 434]], 6, "#ffe330");
            p.stroke([[582, 430], [592, 452]], 6, "#ffe330");
          } else if (pose === "lower") {
            // tangan kanan kebas diturunkan tangan kiri: kedua tangan bertemu
            // di pergelangan kanan, bergerak turun bersama (lu 0->1)
            const rx = 532 - 150 * lu, ry = 452 + 190 * lu;
            p.line([[376, 447], [462 - 60 * lu, 468 + 80 * lu], [rx, ry]], sleeve, 24);
            p.line([[224, 447], [300, 560], [rx - 26, ry + 6]], sleeve, 24);
            p.dot(rx, ry, 12, handC);
            p.dot(rx - 26, ry + 6, 12, handC);
            p.line([[rx, ry], [rx + 44 - 30 * lu, ry - 6 + 34 * lu]], handC, 10);
          } else if (pose === "lap") {
            p.line([[215, 600], [235, 700], [262, 778]], sleeve, 24);
            p.line([[385, 600], [365, 700], [338, 778]], sleeve, 24);
            p.dot(262, 778, 12, handC);
            p.dot(338, 778, 12, handC);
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

    // ---- Mang Udin: F2 stroll sore di samping mesin statis; F3 menunjuk
    // tertawa; F4 lembur malam; F5 mendengar lompatan; F6 menoleh shock;
    // F8 jari kebas close; F9 duduk ujung bangku (kaki terlihat); F10
    // menunduk permisi; F11 lega; F12 pagi lihat jejak; F13 berdiri samping
    // bangku kosong, tangan turun (tak menunjuk lagi) ----
    const showUdin = id === 2 || id === 3 || id === 4 || id === 5 || id === 6 || id === 8 || id === 9 || id === 10 || id === 11 || id === 12 || id === 13;
    this.udin.mesh.visible = showUdin;
    if (showUdin) {
      if (id === 2) {
        const u = smooth((f - 129) / 293);
        place(this.udin, -1.32 + 0.72 * u, 0, -3.85, UDIN, this.exprUdin(id, f), 71,
          { mode: "stroll", phase: (f - 129) / 26, hideArms: true, pose: "hang", yawOff: 0.25 });
      } else if (id === 3) {
        place(this.udin, -0.55, 0, -4.0, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "point", tilt: -4, yawOff: 0.3 });
      } else if (id === 4) {
        const u = smooth((f - 647) / 252);
        place(this.udin, -1.42 + 0.65 * u, 0, -3.8, UDIN, this.exprUdin(id, f), 71,
          { mode: "stroll", phase: (f - 647) / 26, hideArms: true, pose: "hang", yawOff: 0.2 });
      } else if (id === 5) {
        place(this.udin, -0.92, 0, -3.95, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "hang", tilt: 5, yawOff: 0.45 });
      } else if (id === 6) {
        place(this.udin, -0.85, 0, -3.95, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "point", tilt: -5, yawOff: 0.35 });
      } else if (id === 8) {
        // jari kebas STATIS: pose sama persis sepanjang flight, tanpa gerak
        place(this.udin, -0.8, 0, -4.0, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "kebas", tilt: -3, yawOff: 0.15 });
      } else if (id === 9) {
        place(this.udin, -1.0, SIT_Y, SIT_Z, UDIN, this.exprUdin(id, f), 71,
          { mode: "sit", hideArms: true, pose: "kebasSit", tilt: 3 });
      } else if (id === 10) {
        const lu = smooth((f - 2150) / 150);
        place(this.udin, -0.7, 0, -3.95, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "lower", lowerU: lu, tilt: 4 + 9 * lu, yawOff: 0.3 });
      } else if (id === 11) {
        place(this.udin, -0.86, 0, -3.95, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "hang", tilt: 2, yawOff: 0.3 });
      } else if (id === 12) {
        place(this.udin, -1.02, 0, -3.7, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "hang", tilt: 8, yawOff: 0.35 });
      } else {
        place(this.udin, -0.95, 0, -3.95, UDIN, this.exprUdin(id, f), 71,
          { mode: "stand", hideArms: true, pose: "hang", tilt: 1 + Math.round(Math.sin(t * 1.3) * 1.2) / 2, yawOff: 0.2 }); // napas halus outro (anti frozen)
      }
    }
    // ---- Pocong: F1 hook duduk bangku; F5 melompat mendekat dari arah
    // kuburan; F6/F7 duduk bangku menatap; F9 duduk sebelah Mang Udin;
    // F11 mengangguk kecil lalu melompat pergi ke arah kuburan ----
    const showPoc = id === 1 || id === 5 || id === 6 || id === 7 || id === 9 || id === 11;
    this.pocong.mesh.visible = showPoc;
    if (showPoc) {
      const sway = 0.025 * Math.sin(t * 1.1); // kafan bernapas/bergoyang halus
      if (id === 5) {
        // lompatan pelan mendekat: dari tepi kuburan (2,9,-6,6) ke dekat
        // bangku (1,55,-4,9), hop parabolik kecil; mode sit (veil untuk
        // kepala sit-mode, hideLegs — kafan melompat, tanpa kaki)
        const u = smooth((f - 960) / 180);
        const hx = 2.45 + (1.55 - 2.45) * u;
        const hz = -6.6 + (-4.9 + 6.6) * u;
        const hop = Math.abs(Math.sin((f - 960) / 22)) * 0.22 * (f > 960 ? 1 : 0);
        place(this.pocong, hx, hop + sway, hz, POCONG, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
      } else if (id === 11) {
        // angguk kecil (f2409-2520, tilt osilasi teredam) lalu melompat pergi
        // menuju kuburan (f2520-2644)
        if (f < 2520) {
          const nod = 5 * Math.sin((f - 2409) / 16) * Math.exp(-(f - 2409) / 70);
          place(this.pocong, POCONG_X, sway, SIT_Z, POCONG, "neutral", 61,
            { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, tilt: nod });
        } else {
          const u = smooth((f - 2520) / 124);
          const hx = POCONG_X + (2.1 - POCONG_X) * u;
          const hz = SIT_Z + (-6.35 - SIT_Z) * u;
          const hop = Math.abs(Math.sin((f - 2520) / 20)) * 0.26;
          place(this.pocong, hx, hop + sway, hz, POCONG, "neutral", 61,
            { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true });
        }
      } else {
        place(this.pocong, POCONG_X, sway, SIT_Z, POCONG, "neutral", 61,
          { mode: "sit", shroudVeil: true, hideLegs: true, hideArms: true, yawOff: id === 7 ? -0.12 : 0 });
      }
    }
    this.pool.flush();
    if (showPoc) this.pocong.bind();
    if (showUdin) this.udin.bind();
    return this.focusFor(id, f);
  }

  private focusFor(id: number, f: number) {
    switch (id) {
      case 1: return this.focus.set(POCONG_X, 0.95, SIT_Z);
      case 2: return this.focus.set(-0.9, 1.0, -4.2);
      case 3: return this.focus.set(-0.3, 1.05, -4.3);
      case 4: return this.focus.set(-0.6, 0.95, -4.3);
      case 5: return this.focus.set(0.2, 0.95, -5.0);
      case 6: return this.focus.set(0.0, 0.95, -4.2);
      case 7: return this.focus.set(POCONG_X, 0.95, SIT_Z);
      case 8: return this.focus.set(-0.7, 1.1, -4.1);
      case 9: return this.focus.set(0.0, 0.9, SIT_Z);
      case 10: return this.focus.set(-0.55, 1.0, -4.2);
      case 11: return this.focus.set(0.4, 0.95, -4.6);
      case 12: return this.focus.set(0.4, 0.7, -5.0);
      case 13: return this.focus.set(0.1, 0.9, -4.3);
      default: return this.focus.set(0, 1.2, -4.5);
    }
  }
}
