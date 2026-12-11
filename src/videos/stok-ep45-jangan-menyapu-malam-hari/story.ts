// "Jangan Menyapu Malam Hari" — Stok 50 Ep 45, kartun 2D Remotion, ricksclips.
// Pamali: jangan menyapu malam hari (membuang rezeki). Naskah+VO siap: 226 kata,
// VO 97,56 dtk, voice md5 2b465c5659223be436d6c207ad904ed1.
// Hook: "Ia menyapu pondoknya malam hari. Paginya, ikannya hilang."
// ATURAN EPISODE: sapu lidi STATIS bersandar di dinding pondok, TIDAK PERNAH
// dipegang/digerakkan tangan (C2); sapu patah dua STATIS sejajar di pematang
// basah antar-shot; perempuan bersisik: tepat 2 mata besar TIDAK berkedip
// (narasi eksplisit) + tepat 2 lengan tergantung diam, sisik perak di lengan;
// level air tambak KONSISTEN di semua shot (ikan yang hilang, bukan airnya);
// tanpa beam, C1 TANPA kabut; kamera DIAM per shot (rate 0).
// ANTI-TEMPLATE: tambak tepi rawa — petak air kiri-kanan, pematang tanah satu
// vanishing point ke pondok panggung bambu atap rumbia, ember pakan + jaring
// statis, mangrove latar. Waktu: sore golden -> malam -> pagi -> malam -> pagi
// -> malam (bukan malam default terus).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2970; // 99,0 dtk — VO 97,56 + ekor 1,44; caption b<=2937
export const D0 = 0;
export type Light = "night" | "golden" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 125, light: "night", place: "hook-pondok-sapu-bersandar", blink: "close" },
  { id: 2, a: 125, b: 347, light: "golden", place: "sore-memberi-makan-bandeng", blink: "close" },
  { id: 3, a: 347, b: 653, light: "night", place: "malam-lantai-lumpur-sapu", blink: "close" },
  { id: 4, a: 653, b: 853, light: "day", place: "pagi-tambak-sunyi-tanpa-ikan", blink: "close" },
  { id: 5, a: 853, b: 1084, light: "day", place: "jejak-kaki-menuju-pondok", blink: "close" },
  { id: 6, a: 1084, b: 1225, light: "night", place: "malam-berikutnya-menunggu-riak", blink: "close" },
  { id: 7, a: 1225, b: 1530, light: "night", place: "perempuan-bersisik-di-pematang", blink: "close" },
  { id: 8, a: 1530, b: 1786, light: "night", place: "penunggu-menjaga-ikan", blink: "close" },
  { id: 9, a: 1786, b: 2067, light: "night", place: "pakde-berjanji-di-pematang", blink: "close" },
  { id: 10, a: 2067, b: 2231, light: "night", place: "masuk-air-tanpa-cipratan", blink: "close" },
  { id: 11, a: 2231, b: 2430, light: "day", place: "pagi-tambak-penuh-lagi", blink: "close" },
  { id: 12, a: 2430, b: 2616, light: "day", place: "sapu-patah-dua-di-pematang", blink: "close" },
  { id: 13, a: 2616, b: 2770, light: "golden", place: "sore-tak-menyapu-malam-lagi", blink: "close" },
  { id: 14, a: 2770, b: 2970, light: "night", place: "suara-sapu-padahal-patah", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.light ?? "night";
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.2, 1.8, -0.75], [0.1, 1.3, -5.4], 46, 0, 0))],
  2: [key(117, K(117, [-0.25, 2.05, -0.35], [0.05, 1.05, -5.6], 46, 0, 0))],
  3: [key(339, K(339, [0.3, 1.85, -2.2], [0.55, 1.5, -6.4], 46, 0, 0))],
  4: [key(645, K(645, [-0.3, 2.05, -0.35], [0.05, 1.05, -5.6], 46, 0, 0))],
  5: [key(845, K(845, [0.45, 1.55, -1.6], [0.25, 0.95, -5.6], 46, 0, 0))],
  6: [key(1076, K(1076, [-0.4, 1.75, -1.1], [0.1, 1.2, -5.4], 46, 0, 0))],
  7: [key(1217, K(1217, [0, 1.8, -1.35], [0, 1.45, -5.0], 46, 0, 0))],
  8: [key(1522, K(1522, [0, 1.9, -0.4], [0, 1.2, -5.6], 46, 0, 0))],
  9: [key(1778, K(1778, [-0.15, 1.85, -0.55], [0.05, 1.25, -5.5], 46, 0, 0))],
  10: [key(2059, K(2059, [0.25, 1.85, -0.6], [-0.15, 1.1, -5.5], 46, 0, 0))],
  11: [key(2223, K(2223, [-0.25, 2.05, -0.35], [0.05, 1.05, -5.6], 46, 0, 0))],
  12: [key(2422, K(2422, [0.35, 1.5, -1.7], [0.2, 0.9, -5.4], 46, 0, 0))],
  13: [key(2608, K(2608, [-0.25, 2.0, -0.5], [0.05, 1.1, -5.6], 46, 0, 0))],
  14: [key(2762, K(2762, [0.3, 1.8, -1.9], [0.5, 1.45, -6.2], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[653, 0.4], [1225, 0.4], [2430, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 12 });
