// "Jailangkung Rumah Tua" — Stok 50 Ep 15, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep15-jailangkung-rumah-tua/): 222 kata, VO 106.41 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (14 paragraphs, 14 flights).
// Anti-defect by design: NO held props (Dimas carries NOTHING — the book sits OPEN
// on the bench beside him in F6, the paper lies STATIC on the terrace floor in
// F10/F11, never in a hand — lock C2); NO beams/flashlights; NO fog cards. Night
// mood comes from LIGHT (moon key + warm terrace lamp + warm house windows), never
// fog (C1). The jailangkung rig is NEW: a small WOODEN doll — flat wood shapes,
// NEVER particles; readable face = two big CHARCOAL eyes (C15) + exactly 2 wooden
// arms (C14, hideArms — pola pocong v2 / leak Ep 8), always facing camera in
// close-up (C15). The paper's two lines are in DIFFERENT handwriting (twist: line 2
// is Dimas's own handwriting) — two separate paper textures, line 1 only in F10,
// both lines in F11 (the flip happens across the F10->F11 dissolve). One main
// location (old house terrace); the morning plays in the SAME location — no second
// set. The attic door is IN the same house wall, up the wooden stairs.
// 9:16 NARROW (lesson Ep 10): horizontal half-FOV cuma ~13,4° di fov 46 — semua
// penempatan orang di sisi teras DIHITUNG yaw-nya terhadap sumbu look, bukan ditebak.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3235; // 107.83 s @ 30 fps — VO 106.41 s + ekor 1.41 s; kata terakhir VO berakhir 106.41 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..14 ----
// F1 hook: wide at night — the old house at the village edge, the rocking chair on the terrace, empty (0-5.5 s)
// F2 Dimas the student finds a small wooden doll in the attic, clearing the old owner's things (5.5-15.0 s)
// F3 the doll is a jailangkung. Wooden body, two arms stiff as dry twigs, two big eyes drawn in charcoal (15.0-25.5 s)
// F4 Dimas laughs. Playfully he calls its name, three times, slowly, as in the old stories (25.5-33.9 s)
// F5 that night the old house is very quiet, only crickets from the back garden (33.9-39.4 s)
// F6 Dimas sits on the terrace reading a book, until his eyes grow heavy (39.4-43.8 s)
// F7 as he is about to go in, he stops. On the terrace the rocking chair moves by itself, very slowly. And on it... sits the wooden doll (43.8-53.9 s)
// F8 its two charcoal eyes stare at Dimas. Silent... Then, very slowly, its eyes blink (53.9-61.0 s)
// F9 Dimas steps back one step. The rocking chair stops. The doll does not move again, as before, like an ordinary doll (61.0-68.9 s)
// F10 but on the terrace floor there is a sheet of paper. On it, written in trembling letters: "JANGAN PANGGIL AKU LAGI." (68.9-77.9 s)
// F11 Dimas swallows. He takes the paper, turns it... And under the writing there is a second line. Written in his own handwriting: "Tapi aku sudah memanggilmu." (77.9-89.8 s)
// F12 in the morning the rocking chair is empty. The doll is gone (89.8-93.6 s)
// F13 Dimas goes up to the attic to look for the doll. But the attic door is locked... from the inside (93.6-99.9 s)
// F14 and from behind the door comes the sound of the rocking chair creaking softly. Krek... Krek... Krek... (99.9-107.8 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (wide) adalah satu-satunya
 *  wide; semua shot lain close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 164, light: "night", place: "rumah-wide", blink: "wide" },
  { id: 2, a: 164, b: 449, light: "night", place: "loteng-petil", blink: "close" },
  { id: 3, a: 449, b: 764, light: "night", place: "boneka-dekat", blink: "close" },
  { id: 4, a: 764, b: 1016, light: "night", place: "dimas-memanggil", blink: "close" },
  { id: 5, a: 1016, b: 1181, light: "night", place: "rumah-sunyi", blink: "wide" },
  { id: 6, a: 1181, b: 1313, light: "night", place: "dimas-membaca", blink: "close" },
  { id: 7, a: 1313, b: 1617, light: "night", place: "kursi-bergoyang", blink: "close" },
  { id: 8, a: 1617, b: 1831, light: "night", place: "mata-mengedip", blink: "close" },
  { id: 9, a: 1831, b: 2065, light: "night", place: "dimas-mundur", blink: "close" },
  { id: 10, a: 2065, b: 2336, light: "night", place: "kertas-lantai", blink: "close" },
  { id: 11, a: 2336, b: 2695, light: "night", place: "baris-kedua", blink: "close" },
  { id: 12, a: 2695, b: 2808, light: "golden", place: "pagi-kosong", blink: "close" },
  { id: 13, a: 2808, b: 2998, light: "golden", place: "pintu-loteng", blink: "close" },
  { id: 14, a: 2998, b: 3235, light: "golden", place: "krek-krek", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the three morning flights (F12-F14) */
export const lightAt = (f: number): Light => ((f >= 2695) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 12 || id === 13 || id === 14 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (standing character 50-70% of
//  frame height); the wide is used ONLY for the F1 establishing shot (F5 is a quiet
//  wide of the same terrace, same framing family).
//  Layout: terrace floor z -6.4..-2.8 in front of the house wall (z -6.5); the ROCKING
//  CHAIR stands at (0.3, -4.8); the BENCH at (-1.9, -4.3); the CHEST at (1.7, -5.4);
//  the PAPER lies at (0.9, -3.9); the ATTIC DOOR is high in the wall at (1.5, 2.3, -6.45)
//  up the wooden stairs. Dimas walks/stands on the terrace, never behind the wall. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [3, 2.6, 13], [-1.5, 1.5, -6], 46, 0, 0))], // wide: moon in frame, old house mid-distance, terrace + empty rocking chair
  2: [key(156, K(156, [0.6, 1.7, -2.2], [1.3, 1.1, -5.3], 46, 0, 0))], // Dimas at the open chest by the stairs, peering in
  3: [key(441, K(441, [1.5, 1.4, -4.3], [1.7, 0.85, -5.4], 46, 0, 0))], // doll close-up v3: look LOWERED — v2 had the caption covering the two wooden arms the narration is describing ("tangannya dua"); now face + arms sit above the caption line
  4: [key(756, K(756, [0.2, 1.7, -1.6], [0.2, 1.2, -4.4], 46, 0, 0))], // Dimas close-up laughing, calling the name three times
  5: [key(1008, K(1008, [2.6, 2.4, 11], [-1.2, 1.4, -6], 46, 0, 0))], // quiet wide: terrace + chair still, crickets — same framing family as F1
  6: [key(1173, K(1173, [-1.2, 1.7, -1.4], [-1.9, 0.8, -4.3], 46, 0, 0))], // Dimas sitting v2: pulled BACK + look lowered — v1 (z -1.8) cut his feet off at the bottom edge and the book half out of frame right
  7: [key(1305, K(1305, [-0.3, 1.7, -0.6], [-0.3, 1.1, -4.6], 46, 0, 0))], // two-shot v2: pulled BACK — v1 (z -1.6, look +x) cut Dimas off-frame left (13.4° half-FOV); now both Dimas (-0.9) and the doll (0.3) fit
  8: [key(1609, K(1609, [0.3, 1.45, -2.9], [0.3, 1.05, -4.8], 46, 0, 0))], // doll close-up v2: look lowered so the face sits HIGHER in frame — v1 had the caption covering the carved mouth
  9: [key(1823, K(1823, [-0.45, 1.7, 0.2], [-0.45, 1.1, -4.2], 46, 0, 0))], // Dimas stepped back, chair stopped, doll still — v2 2026-12-10: v1 cut Dimas half off left + the doll half off right (camera too close for the 1.5 m span); v2 pulls back into the yard so both fit
  10: [key(2057, K(2057, [0.9, 1.6, -1.3], [0.75, 0.7, -4.0], 46, 0, 0))], // paper close-up v3 2026-12-10: v2 fixed the doll + Dimas but cut the paper's right edge (paper spans past the 13.4° half-FOV); v3 pulls back + shifts the look right so the paper is fully in frame
  11: [key(2328, K(2328, [0.5, 1.5, -1.0], [0.55, 0.85, -4.0], 46, 0, 0))], // Dimas + paper v2 2026-12-10: v1 cropped Dimas's head at the top + cut the paper's right edge (both lines unreadable); v2 pulls back so Dimas is fully in frame and the paper sits below the caption line, fully in frame
  12: [key(2687, K(2687, [-0.6, 1.6, -0.8], [-0.2, 1.0, -4.7], 46, 0, 0))], // morning: Dimas + the EMPTY rocking chair, doll gone — v2 2026-12-10: v1 cut Dimas half off at the left edge (look pointed too far right for the 1.55 m span); v2 pulls back + shifts left so Dimas and the chair both fit
  13: [key(2800, K(2800, [0.4, 1.5, -1.6], [1.3, 1.3, -6.3], 46, 0, 0))], // Dimas at the foot of the stairs, looking up at the locked attic door — v2 2026-12-10: v1 put the caption across Dimas's eyes + cut his feet; v2 pulls back + lowers the look so his eyes sit above the caption line and his feet fit
  14: [key(2990, K(2990, [0.5, 2.2, -0.5], [1.0, 1.4, -6.3], 46, 0, 0))], // attic door close-up, rocking chair creaking below in frame (camera pulled back + high so both fit the 46° vertical FOV)
};
/** impact kicks: the hook reveal ("Tadi malam, ia di sana", f 100), the blink
 *  ("matanya berkedip", f ~1785) */
export const KICKS: [number, number][] = [[100, 0.5], [1785, 0.4]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2998) return { cInf: 12 }; // F14 attic door
  if (f >= 2808) return { cInf: 12 }; // F13 locked door
  if (f >= 2695) return { cInf: 12 }; // F12 empty chair
  if (f >= 2336) return { cInf: 12 }; // F11 second line
  if (f >= 2065) return { cInf: 12 }; // F10 paper
  if (f >= 1831) return { cInf: 12 }; // F9 stepped back
  if (f >= 1617) return { cInf: 12 }; // F8 blinking eyes
  if (f >= 1313) return { cInf: 12 }; // F7 moving chair
  if (f >= 1181) return { cInf: 12 }; // F6 reading
  if (f >= 1016) return { cInf: 0 }; // F5 quiet wide
  if (f >= 764) return { cInf: 12 }; // F4 calling
  if (f >= 449) return { cInf: 12 }; // F3 doll close-up
  if (f >= 164) return { cInf: 12 }; // F2 chest
  return { cInf: 0 }; // F1 wide
};
