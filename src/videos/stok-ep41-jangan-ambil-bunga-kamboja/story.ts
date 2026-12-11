// "Jangan Ambil Bunga Kamboja" — Stok 50 Ep 41, kartun 2D Remotion, ricksclips.
// Pantangan Nyata / Pamali: jangan mengambil bunga kamboja dari pohon keramat.
// Naskah+VO siap: 219 kata, VO 95,59 dtk, voice md5 6fc2e7dea979a98f13295208c3d6be0c.
// Hook: "Ia memetik bunga kamboja itu. Pohonnya sudah tua sekali."
// ATURAN EPISODE: bunga STATIS di pohon lalu di atas bantal (close-up) — TIDAK
// pernah dipegang tangan visual; alat sadap + mangkuk getah STATIS; istri hanya
// di narasi (tidak digambar); kuntilanak 2 mata besar + tepat 2 lengan, kedip
// C16; tanpa beam, C1 TANPA kabut; kamera DIAM per shot (rate 0).
// ANTI-TEMPLATE: kebun karet (deretan batang lurus + alur sadap + mangkuk getah)
// + pohon kamboja tua bercabang bengkok di tepi kebun; subuh gelap -> fajar
// golden -> subuh gelap -> pagi day (bantal + bunga baru).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2908; // 96,93 dtk — ceil((95,586+1,35)*30); caption b=2878
export const D0 = 0;
export type Light = "night" | "golden" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 112, light: "night", place: "hook-bunga-kamboja", blink: "close" },
  { id: 2, a: 112, b: 357, light: "night", place: "menyadap-sebelum-subuh", blink: "close" },
  { id: 3, a: 357, b: 664, light: "night", place: "pohon-kamboja-tua-larangan", blink: "close" },
  { id: 4, a: 664, b: 856, light: "golden", place: "teringat-istri-fajar", blink: "close" },
  { id: 5, a: 856, b: 1129, light: "night", place: "kembali-alat-sadap-diam", blink: "close" },
  { id: 6, a: 1129, b: 1468, light: "night", place: "duduk-melihatnya", blink: "close" },
  { id: 7, a: 1468, b: 1722, light: "night", place: "perempuan-gaun-putih-menatap", blink: "close" },
  { id: 8, a: 1722, b: 2124, light: "night", place: "dikubur-di-bawah-pohon", blink: "close" },
  { id: 9, a: 2124, b: 2242, light: "night", place: "berjanji-mengembalikan", blink: "close" },
  { id: 10, a: 2242, b: 2387, light: "night", place: "menunduk-menghilang", blink: "close" },
  { id: 11, a: 2387, b: 2584, light: "day", place: "bunga-di-atas-bantal", blink: "close" },
  { id: 12, a: 2584, b: 2908, light: "day", place: "bunga-baru-mekar", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.light ?? "night";
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [-0.05, 1.5, -1.05], [0.2, 1.25, -5.2], 46, 0, 0))],
  2: [key(104, K(104, [-0.35, 1.55, -1.25], [-0.5, 1.1, -5.3], 46, 0, 0))],
  3: [key(349, K(349, [-0.1, 1.6, -0.95], [0.35, 1.45, -5.6], 46, 0, 0))],
  4: [key(656, K(656, [0.55, 1.5, -1.6], [0.35, 1.25, -5.1], 46, 0, 0))],
  5: [key(848, K(848, [-0.55, 1.45, -1.5], [-0.45, 1.0, -5.3], 46, 0, 0))],
  6: [key(1121, K(1121, [-0.35, 1.5, -1.2], [-0.05, 1.05, -5.4], 46, 0, 0))],
  7: [key(1460, K(1460, [0.25, 1.5, -1.35], [0.35, 1.15, -5.3], 46, 0, 0))],
  8: [key(1714, K(1714, [0.0, 1.55, -1.15], [0.15, 1.15, -5.5], 46, 0, 0))],
  9: [key(2116, K(2116, [-0.45, 1.5, -1.65], [-0.5, 1.2, -5.1], 46, 0, 0))],
  10: [key(2234, K(2234, [0.35, 1.5, -1.3], [0.6, 1.15, -5.5], 46, 0, 0))],
  11: [key(2379, K(2379, [-0.6, 1.5, -2.1], [-0.68, 0.92, -5.0], 46, 0, 0))],
  12: [key(2576, K(2576, [0.05, 1.6, -1.0], [0.3, 1.4, -5.4], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1440, 0.5], [2330, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 12 });
