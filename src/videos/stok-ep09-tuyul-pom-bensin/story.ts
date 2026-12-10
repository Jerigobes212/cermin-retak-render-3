// "Tuyul Pom Bensin" — Stok 50 Ep 9, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep09-tuyul-pom-bensin/): 229 kata, VO 103.12 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (koin di genggaman/telapak tuyul digambar DI
// tangan veil + koin statis DI ATAS meja/tanah, never a loose prop in a hand), NO
// beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards. Tuyul rig dipakai ulang dari Ep 1
// (kid build, botak, 2 lengan tebal di pangkuan via veil + hideArms).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3094; // 103.13 s @ 30 fps — VO 103.12 s + tail 0.01 s; kata terakhir VO berakhir 103.12 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: SPBU wide, kanopi + 3 pompa + kios di bawah bulan (0-4.0 s)
// F2 Rudi di kios menghitung laci kasir, monitor CCTV kecil (4.0-20.8 s)
// F3 Rudi duduk di bangku kios menunggu, lampu kanopi kuning, jalanan sepi (20.8-31.7 s)
// F4 tuyul merangkak keluar dari bawah pompa, menggenggam koin, menatap Rudi (31.7-45.5 s)
// F5 Rudi + tuyul saling menatap; tuyul mengangkat lengan, menunjuk tutup tangki (45.5-59.4 s)
// F6 Rudi berjongkok mengangkat tutup tangki: peti kayu + koin tua 1980 + satu koin bernama Rudi (59.4-75.2 s)
// F7 pagi golden: laci kasir penuh koin meluber, pompa nomor tiga padam (75.2-92.0 s)
// F8 malam lagi: Rudi jaga di kios, jejak kaki kecil dari pompa tiga menuju kios yang lampunya padam (92.0-103.1 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (SPBU wide) satu-satunya
 *  wide; semua shot kios/pompa/tangki adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 121, light: "night", place: "spbu-wide", blink: "wide" },
  { id: 2, a: 121, b: 625, light: "night", place: "kios-rudi", blink: "close" },
  { id: 3, a: 625, b: 951, light: "night", place: "kios-menunggu", blink: "close" },
  { id: 4, a: 951, b: 1366, light: "night", place: "pompa-tuyul", blink: "close" },
  { id: 5, a: 1366, b: 1782, light: "night", place: "tunjuk-tangki", blink: "close" },
  { id: 6, a: 1782, b: 2257, light: "night", place: "tangki-peti", blink: "close" },
  { id: 7, a: 2257, b: 2759, light: "golden", place: "pagi-laci", blink: "close" },
  { id: 8, a: 2759, b: 3094, light: "night", place: "jejak-malam", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F7) */
export const lightAt = (f: number): Light => ((f >= 2257 && f < 2759) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout: kios (0, -7.0), bench (0, -4.3), pumps P1 (-2.6, -5.4) / P2 (2.6, -5.4) /
//  P3 (3.6, -5.6, the dead one — moved in from 4.4 so F7 fits it), tank lid (1.2, -3.4) foreground, canopy slab y 3.7. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [8, 2.4, 13], [-0.5, 2.0, -6], 46, 0, 0))], // v3 (QC f50 v2): moon STILL clipped top-left — look left + up toward it (moon sits ~20 deg off-axis now, inside the frame)
  2: [key(113, K(113, [1.2, 1.7, -3.2], [-0.4, 1.2, -6.6], 44, 0, 0))], // v2 (QC f300): v1 put Rudi right-of-centre against the dark wall — centred on him now
  3: [key(617, K(617, [1.2, 1.6, -1.6], [-0.5, 1.0, -4.3], 44, 0, 0))], // v2 (QC f750): v1 put Rudi at the extreme left edge, half out of frame
  4: [key(943, K(943, [0.6, 1.9, 0.6], [0.4, 0.9, -4.5], 50, 0, 0))], // v3 (QC f1100 v2): portrait frame is narrow — Rudi STILL half out left; tuyul moved to (1.4,-4.7) + camera pulled back
  5: [key(1358, K(1358, [0.6, 1.7, -0.3], [0.3, 0.7, -3.85], 48, 0, 0))], // v4 (QC f1500 v3): tank lid half out of the bottom-right corner — look down + right so the pointing target is in frame
  6: [key(1774, K(1774, [1.2, 1.7, 0.0], [1.0, 0.5, -3.6], 48, 0, 0))], // v4 (QC f2000 v3): peti NOT visible at all (below the bottom edge) — look down; peti moved INTO the hole (1.05,-3.5)
  7: [key(2249, K(2249, [2.25, 2.1, 2.0], [2.25, 1.0, -5.6], 52, 0, 0))], // v4 (QC f2400): Rudi only a sliver at the left edge + drawer unreadable — restaged: P3 4.4->3.6, drawer to counter right end (0.9), Rudi in front of counter (1.6,-5.2)
  8: [key(2751, K(2751, [3.2, 2.0, 0.6], [1.0, 1.0, -5.2], 48, 0, 0))],
};
/** impact kicks: "Kring. Kring." (f ~1037), "Lampunya padam." (f ~2615) */
export const KICKS: [number, number][] = [[1037, 0.4], [2615, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2759) return { cInf: 8 }; // F8 closing medium
  if (f >= 2257) return { cInf: 12 }; // F7 morning close-up
  if (f >= 1782) return { cInf: 12 }; // F6 tank close-up
  if (f >= 1366) return { cInf: 12 }; // F5 two-shot
  if (f >= 951) return { cInf: 12 }; // F4 tuyul two-shot
  if (f >= 625) return { cInf: 12 }; // F3 waiting medium
  if (f >= 121) return { cInf: 12 }; // F2 kiosk close-up
  return { cInf: 0 }; // F1 wide
};
