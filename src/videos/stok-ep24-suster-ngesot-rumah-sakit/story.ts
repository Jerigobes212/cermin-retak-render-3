// "Suster Ngesot Rumah Sakit" — Stok 50 Ep 24, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep24-suster-ngesot-rumah-sakit/): 229 kata, VO 98.62 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (12 paragraf).
// ANTI-TEMPLATE (Ajayy 2026-12-11 09:54 WIB): Ep 21 pohon asem (outdoor malam,
// bulan + lentera hangat), Ep 22 hutan bambu + desa, Ep 23 koridor gedung tua gelap —
// Ep 24 BERBEDA: koridor RUMAH SAKIT, interior dingin, lampu NEON PUTIH, lantai ubin
// pucat, dinding hijau pucat, pintu-pintu kamar diulang, pos satpam + kursi roda statis.
// Satu pagi golden (F11, jejak seretan kain). Karakter + gaya TETAP ricksclips.
// Anti-defect by design: NO held props (buku jaga DI ATAS meja, kursi roda STATIS —
// never in a hand), NO beams/flashlights (Budi TIDAK bawa senter — narasi memakai
// "lampu-lampu koridor padam/berkedip"), NO mist cards (C1 TANPA kabut tetap berlaku
// Ep 24). Night mood comes from LIGHT (neon putih dingin), never fog cards.
// SUSTER NGSOT rig: seragam putih + mata besar + tepat 2 lengan tebal (C14/C15,
// hideArms + hideLegs, mode "sit"); TANPA kaki — kodratnya ngesot. Dia TIDAK PERNAH
// berjalan/berdiri: hanya menyeret badan dengan dua lengan (pose "drag"), menunjuk
// (pose "point" F8), tersenyum + mundur (F10). QC anatomi: lengan = 2, kaki = 0.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3000; // 100.0 s @ 30 fps — VO 98.62 s + tail 1.38 s; kata terakhir VO berakhir 98.62 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..12 ----
// F1 hook: koridor RS KOSONG, wide — suara kain diseret, suster BELUM tampil (0-4.4 s)
// F2 Budi duduk di bangku pos satpam, ronda koridor lantai dua (4.4-12.4 s)
// F3 tiap malam jam dua belas: srek, srek, srek — neon berkedip, Budi mendengarkan (12.4-20.7 s)
// F4 Budi berhenti, menajamkan telinga — koridor kosong, pintu tertutup, lampu berkedip (20.7-28.6 s)
// F5 malam ketujuh: Budi berjalan pelan ke ujung koridor mengikuti suara (28.6-35.3 s)
// F6 REVEAL: suster di ujung koridor, di bawah lampu paling redup, menyeret dirinya (35.3-45.9 s)
// F7 Budi membeku — suster menatapnya, dua mata besar tenang, TANPA kaki (45.9-54.8 s)
// F8 suster menunjuk Budi, lalu menunjuk lantai di depannya (54.8-62.2 s)
// F9 Budi ingat: dua puluh tahun lalu ia anak kecil yang ditolong suster ini (62.2-75.0 s)
// F10 suster tersenyum, menyeret dirinya mundur ke dalam gelap (75.0-83.4 s)
// F11 PAGI: jejak seretan kain — panjang, lurus, berhenti di depan pos satpam (83.4-93.5 s)
// F12 malam ini Budi ronda lagi — suara itu sudah menunggu di ujung koridor (93.5-100.0 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (koridor wide) satu-satunya
 *  wide; semua shot pos/koridor adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 133, light: "night", place: "koridor-wide", blink: "wide" },
  { id: 2, a: 133, b: 373, light: "night", place: "budi-pos", blink: "close" },
  { id: 3, a: 373, b: 621, light: "night", place: "srek-srek", blink: "close" },
  { id: 4, a: 621, b: 858, light: "night", place: "koridor-kosong", blink: "close" },
  { id: 5, a: 858, b: 1059, light: "night", place: "jalan-pelan", blink: "close" },
  { id: 6, a: 1059, b: 1378, light: "night", place: "reveal-suster", blink: "close" },
  { id: 7, a: 1378, b: 1644, light: "night", place: "membeku", blink: "close" },
  { id: 8, a: 1644, b: 1866, light: "night", place: "menunjuk", blink: "close" },
  { id: 9, a: 1866, b: 2251, light: "night", place: "ingat", blink: "close" },
  { id: 10, a: 2251, b: 2502, light: "night", place: "tersenyum-mundur", blink: "close" },
  { id: 11, a: 2502, b: 2805, light: "golden", place: "jejak-pagi", blink: "close" },
  { id: 12, a: 2805, b: 3000, light: "night", place: "ronda-lagi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F11) */
export const lightAt = (f: number): Light => (f >= 2502 && f < 2805 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 11 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout koridor (sumbu Z, kamera di ujung dekat z +6, ujung jauh z -14):
//  pos satpam: meja x 0.6 z -4.3, BENCH (bangku pos) x -1.2 z -4.3 (seat y 0.30),
//  Budi duduk x -1.2 z -4.0 (SIT_Z); kursi roda statis x 1.8 z -7.5; suster di ujung
//  jauh x 0.3 z -11.5 (di bawah neon paling redup z -12.5); pintu-pintu di dinding
//  x ±2.4 pada z -3, -6.5, -10, -13; neon putih di langit-langit z -2, -5.5, -9, -12.5. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.9, 5.5], [0, 1.3, -8], 50, 0, 0))], // wide: koridor kosong, vanishing point di ujung jauh
  2: [key(133, K(133, [0.6, 1.5, -1.2], [-1.0, 1.1, -4.0], 42, 0, 0))], // Budi duduk di bangku pos
  3: [key(373, K(373, [0.4, 1.5, -1.4], [-1.0, 1.15, -4.0], 42, 0, 0))], // Budi duduk mendengarkan, neon berkedip
  4: [key(621, K(621, [1.3, 1.6, -0.2], [-0.9, 1.2, -3.2], 44, 0, 0))], // v2 (QC f700/f800 v1): v1 put Budi off-frame left (camera too far right) — camera moved right + look centred on Budi standing at (-0.9, -3.0)
  5: [key(858, K(858, [-0.4, 1.6, -0.5], [-0.4, 1.2, -5.0], 46, 0, 0))], // v2 (QC f920 v1): v1 lost Budi off-frame left (he walks close to a side camera, 9:16 horizontal FOV too narrow) — camera now ON his walk axis (x -0.4, the gap between bench and desk), he walks away down the axis
  6: [key(1059, K(1059, [0.3, 1.7, -7.9], [0.3, 1.3, -11.5], 42, 0, 0))], // v2: REVEAL suster-only (Budi absent — like Ep21 F4 ghost-only); camera 3.6 m from her, ~62% frame
  7: [key(1378, K(1378, [0.5, 1.6, -3.4], [-0.3, 1.25, -8.5], 46, 0, 0))], // two-shot: Budi depan + suster jauh
  8: [key(1644, K(1644, [0.3, 1.7, -7.9], [0.3, 1.3, -11.0], 42, 0, 0))], // suster close-up menunjuk (same distance as F6 reveal)
  9: [key(1866, K(1866, [0.6, 1.5, -1.2], [-0.9, 1.1, -4.0], 42, 0, 0))], // Budi close-up ingat (tanpa flashback)
  10: [key(2251, K(2251, [0.3, 1.7, -7.9], [0.3, 1.3, -11.8], 42, 0, 0))], // suster tersenyum, mundur ke gelap (same distance as F6 reveal)
  11: [key(2502, K(2502, [1.2, 2.2, -0.4], [0.2, 0.3, -6.5], 46, 0, 0))], // PAGI: jejak seretan di lantai + Budi berdiri
  12: [key(2805, K(2805, [1.3, 1.6, -0.2], [-0.9, 1.2, -3.2], 44, 0, 0))], // v2 (QC f2880 v1): v1 lost Budi off-frame left (same math error as F4 v1) — same proven framing as F4 v2, closing mirrors the opening beat
};
/** impact kicks: reveal suster ("ada suster", f ~1080), reveal jejak pagi ("jejak seretan kain", f ~2560) */
export const KICKS: [number, number][] = [[1080, 0.5], [2560, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2805) return { cInf: 12 }; // F12 Budi ronda lagi
  if (f >= 2502) return { cInf: 8 }; // F11 jejak pagi medium (lantai + Budi)
  if (f >= 2251) return { cInf: 12 }; // F10 suster tersenyum
  if (f >= 1866) return { cInf: 12 }; // F9 Budi ingat
  if (f >= 1644) return { cInf: 12 }; // F8 suster menunjuk
  if (f >= 1378) return { cInf: 12 }; // F7 two-shot
  if (f >= 1059) return { cInf: 12 }; // F6 reveal suster
  if (f >= 858) return { cInf: 12 }; // F5 Budi berjalan
  if (f >= 621) return { cInf: 12 }; // F4 koridor kosong
  if (f >= 373) return { cInf: 12 }; // F3 srek srek
  if (f >= 133) return { cInf: 12 }; // F2 Budi di pos
  return { cInf: 0 }; // F1 wide
};
