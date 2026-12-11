// "Babi Ngepet" — Stok 50 Ep 36, kartun 2D Remotion, ricksclips.
// Cerita Viral (kasus babi ngepet viral Depok 2021). Naskah+VO siap: 228 kata,
// VO 93,91 dtk. Flights = paragraf (13).
// Hook: "Babi hitam itu datang tiap malam. Uang panen selalu berkurang."
// Babi siluet datar/bentuk sederhana; transformasi babi->lelaki ANTAR-SHOT
// (F8 babi di tanah kosong, F9 lelaki bersarung di titik yang sama), bukan
// morph. Uang/koin STATIS di meja/tanah — tidak dihitung tangan visual.
// Jejak babi berubah jadi jejak manusia (F12 pagi). Tanpa beam, tanpa prop
// dipegang, C1 TANPA kabut.
// ANTI-TEMPLATE: kebun tebu (rumpun batang beruas + daun panjang) + gubuk
// kecil atap jerami; sore golden -> pagi day -> malam bulan terang -> pagi.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2857; // 95,23 dtk — ceil((93,907+1,30)*30); caption b=2828
export const D0 = 0;
export type Light = "night" | "golden" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 136, light: "night", place: "hook-babi-hitam", blink: "close" },
  { id: 2, a: 136, b: 375, light: "golden", place: "sore-gubuk-uang-panen", blink: "close" },
  { id: 3, a: 375, b: 585, light: "day", place: "pagi-uang-berkurang", blink: "close" },
  { id: 4, a: 585, b: 822, light: "night", place: "menunggu-di-tebu", blink: "close" },
  { id: 5, a: 822, b: 1091, light: "night", place: "babi-mengorek-tanah", blink: "close" },
  { id: 6, a: 1091, b: 1295, light: "night", place: "babi-menoleh-mata-besar", blink: "close" },
  { id: 7, a: 1295, b: 1521, light: "night", place: "mengikuti-babi", blink: "close" },
  { id: 8, a: 1521, b: 1736, light: "night", place: "babi-tanah-kosong-intip", blink: "close" },
  { id: 9, a: 1736, b: 1999, light: "night", place: "lelaki-bersarung", blink: "close" },
  { id: 10, a: 1999, b: 2148, light: "night", place: "lelaki-menoleh", blink: "close" },
  { id: 11, a: 2148, b: 2333, light: "night", place: "lari-pulang", blink: "close" },
  { id: 12, a: 2333, b: 2642, light: "day", place: "pagi-jejak-koin", blink: "close" },
  { id: 13, a: 2642, b: 2857, light: "night", place: "malam-ini-datang-lagi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.light ?? "night";
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.15, 1.35, -1.15], [0.1, 0.95, -4.9], 46, 0, 0))],
  2: [key(128, K(128, [-0.05, 1.55, -1.35], [-1.25, 1.05, -4.7], 46, 0, 0))],
  3: [key(367, K(367, [0.55, 1.6, -1.9], [-0.85, 1.1, -5.8], 46, 0, 0))],
  4: [key(577, K(577, [0.9, 1.6, -1.6], [-0.15, 1.15, -5.2], 46, 0, 0))],
  5: [key(814, K(814, [-0.5, 1.3, -1.35], [0.25, 0.8, -5.1], 46, 0, 0))],
  6: [key(1083, K(1083, [0.1, 1.4, -1.5], [0.1, 1.0, -4.9], 46, 0, 0))],
  7: [key(1287, K(1287, [0.0, 1.65, -0.7], [0.0, 1.0, -5.4], 46, 0, 0))],
  8: [key(1513, K(1513, [-0.65, 1.5, -1.5], [0.35, 0.95, -5.3], 46, 0, 0))],
  9: [key(1728, K(1728, [0.35, 1.45, -1.6], [0.4, 0.9, -5.1], 46, 0, 0))],
  10: [key(1991, K(1991, [0.45, 1.5, -1.85], [0.45, 1.05, -5.1], 46, 0, 0))],
  11: [key(2140, K(2140, [0.0, 1.6, -1.1], [0.0, 1.05, -5.2], 46, 0, 0))],
  12: [key(2325, K(2325, [0.65, 1.9, -1.2], [-0.05, 0.5, -5.0], 46, 0, 0))],
  13: [key(2634, K(2634, [-0.55, 1.45, -1.3], [0.25, 1.0, -5.1], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1180, 0.5], [2070, 0.5], [2760, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 12 });
