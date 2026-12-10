// "Pocong Sekolah" — Stok 50 Ep 12, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep12-pocong-sekolah/): 228 kata, VO 93.69 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json.
// Anti-defect by design: NO held props (tas Pak Min DUDUK DI ATAS bangku, never in a
// hand; tulisan kapur adalah TEKS 2D di papan tulis, never a loose prop), NO
// beams/flashlights, NO mist cards. Night mood comes from LIGHT (moon key +
// moonlight slit from the ajar 3A door), never fog cards. All corridor/classroom
// lamps are OFF at night (P3: "semua lampu sudah ia matikan").
// Pocong kecil = rig pocong v2 base, skala 0,8, duduk di bangku paling depan kelas 3A.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2853; // 95.10 s @ 30 fps — VO 93.69 s + tail 1.41 s; kata terakhir VO berakhir 93.69 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per shot, back to back, ids 1..9 ----
// F1 hook: school yard wide, SD building under the moon (0-3.9 s)
// F2 Pak Min walks the corridor, locking classroom doors one by one (3.9-13.3 s)
// F3 the corridor goes dark; "Duk. Duk. Duk." — Pak Min stops, listens (13.3-30.8 s)
// F4 the 3A classroom door stands ajar; moonlight slips through the crack (30.8-37.1 s)
// F5 Pak Min pushes the door; a small pocong sits on the front bench (37.1-44.1 s)
// F6 close: the pocong stares — two big dark eyes, arms folded in its lap (44.1-57.3 s)
// F7 the pocong raises one arm, points at the blackboard: unfinished homework, "Pak Min" (57.3-74.1 s)
// F8 twenty years ago — the boy died before handing in his last homework; he waits (74.1-85.2 s)
// F9 morning (golden light): the front bench is occupied — by Pak Min's own bag; the homework is gone (85.2-95.1 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (school wide) satu-satunya
 *  wide; semua shot koridor/kelas adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 117, light: "night", place: "school-wide", blink: "wide" },
  { id: 2, a: 117, b: 400, light: "night", place: "corridor-lock", blink: "close" },
  { id: 3, a: 400, b: 923, light: "night", place: "corridor-dark", blink: "close" },
  { id: 4, a: 923, b: 1113, light: "night", place: "door-3a", blink: "close" },
  { id: 5, a: 1113, b: 1323, light: "night", place: "classroom-enter", blink: "close" },
  { id: 6, a: 1323, b: 1719, light: "night", place: "pocong-close", blink: "close" },
  { id: 7, a: 1719, b: 2223, light: "night", place: "blackboard-point", blink: "close" },
  { id: 8, a: 2223, b: 2555, light: "night", place: "twenty-years", blink: "close" },
  { id: 9, a: 2555, b: 2853, light: "golden", place: "morning-bag", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F9) */
export const lightAt = (f: number): Light => ((f >= 2555) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 9 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout: school back wall z = -7 (doors at x = -5, 0, 5 — 3A at x = 5, far end of the
//  corridor); veranda columns z = -4.2; classroom blackboard on the wall at x = 0.55,
//  y 1.4-2.6; front bench (pocong seat) z = -4.3, pocong x = 0.55; front desk z = -5.2. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 2.0, 4], [-3, 1.3, -7], 50, 0, 0))], // v4 (QC f50 v3): roof slab reads as a floating beam against the sky — look lower so the slab rides up/out
  2: [key(109, K(109, [-2, 1.7, -0.5], [0, 1.1, -5.5], 44, 0, 0))], // v1: Pak Min walks the corridor left->right
  3: [key(392, K(392, [2.5, 1.6, -2.0], [1.5, 1.2, -5.5], 44, 0, 0))], // v1: Pak Min stops, listens toward 3A
  4: [key(915, K(915, [1.2, 1.6, -1.0], [4.6, 1.3, -6.8], 44, 0, 0))], // v4 (QC f1000 v3): camera face-on to the swung door + x=4 column hid the gap — shift left so the wedge + slit clear the column
  5: [key(1105, K(1105, [1.0, 1.55, 0.6], [-0.1, 1.05, -4.2], 48, 0, 0))], // v2 (QC f1200 v1): Pak Min half out left + board cut right — pulled back, centred on both
  6: [key(1315, K(1315, [0.9, 1.5, -1.0], [0.55, 1.0, -4.0], 42, 0, 0))], // v2 (QC f1500 v1): more frontal — billboard yaw swung the card behind the seat plank
  7: [key(1711, K(1711, [1.8, 1.4, -0.2], [0.55, 0.9, -5.5], 48, 0, 0))], // v3 (QC f1900 v2): caption STILL covered the eyes — look lower so the head rides higher
  8: [key(2215, K(2215, [1.4, 1.7, -0.2], [-0.2, 1.1, -4.2], 48, 0, 0))], // v2 (QC f2400 v1): Pak Min half out left — pulled left
  9: [key(2547, K(2547, [2.0, 1.5, -0.8], [0.55, 0.45, -4.3], 44, 0, 0))], // v4 (QC f2700 v3): bag reads blue now but caption still clips its bottom — look lower again
};
/** impact kicks: "Duk." first series (f ~480), "Duk." closer series (f ~855), "Nama Pak Min." (f ~2178) */
export const KICKS: [number, number][] = [[480, 0.4], [855, 0.4], [2178, 0.3]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2555) return { cInf: 12 }; // F9 morning close-up
  if (f >= 2223) return { cInf: 12 }; // F8 two-shot
  if (f >= 1719) return { cInf: 12 }; // F7 blackboard close-up
  if (f >= 1323) return { cInf: 12 }; // F6 pocong close-up
  if (f >= 1113) return { cInf: 12 }; // F5 classroom two-shot
  if (f >= 923) return { cInf: 12 }; // F4 door close-up
  if (f >= 400) return { cInf: 12 }; // F3 corridor medium
  if (f >= 117) return { cInf: 12 }; // F2 corridor medium
  return { cInf: 0 }; // F1 wide
};
