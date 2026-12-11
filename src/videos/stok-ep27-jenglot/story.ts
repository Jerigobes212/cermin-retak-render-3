// "Jenglot" — Stok 50 Ep 27, kartun 2D Remotion, gaya ricksclips.
// Script + VO buffer (~/shorts/stok-ep27-jenglot/): 222 kata, VO 103.30 s, vdc_2561 speed 112.
// Flights follow the paragraph boundaries in voice/words.json (11 paragraf).
// ANTI-TEMPLATE (Ajayy 2026-12-11 09:54 WIB): Ep 24 koridor RS (neon putih dingin),
// Ep 25 kamar kos (domestik sempit hangat), Ep 26 alun-alun + beringin (outdoor) —
// Ep 27 BERBEDA: TOKO ANTIK indoor — rak-rak kayu penuh barang antik, etalase kaca
// berdebu di belakang, lemari terkunci, jendela toko, lampu gantung HANGAT yang
// meredup satu demi satu (malam) vs cahaya PAGI masuk lewat jendela (F10).
// Satu pagi golden (F10, pencuri pingsan rambut memutih). Karakter + gaya TETAP ricksclips.
// Anti-defect by design: NO held props (cangkir sesajen STATIS di depan etalase,
// lemari terkunci STATIS, jendela STATIS — never in a hand, C2), NO beams (C3),
// NO mist cards (C1 TANPA kabut tetap berlaku Ep 27), NO gore (darah hanya disebut
// di narasi — "cangkir darah", "setetes dari cangkir itu" — tidak ada visual darah).
// JENGLOT rig: sosok KECIL berambut panjang, kulit kering seperti kayu, dua mata
// besar (C15), tepat 2 lengan kecil terlipat di pangkuan (C14, hideArms + hideLegs,
// mode "sit"); HANYA duduk di etalase — TIDAK PERNAH berjalan/berpindah.
// QC anatomi: jenglot lengan = 2, kaki = 0; Slamet duduk berkaki (C10).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3138; // 104.6 s @ 30 fps — VO 103.30 s + tail 1.30 s; kata terakhir VO berakhir 103.30 s
export const D0 = 0; // ground level
export type Light = "night" | "golden";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per paragraph, back to back, ids 1..11 ----
// F1 hook: toko antik KOSONG, wide — cangkir di depan etalase, jenglot BELUM tampil jelas (0-4.2 s)
// F2 Slamet penjaga toko lembur menghitung stok, dari rak depan sampai etalase (4.2-10.8 s)
// F3 REVEAL: jenglot kecil di etalase paling belakang, di balik kaca berdebu (10.8-24.1 s)
// F4 Slamet tidak pernah menyentuhnya — hanya meletakkan satu cangkir kecil di depan etalase (24.1-31.1 s)
// F5 tiap pagi cangkir itu kosong — padahal lemari terkunci, kunci hanya di saku Slamet (31.1-39.6 s)
// F6 malam kesembilan: Slamet tidak pulang, duduk di balik rak, lampu hangat meredup satu demi satu (39.6-48.5 s)
// F7 tengah malam: suara kecil "srek" dari etalase belakang — lalu sunyi lagi (48.6-57.0 s)
// F8 Slamet mengintip dari balik rak — jenglot duduk di tempatnya, matanya menatap ke arahnya, cangkir kosong (57.4-68.0 s)
// F9 twist: jenglot bukan pajangan — pemilik pertama toko, minum setetes tiap malam, menjaga toko dari pencuri (68.3-83.5 s)
// F10 PAGI: cahaya pagi lewat jendela — pencuri tergeletak pingsan di depan etalase, rambutnya memutih (83.6-96.4 s)
// F11 penutup: Slamet menatap jenglot — dua matanya menatap lurus, cangkir sudah menunggu (96.4-104.6 s)
/** blink profile per flight (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — wajah besar di frame, kedip LEBIH LAMA (7 frame) dan LEBIH
 *  SERING (tiap ~1,2 dtk) supaya terbaca; "wide" = establishing — wajah kecil,
 *  kedip tetap halus seperti dulu (4 frame, tiap ~1,7 dtk). F1 (toko wide) satu-satunya
 *  wide; semua shot toko/etalase adalah keluarga close-up per lock A2. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 126, light: "night", place: "toko-wide", blink: "wide" },
  { id: 2, a: 126, b: 324, light: "night", place: "hitung-stok", blink: "close" },
  { id: 3, a: 324, b: 724, light: "night", place: "reveal-jenglot", blink: "close" },
  { id: 4, a: 724, b: 934, light: "night", place: "letakkan-cangkir", blink: "close" },
  { id: 5, a: 934, b: 1188, light: "night", place: "cangkir-kosong", blink: "close" },
  { id: 6, a: 1188, b: 1456, light: "night", place: "malam-kesembilan", blink: "close" },
  { id: 7, a: 1456, b: 1722, light: "night", place: "suara-srek", blink: "close" },
  { id: 8, a: 1722, b: 2048, light: "night", place: "mengintip", blink: "close" },
  { id: 9, a: 2048, b: 2506, light: "night", place: "twist-pemilik", blink: "close" },
  { id: 10, a: 2506, b: 2890, light: "golden", place: "pagi-pencuri", blink: "close" },
  { id: 11, a: 2890, b: 3138, light: "night", place: "cangkir-menunggu", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: golden only for the morning flight (F10) */
export const lightAt = (f: number): Light => (f >= 2506 && f < 2890 ? "golden" : "night");
export const lightForFlight = (id: number): Light => (id === 10 ? "golden" : "night");

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every flight is ONE static K keyframe with rate 0: the camera NEVER moves inside a flight
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  flights. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for the F1 establishing shot.
//  Layout toko antik (sumbu Z, kamera di ujung dekat z +6, ujung jauh z -14):
//  etalase belakang x 0.3 z -12.0 (jenglot duduk di atas rak etalase y 1.0, skala 0.45);
//  cangkir sesajen statis di meja kecil x 0.3 z -11.2 (di depan etalase);
//  rak-rak di dinding kiri/kanan x ±2.3 (z -3, -6.5, -10); lemari terkunci x 2.3 z -8;
//  jendela toko di dinding kiri x -2.4 z -6; bangku/stool Slamet x -1.2 z -4.3;
//  meja kasir x 0.6 z -4.3 (buku stok statis DI ATAS meja); lampu gantung hangat z -3, -7, -11. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  1: [key(0, K(0, [0, 1.9, 5.5], [0, 1.3, -8], 50, 0, 0))], // wide: toko antik kosong, vanishing point di etalase jauh
  2: [key(126, K(126, [0.6, 1.5, -1.2], [-0.9, 1.1, -3.2], 42, 0, 0))], // Slamet berdiri menghitung stok di rak depan
  3: [key(324, K(324, [0.3, 1.6, -9.6], [0.3, 1.35, -12.0], 42, 0, 0))], // REVEAL jenglot-only, 2.4 m — ~53% frame
  4: [key(724, K(724, [1.8, 1.6, -7.6], [0.3, 1.2, -11.5], 46, 0, 0))], // Slamet di samping etalase, meletakkan cangkir — v2 (QC f800 v1): v1 put Slamet 11° off-axis, half out of frame right — camera pulled back + look re-centred on the Slamet/etalase axis
  5: [key(934, K(934, [1.8, 1.6, -7.6], [0.3, 1.1, -11.5], 46, 0, 0))], // Slamet menatap cangkir kosong tiap pagi — v2 (QC f1000 v1): same off-axis defect as F4 v1, same fix
  6: [key(1188, K(1188, [0.4, 1.5, -1.4], [-1.0, 1.15, -4.0], 42, 0, 0))], // Slamet duduk di balik rak, lampu meredup
  7: [key(1456, K(1456, [0.4, 1.5, -1.4], [-1.0, 1.15, -4.0], 42, 0, 0))], // Slamet duduk mendengarkan "srek" (satu lampu redup tersisa)
  8: [key(1722, K(1722, [-0.5, 1.6, -4.8], [0.1, 1.25, -11.0], 44, 0, 0))], // two-shot: Slamet mengintip (depan kiri) + jenglot di etalase (jauh)
  9: [key(2048, K(2048, [0.3, 1.6, -9.6], [0.3, 1.35, -12.0], 42, 0, 0))], // twist: jenglot close-up, matanya menatap lurus
  10: [key(2506, K(2506, [0.8, 2.0, -5.2], [0.3, 0.5, -10.8], 48, 0, 0))], // PAGI v2 (QC f2700 v1): v1 put Slamet half out of frame right — camera pulled back + look centred on thief/Slamet axis
  11: [key(2890, K(2890, [-0.5, 1.6, -5.2], [0.0, 1.3, -11.2], 46, 0, 0))], // penutup v2 (QC f3000 v1): v1 look put Slamet 30° off-axis, out of frame — mirrors the proven F8 two-shot (Slamet foreground left + jenglot in etalase)
};
/** impact kicks: reveal jenglot ("duduk sesosok kecil", f ~340), suara "srek" (f ~1500), reveal pagi (f ~2560) */
export const KICKS: [number, number][] = [[340, 0.5], [1500, 0.5], [2560, 0.5]];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0-4 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2890) return { cInf: 12 }; // F11 penutup
  if (f >= 2506) return { cInf: 8 }; // F10 pagi medium (lantai + pencuri + Slamet)
  if (f >= 2048) return { cInf: 12 }; // F9 twist jenglot
  if (f >= 1722) return { cInf: 12 }; // F8 mengintip two-shot
  if (f >= 1456) return { cInf: 12 }; // F7 suara srek
  if (f >= 1188) return { cInf: 12 }; // F6 malam kesembilan
  if (f >= 934) return { cInf: 12 }; // F5 cangkir kosong
  if (f >= 724) return { cInf: 12 }; // F4 letakkan cangkir
  if (f >= 324) return { cInf: 12 }; // F3 reveal jenglot
  if (f >= 126) return { cInf: 12 }; // F2 hitung stok
  return { cInf: 0 }; // F1 wide
};
