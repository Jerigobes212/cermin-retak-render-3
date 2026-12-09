// "Genderuwo Pasar Malam" — Stok 50 Ep 6, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep06-genderuwo-pasar-malam/): 228 kata, VO 95.59 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (mainan + daun duduk DI ATAS meja, never in a
// hand), NO beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// warm lamp/windows), never fog cards. Genderuwo rig = siluet besar gelap + dua mata
// besar merah (C15) + tepat 2 lengan tebal menggantung di sisi badan (C14, hideArms).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2910; // 97.0 s @ 30 fps — VO 95.59 s + tail 1.41 s; kata terakhir VO berakhir 95.59 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..8 ----
// F1 hook: night-market wide, Bu Lastri's toy stall under the moon (0-3.5 s)
// F2 Lastri behind her stall, toys on the table (3.5-16.2 s)
// F3 the big furry figure arrives, stands silent in front of the stall, leaves dry leaves on the table (16.2-25.4 s)
// F4 Lastri is afraid — but every time he comes, everything sells; the leaves turn into money by morning (25.4-40.5 s)
// F5 she knows the rule: take the leaves, never look into his eyes — big red eyes glowing in the dark (40.5-55.4 s)
// F6 a cloth doll falls off the table; she bends to pick it up, looks up — he stands closer; two big red eyes look back (55.4-69.2 s)
// F7 the leaves on her table turn to ash, drifting away; he does not move, only watches her (69.2-81.6 s)
// F8 morning (golden light): her stall is empty — only one green wet leaf left on the table (81.6-97.0 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (pasar wide) + F8 (lapak pagi,
 *  tanpa karakter) adalah satu-satunya wide; semua shot lapak/bangku adalah keluarga close-up
 *  per lock A2 (karakter duduk 40-55% tinggi frame). */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 106, light: "night", place: "pasar-wide", blink: "wide" },
  { id: 2, a: 106, b: 487, light: "night", place: "lapak-lastri", blink: "close" },
  { id: 3, a: 487, b: 763, light: "night", place: "lapak-genderuwo", blink: "close" },
  { id: 4, a: 763, b: 1216, light: "night", place: "bench-two", blink: "close" },
  { id: 5, a: 1216, b: 1662, light: "night", place: "lastri-close", blink: "close" },
  { id: 6, a: 1662, b: 2076, light: "night", place: "tatap-mata", blink: "close" },
  { id: 7, a: 2076, b: 2449, light: "night", place: "abu", blink: "close" },
  { id: 8, a: 2449, b: 2910, light: "golden", place: "lapak-pagi", blink: "wide" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F8) */
export const lightAt = (f: number): Light => ((f >= 2449 && f < 2910) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 8 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  F8 is a medium shot of the empty stall + the one green leaf, so the closing cliffhanger reads.
//  Lapak centre (0, 0, -6), bench at z = -4.3 (seat y 0.30), Lastri x = -0.55, table at z = -3.4,
//  genderuwo stands in front of the stall (z -1.8 in F3, closer z -2.6 in F6). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 2.6, 13], [0.5, 1.5, -6], 46, 0, 0))],
  2: [key(98, K(98, [2.2, 1.6, -1.2], [1.0, 1.3, -4.0], 42, 0, 0))],
  3: [key(479, K(479, [4.2, 2.1, 2.2], [0.9, 1.25, -3.2], 44, 0, 0))], // v2 (QC f600): v1 too tight — 2.8 m figure at 3 m filled the frame, left arm out of frame
  4: [key(755, K(755, [3.8, 2.3, 2.0], [0.6, 1.1, -3.6], 50, 0, 0))], // v3 (QC f1000): v2 hid sitting Lastri behind the genderuwo — pulled back + fov 50, genderuwo moved to (1.9,-3.0)
  5: [key(1208, K(1208, [4.0, 2.2, 1.5], [0.5, 1.15, -3.8], 50, 0, 0))], // v3: same occlusion geometry as F4 — pulled back + fov 50 so both fit
  6: [key(1654, K(1654, [4.0, 1.9, 0.6], [0.9, 1.3, -3.3], 44, 0, 0))], // v3: v2 sightline hid standing Lastri behind him — camera moved right so she reads beside him
  7: [key(2068, K(2068, [3.8, 2.1, 1.2], [0.8, 1.1, -3.4], 50, 0, 0))], // v4 (QC f2200): v3 cut the genderuwo's left half off — pulled back + fov 50 so both his eyes + both arms fit
  8: [key(2441, K(2441, [3.5, 2.2, 2.0], [0.8, 1.0, -3.6], 48, 0, 0))], // v4 (QC f2600): v3 was a table close-up — pulled back to a medium-wide: whole stall + golden sky, "pagi, lapak kosong" reads
};
/** impact kicks: the eye contact ("menatap balik", f ~2047), the leaves turn to ash ("berubah", f ~2137) */
export const KICKS: [number, number][] = [[2047, 0.5], [2137, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2449) return { cInf: 8 }; // F8 closing medium (empty stall + green leaf)
  if (f >= 2076) return { cInf: 12 }; // F7 ash medium
  if (f >= 1662) return { cInf: 12 }; // F6 eye-contact close-up
  if (f >= 1216) return { cInf: 12 }; // F5 Lastri close-up
  if (f >= 763) return { cInf: 12 }; // F4 two-shot
  if (f >= 487) return { cInf: 12 }; // F3 arrival two-shot
  if (f >= 106) return { cInf: 12 }; // F2 stall close-up
  return { cInf: 0 }; // F1 wide
};
