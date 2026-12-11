// "Rumah Hantu Darmo" — Stok 50 Ep 44, kartun 2D Remotion, ricksclips.
// Legenda lokal: Rumah Hantu Darmo, Surabaya. Naskah+VO siap: 229 kata,
// VO 93,27 dtk, voice md5 ce1b380825a0dd177ade37ac5479f219.
// Hook: "Keluarga itu duduk di meja makan. Rumah itu kosong tiga puluh tahun."
// ATURAN EPISODE: fokus 1 hantu ibu pucat (2 mata besar TIDAK berkedip sesuai
// narasi + tepat 2 lengan terlipat di pangkuan); bayangan keluarga tipis di
// kursi-kursi kosong ikut kedip C16; piring STATIS di meja (kosong -> nasi
// hangat -> kosong bersih antar-shot, tidak pernah dipegang/digeser tangan);
// kursi kosong tertarik hanya beda posisi ANTAR-shot (cut), tidak didorong
// visual; tanpa beam, C1 TANPA kabut; kamera DIAM per shot (rate 0).
// ANTI-TEMPLATE: ruang makan kolonial Darmo — meja kayu panjang satu vanishing
// point, lampu gantung kuning, jendela tinggi berdebu + gorden merah tua,
// dinding hijau tua berpanel, lantai ubin kotak berdebu, karpet merah, potret
// keluarga di dinding. Malam lampu gantung -> pagi jendela terang.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2842; // 94,73 dtk — VO 93,27 + ekor 1,46; caption b<=2798
export const D0 = 0;
export type Light = "night" | "golden" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 140, light: "night", place: "hook-keluarga-di-meja-makan", blink: "close" },
  { id: 2, a: 140, b: 464, light: "night", place: "agus-satpam-suara-kursi", blink: "close" },
  { id: 3, a: 464, b: 611, light: "night", place: "masuk-lampu-gantung", blink: "close" },
  { id: 4, a: 611, b: 880, light: "night", place: "ibu-pucat-ujung-meja", blink: "close" },
  { id: 5, a: 880, b: 1052, light: "night", place: "bayangan-kursi-piring-kosong", blink: "close" },
  { id: 6, a: 1052, b: 1260, light: "night", place: "ibu-menatap-piring-kosong", blink: "close" },
  { id: 7, a: 1260, b: 1446, light: "night", place: "agus-mundur-ke-pintu", blink: "close" },
  { id: 8, a: 1446, b: 1773, light: "night", place: "keluarga-kembali-tiap-malam", blink: "close" },
  { id: 9, a: 1773, b: 1948, light: "night", place: "menunggu-makan-malam", blink: "close" },
  { id: 10, a: 1948, b: 2135, light: "night", place: "piring-nasi-hangat-tersaji", blink: "close" },
  { id: 11, a: 2135, b: 2261, light: "night", place: "kursi-bergeser-lalu-senyap", blink: "close" },
  { id: 12, a: 2261, b: 2553, light: "day", place: "pagi-piring-kosong-bersih", blink: "close" },
  { id: 13, a: 2553, b: 2842, light: "day", place: "kursi-tertarik-untuk-agus", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.light ?? "night";
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.72, -0.2], [0, 1.22, -5.7], 46, 0, 0))],
  2: [key(132, K(132, [0.4, 1.62, -1.15], [-0.55, 1.12, -5.2], 46, 0, 0))],
  3: [key(456, K(456, [-0.25, 1.68, -0.95], [0.12, 1.32, -5.7], 46, 0, 0))],
  4: [key(603, K(603, [0, 1.58, -3.35], [0, 1.32, -6.8], 46, 0, 0))],
  5: [key(872, K(872, [0, 1.74, -0.95], [0, 1.08, -5.7], 46, 0, 0))],
  6: [key(1044, K(1044, [0.6, 1.52, -3.55], [-0.05, 1.22, -6.7], 46, 0, 0))],
  7: [key(1252, K(1252, [0.35, 1.62, -1.15], [-0.5, 1.12, -5.4], 46, 0, 0))],
  8: [key(1438, K(1438, [0, 1.78, -0.5], [0, 1.18, -5.8], 46, 0, 0))],
  9: [key(1765, K(1765, [-0.55, 1.48, -3.15], [0.12, 1.12, -6.3], 46, 0, 0))],
  10: [key(1940, K(1940, [0.15, 1.38, -2.15], [-0.1, 0.92, -5.2], 46, 0, 0))],
  11: [key(2127, K(2127, [0.35, 1.62, -1.05], [-0.35, 1.08, -5.4], 46, 0, 0))],
  12: [key(2253, K(2253, [-0.15, 1.62, -1.25], [-0.32, 1.02, -5.5], 46, 0, 0))],
  13: [key(2545, K(2545, [0.15, 1.52, -1.55], [0.5, 0.92, -4.7], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[880, 0.4], [2135, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 12 });
