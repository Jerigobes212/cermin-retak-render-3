// "Jangan Menyebut Nama Orang Mati Tengah Malam" — Stok 50 Ep 48, kartun 2D
// Remotion, ricksclips. Pamali: jangan menyebut nama orang mati tengah malam.
// Naskah+VO siap: 226 kata, VO 94,60 dtk, voice md5 6f08a44a5271805b8f5a95d1bc2b45e7.
// Hook: "Ia menyebut nama itu tengah malam. Saf belakang terisi satu."
// ATURAN EPISODE: pocong saf belakang duduk statis hormat di atas sajadah
// Pak Saman — wajah terbaca 2 mata besar + tepat 2 lengan di pangkuan,
// kedip C16 (narasi tidak menyebut tidak berkedip); Pak Ilyas marbot peci +
// sarung, tepat 2 lengan tergantung, kaki terlihat, kedip C16. Sajadah
// STATIS tanpa pengecualian (tidak dipegang/dilipat tangan di layar; hangat
// = glow statis berdenyut halus F11), tanpa prop dipegang, tanpa beam,
// C1 TANPA kabut/mist, kamera DIAM per shot (rate 0), bayangan
// gelap-halus-sejajar-menempel.
// ANTI-TEMPLATE / IDENTITAS LOKASI: interior masjid tua ujung kampung —
// karpet saf hijau-teal bergaris saf krem satu vanishing point ke mihrab
// lengkung di ujung, mimbar kayu kanan, pilar kayu, jendela lengkung kisi
// (bulan kecil), lampu gantung kuningan hangat, jam dinding pukul dua belas,
// tumpukan sajadah terlipat statis. Tengah malam inti cerita: palet/sumber
// cahaya divariasikan antar-shot (lampu hangat -> berkedip sekali + dingin
// biru jendela -> fajar golden -> pagi day -> malam lagi).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";
export { FPS }; export type { V3 };
export const TOTAL = 2880; // 96,0 dtk — VO 94,60 + ekor 1,40
export const D0 = 0;
export type Light = "night" | "golden" | "day";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 112, light: "night", place: "hook-pocong-saf-belakang", blink: "close" },
  { id: 2, a: 112, b: 350, light: "night", place: "ilyas-marbot-merapikan-saf", blink: "wide" },
  { id: 3, a: 350, b: 610, light: "night", place: "pukul-dua-belas-sajadah-saman", blink: "close" },
  { id: 4, a: 610, b: 1005, light: "night", place: "menyebut-nama-lampu-berkedip", blink: "close" },
  { id: 5, a: 1005, b: 1161, light: "night", place: "menoleh-pocong-duduk", blink: "close" },
  { id: 6, a: 1161, b: 1423, light: "night", place: "close-pocong-mata-lengan", blink: "close" },
  { id: 7, a: 1423, b: 1672, light: "night", place: "pamali-gemetar-tidak-lari", blink: "close" },
  { id: 8, a: 1672, b: 1892, light: "night", place: "saman-tidak-pernah-tinggal-subuh", blink: "close" },
  { id: 9, a: 1892, b: 2120, light: "golden", place: "fajar-iqamah-kain-putih-berdiri", blink: "wide" },
  { id: 10, a: 2120, b: 2387, light: "golden", place: "salat-subuh-bersama-sunyi", blink: "close" },
  { id: 11, a: 2387, b: 2615, light: "day", place: "pagi-saf-kosong-sajadah-hangat", blink: "close" },
  { id: 12, a: 2615, b: 2880, light: "night", place: "malam-berikutnya-menyebut-namanya", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile => FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightForFlight = (id: number): Light => FLIGHTS.find((fl) => fl.id === id)?.light ?? "night";
export const lightAt = (f: number): Light => FLIGHTS.find((fl) => f >= fl.a && f < fl.b)?.light ?? "night";
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.55, 1.35, -0.9], [0.55, 0.92, -4.0], 46, 0, 0))],
  2: [key(104, K(104, [-0.3, 1.75, -0.5], [-0.15, 1.05, -5.2], 46, 0, 0))],
  3: [key(342, K(342, [0.05, 1.6, -0.65], [0.0, 0.98, -4.6], 46, 0, 0))],
  4: [key(602, K(602, [-0.2, 1.55, -1.15], [-0.2, 1.12, -4.2], 46, 0, 0))],
  5: [key(997, K(997, [0.0, 1.6, 0.15], [0.0, 0.98, -4.4], 46, 0, 0))],
  6: [key(1153, K(1153, [0.6, 1.32, -1.1], [0.6, 0.9, -4.1], 46, 0, 0))],
  7: [key(1415, K(1415, [0.0, 1.62, 0.3], [0.0, 0.98, -4.5], 46, 0, 0))],
  8: [key(1664, K(1664, [-0.25, 1.6, -0.45], [-0.1, 1.05, -4.6], 46, 0, 0))],
  9: [key(1884, K(1884, [0.05, 1.72, -0.35], [0.05, 1.05, -5.0], 46, 0, 0))],
  10: [key(2112, K(2112, [0.0, 1.66, -0.55], [0.0, 1.02, -4.8], 46, 0, 0))],
  11: [key(2379, K(2379, [0.0, 1.52, -0.65], [0.0, 0.85, -4.3], 46, 0, 0))],
  12: [key(2607, K(2607, [0.0, 1.56, -0.5], [0.05, 0.95, -4.2], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1005, 0.4], [2615, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => ({ cInf: 12 });
