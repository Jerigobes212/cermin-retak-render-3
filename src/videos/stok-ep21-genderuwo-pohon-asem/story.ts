// "Genderuwo Pohon Asem" — Stok 50 Ep 21, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep21-genderuwo-pohon-asem/): 226 kata, VO 92.55 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (14 paragraf).
// Anti-defect by design: NO held props (asbak + puntung STATIS di atas bangku/tanah,
// never in a hand), NO beams/flashlights, NO mist cards (C1 TANPA kabut tetap berlaku
// Ep 21 — lihat tracker). Night mood comes from LIGHT (moon key + warm lantern),
// never fog cards. Genderuwo rig = Ep 6 verbatim (siluet bergerigi + dua mata besar
// merah (C15) + tepat 2 lengan tebal (C14, hideArms)); Yanto di bangku BAWAH,
// genderuwo duduk di dahan ATAS — tidak menutupi Yanto.
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 2819; // 93.97 s @ 30 fps — VO 92.55 s + tail 1.42 s; kata terakhir VO berakhir 92.55 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..14 ----
// F1 hook: wide pohon asem malam, bangku bambu di bawahnya, Yanto kecil duduk (0-3.9 s)
// F2 Yanto nongkrong di bangku, asbak statis di sampingnya (3.9-11.9 s)
// F3 "Seminggu ini, ada yang ikut nongkrong" — two-shot: Yanto bawah + dahan atas (11.9-14.8 s)
// F4 genderuwo di dahan paling rendah, dua mata besar merah (14.8-20.9 s)
// F5 Yanto pura-pura tidak melihat, menatap lurus ke depan (20.9-26.9 s)
// F6 rokok di asbak berkurang sendiri — close-up asbak statis (26.9-34.2 s)
// F7 PAGI: Yanto menghitung puntung di bawah pohon (34.2-41.2 s)
// F8 malam ketujuh, Yanto menatap ke atas — dua lengan besar bertumpu di dahan (41.2-50.8 s)
// F9 Yanto mengerti: pohon seratus tahun, sosok itu penjaganya (50.8-57.7 s)
// F10 hanya marah pada yang membuang sampah di bawah pohonnya (57.7-62.5 s)
// F11 Yanto menunduk — tiap malam ia membuang puntung ke tanah (62.5-68.5 s)
// F12 malam itu, pertama kalinya ia tidak membuang satu puntung pun — ia pulang (68.5-75.9 s)
// F13 PAGI: puntung tersusun rapi membentuk namanya — YANTO (75.9-84.2 s)
// F14 malam: bangku kosong, dua mata merah di dahan menatap ke arah rumahnya (84.2-94.0 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (pohon wide) satu-satunya
 *  wide; semua shot bangku/dahan adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 117, light: "night", place: "pohon-wide", blink: "wide" },
  { id: 2, a: 117, b: 358, light: "night", place: "yanto-bangku", blink: "close" },
  { id: 3, a: 358, b: 443, light: "night", place: "ikut-nongkrong", blink: "close" },
  { id: 4, a: 443, b: 626, light: "night", place: "mata-merah", blink: "close" },
  { id: 5, a: 626, b: 808, light: "night", place: "pura-pura", blink: "close" },
  { id: 6, a: 808, b: 1027, light: "night", place: "asbak", blink: "close" },
  { id: 7, a: 1027, b: 1237, light: "golden", place: "pagi-hitung", blink: "close" },
  { id: 8, a: 1237, b: 1523, light: "night", place: "menatap-atas", blink: "close" },
  { id: 9, a: 1523, b: 1731, light: "night", place: "penjaga-pohon", blink: "close" },
  { id: 10, a: 1731, b: 1874, light: "night", place: "hanya-marah", blink: "close" },
  { id: 11, a: 1874, b: 2056, light: "night", place: "menunduk", blink: "close" },
  { id: 12, a: 2056, b: 2276, light: "night", place: "tidak-membuang", blink: "close" },
  { id: 13, a: 2276, b: 2525, light: "golden", place: "nama-yanto", blink: "close" },
  { id: 14, a: 2525, b: 2819, light: "night", place: "mata-mengawasi", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the two morning flights (F7, F13) */
export const lightAt = (f: number): Light => ((f >= 1027 && f < 1237) || (f >= 2276 && f < 2525) ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 7 || id === 13 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Pohon asem centre (0, 0, -6.5), dahan rendah dari batang ke (1.9, 2.6, -5.3), genderuwo
//  duduk di dahan (1.0, 2.45, -5.86); bangku bambu z = -4.3 (seat y 0.30), Yanto x = -0.55,
//  asbak di atas bangku x 0.45; huruf YANTO dari puntung di tanah (0.5, 0, -2.6). */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [7, 2.6, 13], [0.5, 1.5, -6], 46, 0, 0))],
  2: [key(117, K(117, [1.9, 1.55, -0.6], [-0.4, 1.1, -4.2], 42, 0, 0))], // v2 (QC f200): v1 too tight — Yanto ~56% frame + lantern glow dominating; pulled back so seated Yanto is ~43%
  3: [key(358, K(358, [3.6, 2.6, 2.4], [-0.2, 2.6, -5.0], 50, 0, 0))], // v3 (QC f380/f420 v2): v2 put the caption ON Yanto's face (head at ~61%) — level axis, pulled back: his head now ~70% (below the caption band), feet ~88%, ghost head ~28%
  4: [key(443, K(443, [3.2, 3.4, -1.8], [1.0, 3.4, -5.86], 42, 0, 0))],
  5: [key(626, K(626, [1.8, 1.55, -0.7], [-0.55, 1.15, -4.0], 42, 0, 0))], // v2 (QC f700/f780): v1 too tight — same pull-back as F2, seated Yanto ~43%
  6: [key(808, K(808, [1.3, 1.1, -2.6], [0.45, 0.4, -4.3], 40, 0, 0))], // v3 (QC f850 v2): v2 was a macro — ashtray cut at the right edge, Yanto's shoe a stray blob at left; v3 centres the dish at 2 m (dish ~22% of frame, butts clearly readable), Yanto's legs out of frame — this flight is a prop close-up
  7: [key(1027, K(1027, [2.4, 1.9, -0.2], [0.1, 0.6, -3.8], 46, 0, 0))], // v2 (QC f1100): v1 hid the scattered butts — camera higher + looking down at the paving so the butts Yanto counts read
  8: [key(1237, K(1237, [3.6, 2.0, 2.4], [-0.4, 3.2, -5.2], 50, 0, 0))], // v3 (QC f1300 v1 + F3 lesson): v1 cut Yanto off; v2 geometry would put the standing head in the caption band — axis aimed above him: head ~70% (below caption), ghost head ~36%
  9: [key(1523, K(1523, [3.4, 2.6, 1.8], [-0.5, 2.6, -6.0], 46, 0, 0))], // v3 (QC f1600 v2): v2 cleared the caption but cut Yanto off at the left edge — look shifted left so he reads whole; ghost stays the hero, head still below the caption band
  10: [key(1731, K(1731, [1.9, 1.55, -0.6], [-0.55, 1.15, -4.0], 42, 0, 0))], // v2: same pull-back as F2/F5 (family of Yanto close-ups)
  11: [key(1874, K(1874, [1.5, 1.4, -1.0], [-0.4, 0.8, -4.2], 44, 0, 0))],
  12: [key(2056, K(2056, [2.4, 1.6, -0.6], [-0.3, 1.1, -4.2], 46, 0, 0))],
  13: [key(2276, K(2276, [1.5, 3.2, 1.0], [0.3, 0.4, -3.4], 46, 0, 0))], // v2 (QC f2350): v1 cut Yanto off left + letters unreadable (thin dashes, too foreshortened) — Yanto now stands behind the word, camera lower/closer, letters are fat dots
  14: [key(2525, K(2525, [3.0, 2.6, 0.8], [0.8, 3.1, -5.8], 46, 0, 0))],
};
/** impact kicks: the red eyes ("merah," f ~575), the YANTO reveal ("Yanto." f ~2500) */
export const KICKS: [number, number][] = [[575, 0.5], [2500, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2525) return { cInf: 12 }; // F14 closing: red eyes on the branch
  if (f >= 2276) return { cInf: 8 }; // F13 YANTO letters medium (ground + Yanto)
  if (f >= 2056) return { cInf: 12 }; // F12 Yanto standing
  if (f >= 1874) return { cInf: 12 }; // F11 Yanto looking down
  if (f >= 1731) return { cInf: 12 }; // F10 Yanto close-up
  if (f >= 1523) return { cInf: 12 }; // F9 tree + Yanto medium
  if (f >= 1237) return { cInf: 12 }; // F8 look-up two-shot
  if (f >= 1027) return { cInf: 8 }; // F7 morning medium
  if (f >= 808) return { cInf: 12 }; // F6 ashtray close-up
  if (f >= 626) return { cInf: 12 }; // F5 Yanto close-up
  if (f >= 443) return { cInf: 12 }; // F4 red-eyes close-up
  if (f >= 358) return { cInf: 12 }; // F3 two-shot
  if (f >= 117) return { cInf: 12 }; // F2 bench close-up
  return { cInf: 0 }; // F1 wide
};
