// "Tanjakan Emen" — Stok 50 Ep 29, kartun 2D Remotion, gaya ricksclips.
// Legenda lokal (Tanjakan Emen, Subang). Script + VO siap (~/shorts/stok-ep29-tanjakan-emen/):
// 224 kata, VO 99,84 dtk, vdc_2561 speed 112. Flights = batas paragraf words.json.
// Anti-defect: TANPA prop dipegang (daftar penumpang STATIS di kursi), TANPA beam
// (lampu ambulans = pool cahaya di tanah), TANPA mist/kabut (C1). Emen hilang =
// kursi penumpang KOSONG, bukan efek vanish. Nama "Emen" sama persis di batu nisan
// + baris bawah daftar penumpang.
// ANTI-TEMPLATE: identitas lokasi SENDIRI — tanjakan jalan tanah curam outdoor
// (pohon condong, papan nama tanjakan, batu nisan tepi jalan) + interior kabin
// ambulans (dashboard, kursi penumpang, kaca depan ke tanjakan). Beda dari lobi
// Ep 28, kamar kolektor Ep 27, alun-alun Ep 26. Waktu: malam larut + SATU pagi (F10,
// kabin yang sama cahaya pagi) + malam lagi penutup (F11).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3038; // 101,27 dtk @30fps — VO 99,84 dtk + ekor 1,43 dtk
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook: Emen melambai di tepi tanjakan sepi (0-4,5 dtk)
// F2 Pakde sopir ambulans pulang larut, kabin, lampu menerangi jalan tanah (4,5-14,4)
// F3 di bawah pohon condong, lelaki berpakaian lama melambai (14,4-23,3)
// F4 rem berhenti, lelaki berjalan ke pintu, menunjuk ke bawah tanjakan (23,3-32,6)
// F5 duduk di kursi penumpang, wajah pucat, dua mata besar menatap lurus (32,6-42,2)
// F6 ambulans turun menyusuri tanjakan, bayangan pohon bergerak, ia diam (42,2-59,1)
// F7 kursi penumpang KOSONG (59,1-65,9)
// F8 Pakde turun, batu nisan tua di rumput liar (65,9-74,9)
// F9 "Emen." sopir yang meninggal puluhan tahun lalu (74,9-83,6)
// F10 pagi: daftar penumpang, baris bawah nama baru yang sama (83,6-93,2)
// F11 malam lagi: di tepi jalan, ada yang melambaikan tangan (93,2-101,3)
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 135, light: "night", place: "hook-lambai", blink: "close" },
  { id: 2, a: 135, b: 433, light: "night", place: "kabin-pakde", blink: "close" },
  { id: 3, a: 433, b: 700, light: "night", place: "pohon-condong", blink: "close" },
  { id: 4, a: 700, b: 979, light: "night", place: "ke-pintu", blink: "close" },
  { id: 5, a: 979, b: 1267, light: "night", place: "kursi-penumpang", blink: "close" },
  { id: 6, a: 1267, b: 1774, light: "night", place: "turun-tanjakan", blink: "close" },
  { id: 7, a: 1774, b: 1977, light: "night", place: "kursi-kosong", blink: "close" },
  { id: 8, a: 1977, b: 2248, light: "night", place: "batu-nisan", blink: "close" },
  { id: 9, a: 2248, b: 2507, light: "night", place: "nama-emen", blink: "close" },
  { id: 10, a: 2507, b: 2797, light: "golden", place: "daftar-pagi", blink: "close" },
  { id: 11, a: 2797, b: 3038, light: "night", place: "lambai-lagi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => ((f >= 2507 && f < 2797) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 10 ? "golden" : "night");

// Kamera STATIS per shot (A1/A2), K rate 0 semua. Layout: eksterior tanjakan di
// origin (jalan naik ke -z, ambulans (-0,9,-6) menghadap +z/turun, Emen (1,9,-8)
// di bawah pohon condong, batu nisan (2,2,-4,5)); interior kabin di x=40
// (kursi z=-4,0, Pakde x 39,45, penumpang x 40,6, dashboard z=-5,6).
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [1.9, 1.7, -4.4], [1.9, 1.25, -8], 46, 0, 0))],
  2: [key(127, K(127, [39.5, 1.45, -0.6], [39.7, 1.05, -4.2], 46, 0, 0))],
  3: [key(425, K(425, [0.6, 1.7, -3.8], [1.7, 1.2, -8], 46, 0, 0))],
  4: [key(692, K(692, [2.6, 1.6, -1.8], [0.4, 1.1, -6.2], 46, 0, 0))],
  5: [key(971, K(971, [40.0, 1.45, 0.25], [40.05, 1.0, -4.2], 46, 0, 0))],
  6: [key(1259, K(1259, [40.55, 1.4, -0.5], [40.5, 1.0, -4.4], 46, 0, 0))],
  7: [key(1766, K(1766, [40.0, 1.45, 0.25], [40.1, 1.0, -4.2], 46, 0, 0))],
  8: [key(1969, K(1969, [0.4, 1.5, -0.8], [1.6, 0.9, -4.6], 46, 0, 0))],
  9: [key(2240, K(2240, [2.2, 1.05, -1.9], [2.2, 0.62, -4.5], 46, 0, 0))],
  10: [key(2499, K(2499, [40.05, 1.5, -0.85], [40.3, 0.9, -4.1], 46, 0, 0))],
  11: [key(2789, K(2789, [0.9, 1.6, -4.2], [1.9, 1.25, -8], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1855, 0.5], [2265, 0.5], [2630, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2248 && f < 2507) return { cInf: 8 };
  return { cInf: 12 };
};
