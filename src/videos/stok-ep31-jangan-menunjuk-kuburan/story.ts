// "Jangan Menunjuk Kuburan" — Stok 50 Ep 31, kartun 2D Remotion, gaya ricksclips.
// Pamali (jangan menunjuk kuburan). Script + VO siap
// (~/shorts/stok-ep31-jangan-menunjuk-kuburan/): 230 kata, VO 104,85 dtk,
// vdc_2561 speed 112. Flights = batas paragraf words.json (13 paragraf).
// Hook: "Ia menunjuk kuburan itu. Malam ini, bangku cadangan terisi."
// Anti-defect: TANPA prop dipegang (mesin pemotong rumput STATIS di tanah,
// tangan Mang Udin tidak menyentuhnya), TANPA beam (lampu lapangan = glow
// kecil + pool cahaya rata di tanah), TANPA kabut kartu (C1). Jari kebas =
// lengan menunjuk STATIS (tidak bergerak, tanda getar statis di jari).
// Jejak lompatan pagi = marka oval STATIS di tanah menuju kuburan.
// Pocong duduk: hem kafan di atas bangku cadangan, 0 kaki stik (hideLegs),
// wajah 2 mata besar gelap (C15) + tepat 2 lengan pangkuan (C14, hideArms).
// Kaki duduk Mang Udin terlihat (C10, F9). Kedip C16 dari base.
// ANTI-TEMPLATE: identitas lokasi SENDIRI — lapangan bola desa sore
// (rumput bergaris putih + lingkaran tengah, gawang putih, pagar kawat,
// kuburan tua berpohon kamboja di seberang pagar, bangku cadangan beratap
// dugout, tiang lampu lapangan, mesin pemotong rumput merah). Beda dari
// tambak Ep 30, tanjakan Ep 29, lobi Ep 28. Waktu: sore keemasan (F2-F3)
// -> malam lampu lapangan (F1 hook + F4-F11) -> pagi keemasan (F12-F13).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3189; // 106,30 dtk @30fps — VO 104,85 dtk + ekor 1,45 dtk; caption terakhir b=3156
export const D0 = 0;
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// F1 hook: pocong duduk di bangku cadangan malam ini (0-4,3 dtk)
// F2 sore: Mang Udin memotong rumput, kuburan di seberang pagar (4,3-14,1)
// F3 menunjuk ke seberang sambil tertawa bercanda (14,1-21,6)
// F4 malam lembur, lampu lapangan menyala, bangku cadangan kosong (21,6-30,0)
// F5 bunyi lompatan pelan mendekat dari kuburan (30,0-38,4)
// F6 menoleh: pocong duduk di bangku cadangan (38,4-47,9)
// F7 pocong diam menatap, tidak marah (47,9-54,4)
// F8 jari telunjuk kebas, tak bisa diturunkan (54,4-62,9)
// F9 mengerti: duduk di ujung bangku, lengan masih terangkat kebas (62,9-70,0)
// F10 tangan kiri menurunkan tangan kanan, menunduk, permisi (70,0-80,3)
// F11 jari bisa digerakkan, pocong mengangguk lalu melompat pergi (80,3-88,1)
// F12 pagi: bangku kosong, jejak lompatan menuju kuburan (88,1-96,4)
// F13 tak pernah lagi menunjuk; bangku tak pernah benar-benar kosong (96,4-106,3)
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 129, light: "night", place: "hook-bangku-terisi", blink: "close" },
  { id: 2, a: 129, b: 422, light: "golden", place: "sore-potong-rumput", blink: "close" },
  { id: 3, a: 422, b: 647, light: "golden", place: "menunjuk-tertawa", blink: "close" },
  { id: 4, a: 647, b: 899, light: "night", place: "malam-lembur-bangku-kosong", blink: "close" },
  { id: 5, a: 899, b: 1152, light: "night", place: "lompatan-mendekat", blink: "close" },
  { id: 6, a: 1152, b: 1438, light: "night", place: "pocong-duduk-bangku", blink: "close" },
  { id: 7, a: 1438, b: 1631, light: "night", place: "pocong-menatap", blink: "close" },
  { id: 8, a: 1631, b: 1887, light: "night", place: "jari-kebas", blink: "close" },
  { id: 9, a: 1887, b: 2099, light: "night", place: "mengerti-duduk", blink: "close" },
  { id: 10, a: 2099, b: 2409, light: "night", place: "menunduk-permisi", blink: "close" },
  { id: 11, a: 2409, b: 2644, light: "night", place: "pocong-melompat-pergi", blink: "close" },
  { id: 12, a: 2644, b: 2893, light: "golden", place: "pagi-jejak-lompatan", blink: "close" },
  { id: 13, a: 2893, b: 3189, light: "golden", place: "bangku-tak-kosong", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const timeline = makeTimeline(FLIGHTS, XFADE);
export const lightAt = (f: number): Light =>
  (f >= 129 && f < 647) || f >= 2644 ? "golden" : "night";
export const lightForFlight = (id: number): Light =>
  id === 2 || id === 3 || id === 12 || id === 13 ? "golden" : "night";

// Kamera STATIS per shot (A1/A2), K rate 0 semua. Layout: bangku cadangan
// dugout di z=-4,3 (pocong duduk x=0,9, Mang Udin duduk x=-1,0, SIT_Z=-4,0),
// pagar kawat z=-7, kuburan tua z=-9..-14 di seberang pagar, gawang kiri
// jauh (-5,5,-11), tiang lampu lapangan kanan (4,2,-6), garis putih lapangan
// di rumput foreground. Close-up karakter 40-70% tinggi frame.
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0.9, 1.35, -0.7], [0.9, 0.95, -4.2], 46, 0, 0))],
  2: [key(121, K(121, [0.2, 1.7, 1.5], [-0.3, 0.95, -4.8], 46, 0, 0))],
  3: [key(414, K(414, [-0.1, 1.55, -0.4], [-0.35, 1.05, -4.4], 46, 0, 0))],
  4: [key(639, K(639, [-0.4, 1.65, 1.4], [-0.25, 0.9, -4.8], 46, 0, 0))],
  5: [key(891, K(891, [-0.6, 1.6, 1.2], [0.1, 0.9, -5.2], 46, 0, 0))],
  6: [key(1144, K(1144, [0.0, 1.55, 1.4], [0.0, 0.9, -4.4], 46, 0, 0))],
  7: [key(1430, K(1430, [0.9, 1.3, -1.15], [0.9, 0.95, -4.2], 46, 0, 0))],
  8: [key(1623, K(1623, [-0.35, 1.5, -0.5], [-0.5, 1.05, -4.3], 46, 0, 0))],
  9: [key(1879, K(1879, [0.0, 1.5, 1.3], [0.0, 0.88, -4.4], 46, 0, 0))],
  10: [key(2091, K(2091, [-0.3, 1.5, -0.7], [-0.55, 1.0, -4.3], 46, 0, 0))],
  11: [key(2401, K(2401, [-0.1, 1.6, 1.5], [0.15, 0.9, -4.9], 46, 0, 0))],
  12: [key(2636, K(2636, [-0.7, 1.75, 1.5], [0.1, 0.65, -5.4], 46, 0, 0))],
  13: [key(2885, K(2885, [-0.2, 1.55, 1.1], [-0.1, 0.9, -4.5], 46, 0, 0))],
};
export const KICKS: [number, number][] = [[1245, 0.5], [1700, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 1438 && f < 1631) return { cInf: 8 };
  return { cInf: 12 };
};
