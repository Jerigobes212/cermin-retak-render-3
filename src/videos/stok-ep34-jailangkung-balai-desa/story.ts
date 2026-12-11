// "Jailangkung Balai Desa" — Stok 50 Ep 34, kartun 2D Remotion, ricksclips.
// Legenda lokal. Naskah+VO siap: 221 kata, VO 96,59 dtk. Flights = paragraf (14).
// Hook: "Boneka itu dikunci di lemari. Pagi ini, ia di meja rapat."
// Boneka pindah ANTAR-SHOT saja: lemari kaca -> ujung meja -> lemari ->
// tengah meja -> lemari -> kursi kepala desa menghadap pintu. Tulisan statis
// "LEPASIN AKU." + "JANGAN." kertas di meja (tidak dipegang). Pak RT tidak
// memegang boneka/kertas/kunci; gembok statis. Tanpa beam, C1 TANPA kabut.
// ANTI-TEMPLATE: ruang rapat balai desa — lemari arsip kaca, meja panjang,
// kursi plastik, kursi kepala desa kayu besar, papan pengumuman, jendela tinggi.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2940; // 98,00 dtk — VO 96,59 + ekor 1,41; caption b=2908
export const D0 = 0;
export type Light = "night" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 147, light: "day", place: "hook-boneka-ujung-meja", blink: "close" },
  { id: 2, a: 147, b: 356, light: "day", place: "sore-lemari-arsip", blink: "close" },
  { id: 3, a: 356, b: 597, light: "day", place: "boneka-balik-kaca", blink: "close" },
  { id: 4, a: 597, b: 874, light: "day", place: "ruang-rapat-sederhana", blink: "close" },
  { id: 5, a: 874, b: 1074, light: "night", place: "malam-balai-kosong", blink: "close" },
  { id: 6, a: 1074, b: 1342, light: "day", place: "pagi-boneka-ujung-meja", blink: "close" },
  { id: 7, a: 1342, b: 1538, light: "day", place: "periksa-lemari-kosong", blink: "close" },
  { id: 8, a: 1538, b: 1751, light: "day", place: "sore-kembali-lemari", blink: "close" },
  { id: 9, a: 1751, b: 1919, light: "day", place: "pagi-tengah-meja", blink: "close" },
  { id: 10, a: 1919, b: 2109, light: "day", place: "kertas-lepasin-aku", blink: "close" },
  { id: 11, a: 2109, b: 2293, light: "day", place: "tulisan-jangan", blink: "close" },
  { id: 12, a: 2293, b: 2496, light: "day", place: "tak-berani-membuang", blink: "close" },
  { id: 13, a: 2496, b: 2666, light: "night", place: "malam-dikunci-lagi", blink: "close" },
  { id: 14, a: 2666, b: 2940, light: "day", place: "kursi-kepala-desa", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light => (f >= 874 && f < 1074) || (f >= 2496 && f < 2666) ? "night" : "day";
export const lightForFlight = (id: number): Light => id === 5 || id === 13 ? "night" : "day";
// Layout: dinding z=-7,2; lemari kaca x=-2,0 z=-6,5; meja (0,2,-4,7) atas
// y=0,78; kursi kepala desa x=1,65 z=-5,95; papan dinding; jendela kanan.
// Kamera DIAM per shot (A1), close-up 40-70%.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [-1.15, 1.45, -1.5], [-1.05, 1.05, -4.6], 46, 0, 0))],
  2: [key(139, K(139, [-0.7, 1.6, -1.9], [-1.45, 1.15, -5.6], 46, 0, 0))],
  3: [key(348, K(348, [-1.68, 1.55, -3.2], [-1.68, 1.25, -6.4], 46, 0, 0))],
  4: [key(589, K(589, [0.1, 1.85, 0.6], [0.0, 1.0, -5.6], 46, 0, 0))],
  5: [key(866, K(866, [0.5, 1.75, 0.9], [-0.35, 1.05, -5.8], 46, 0, 0))],
  6: [key(1066, K(1066, [0.35, 1.6, -0.6], [-0.45, 1.0, -4.7], 46, 0, 0))],
  7: [key(1334, K(1334, [-0.2, 1.6, -3.0], [-1.85, 1.2, -6.3], 46, 0, 0))],
  8: [key(1530, K(1530, [-0.75, 1.6, -2.2], [-1.6, 1.15, -5.9], 46, 0, 0))],
  9: [key(1743, K(1743, [0.95, 1.55, -1.3], [0.25, 1.0, -4.8], 46, 0, 0))],
  10: [key(1911, K(1911, [0.25, 1.75, -2.15], [0.2, 0.95, -4.75], 46, 0, 0))],
  11: [key(2101, K(2101, [1.15, 1.7, -1.6], [0.35, 1.0, -4.8], 46, 0, 0))],
  12: [key(2285, K(2285, [-0.35, 1.6, -1.2], [-0.1, 1.05, -4.8], 46, 0, 0))],
  13: [key(2488, K(2488, [-0.4, 1.65, -0.9], [-0.7, 1.05, -5.6], 46, 0, 0))],
  14: [key(2658, K(2658, [0.65, 1.6, -1.4], [1.05, 1.05, -5.6], 46, 0, 0))],

};
export const KICKS: [number, number][] = [[1150, 0.5], [2050, 0.4], [2760, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: f >= 1919 && f < 2293 ? 8 : 12 });
