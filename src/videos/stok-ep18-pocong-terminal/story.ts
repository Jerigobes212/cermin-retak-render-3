// "Pocong Terminal" — Stok 50 Ep 18, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep18-pocong-terminal/): 230 kata, VO 100,03 dtk, vdc_2561 speed 112.
// SHOT LIST mengikuti storyboard resmi (~/workspace/animator-kit-project/
// storyboard-ep18-pocong-terminal.md): 8 scene, 29 shot, 102,03 dtk storyboard;
// komposisi memakai TOTAL 3043 frame (101,43 dtk — ekor 1,40 dtk, bukan 2,00 dtk
// storyboard) karena ekor 2,0 dtk hanya memperpanjang S28 tanpa narasi.
// Anti-defect by design: NO held props (uang 1980 TERGELETAK statis di atas bangku,
// tidak pernah dipegang Bambang — C2; papan jurusan + spion adalah SET STATIS),
// NO beams/flashlights, NO mist cards (kecuali UJI KABUT per-shot, lihat FOG_SHOT).
// Night mood comes from LIGHT (moon key + lampu halte hangat redup), never fog cards.
// Angkot DIAM di tempat — tidak ada satu pun adegan angkot jalan di naskah; S28
// (penutup) memakai parallax jalan (tekstur tanah bergeser pelan, kamera tetap diam)
// sesuai storyboard, tanpa klaim kendaraan bergerak di narasi.
// Kaca spion BUKAN refleksi nyata: panel spion datar kecil berisi kartu wajah/mata
// pocong (tekstur canvas), atau two-shot bahu Bambang + pocong di bangku belakang.
// Pocong pakai ulang rig v2 (2 mata besar gelap + tepat 2 lengan, hideArms/hideLegs).
import { FPS, V3, key, K, makeCameraRig } from "./flow/camera";
import { makeTimeline } from "./flow/timeline";

export { FPS };
export type { V3 };
export const TOTAL = 3043; // 101,43 dtk @ 30 fps — VO 100,03 dtk + ekor 1,40 dtk; kata terakhir VO berakhir 100,03 dtk
export const D0 = 0; // ground level
export type Light = "night" | "golden" | "sepia";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---- flights: one per storyboard shot, back to back, ids 1..29 ----
// S01 wide terminal (hook, [UJI KABUT] tipis) 0-4,0 dtk
// S02 Bambang ngetem terakhir, MCU kursi sopir 4,0-8,0 dtk
// S03 lampu halte + papan jurusan, medium 8,0-11,5 dtk
// S04 angkot kosong: bangku berderet, pintu terbuka 11,5-14,5 dtk
// S05 pintu terbuka + bangku kosong terdekat, CU 14,5-17,9 dtk
// S06 ujung terminal gelap, pocong kecil jauh ([UJI KABUT] tipis) 17,9-21,9 dtk
// S07 pocong melompat mendekat, 3x "Duk" ([UJI KABUT] SEDANG, level tanah) 21,9-25,9 dtk
// S08 pocong melompat masuk pintu, duduk ([UJI KABUT] tipis ambang pintu) 25,9-29,9 dtk
// S09 pocong duduk close-up, wajah pertama 29,9-34,3 dtk
// S10 Bambang menelan ludah, CU wajah 34,3-36,8 dtk
// S11 over-the-shoulder Bambang -> spion (mata pocong) 36,8-41,1 dtk
// S12 two-shot: Bambang menoleh ke pocong di bangku belakang 41,1-43,9 dtk
// S13 pocong angkat 2 lengan ke dada 43,9-47,3 dtk
// S14 pocong menunjuk ke kanan (papan jurusan) 47,3-49,8 dtk
// S15a Bambang mengikuti arah tunjuk, kepala menoleh kiri->kanan 49,8-52,0 dtk
// S15b close-up papan "TERMINAL / <- KE SINI" 52,0-54,9 dtk
// S16 uang lusuh di bangku, close-up 54,9-58,5 dtk
// S17 extreme close-up angka "1980" 58,5-62,9 dtk
// S18 Bambang teringat 20 tahun lalu, CU melamun 62,9-66,4 dtk
// S19 ingatan: sosok menunggu DARI BELAKANG, sepia pudar 66,4-70,6 dtk
// S20 kembali ke kini: Bambang + pocong duduk (two-shot) 70,6-75,1 dtk
// S21 Bambang menatap spion lagi, CU 75,1-77,7 dtk
// S22 bangku belakang kosong + uang masih tergeletak 77,7-80,7 dtk
// S23 close-up spion penuh: dua mata gelap 80,7-83,5 dtk
// S24 pagi golden, wide terminal ([UJI KABUT] tipis pagi) 83,5-86,5 dtk
// S25 angkot penuh penumpang pagi, pocong di bangku belakang kanan 86,5-90,3 dtk
// S26 Bambang tersenyum lega, MCU 90,3-93,3 dtk
// S27 close-up spion pagi: pocong di pantulan kaca 93,3-98,7 dtk
// S28 penutup: Bambang menyetir + spion (parallax jalan pelan) 98,7-101,4 dtk
/** blink profile per shot (C16 — kedip lebih kentara di close-up):
 *  "close" = close-up/medium shot — kedip 7 frame tiap ~1,2 dtk; "wide" =
 *  establishing — kedip 4 frame tiap ~1,7 dtk. Wide HANYA S01/S06/S24 (+ S19
 *  tanpa wajah); semua shot karakter lainnya close. */
export type BlinkProfile = "close" | "wide";
export type FlightDef = { id: number; a: number; b: number; light: Light; place: string; blink: BlinkProfile };
export const FLIGHTS: FlightDef[] = [
  { id: 1, a: 0, b: 120, light: "night", place: "s01-terminal-wide", blink: "wide" },
  { id: 2, a: 120, b: 240, light: "night", place: "s02-bambang-driver", blink: "close" },
  { id: 3, a: 240, b: 345, light: "night", place: "s03-lamp-sign", blink: "close" },
  { id: 4, a: 345, b: 435, light: "night", place: "s04-angkot-empty", blink: "close" },
  { id: 5, a: 435, b: 537, light: "night", place: "s05-open-door-seat", blink: "close" },
  { id: 6, a: 537, b: 657, light: "night", place: "s06-far-end-ghost", blink: "wide" },
  { id: 7, a: 657, b: 777, light: "night", place: "s07-hop-approach", blink: "close" },
  { id: 8, a: 777, b: 897, light: "night", place: "s08-hop-in-sit", blink: "close" },
  { id: 9, a: 897, b: 1029, light: "night", place: "s09-pocong-face", blink: "close" },
  { id: 10, a: 1029, b: 1104, light: "night", place: "s10-bambang-swallow", blink: "close" },
  { id: 11, a: 1104, b: 1232, light: "night", place: "s11-ots-mirror", blink: "close" },
  { id: 12, a: 1232, b: 1317, light: "night", place: "s12-two-shot-turn", blink: "close" },
  { id: 13, a: 1317, b: 1419, light: "night", place: "s13-arms-raise", blink: "close" },
  { id: 14, a: 1419, b: 1494, light: "night", place: "s14-point-right", blink: "close" },
  { id: 15, a: 1494, b: 1560, light: "night", place: "s15a-head-turn", blink: "close" },
  { id: 16, a: 1560, b: 1647, light: "night", place: "s15b-sign-close", blink: "close" },
  { id: 17, a: 1647, b: 1755, light: "night", place: "s16-money-close", blink: "close" },
  { id: 18, a: 1755, b: 1888, light: "night", place: "s17-money-1980-ecu", blink: "close" },
  { id: 19, a: 1888, b: 1993, light: "night", place: "s18-remember-cu", blink: "close" },
  { id: 20, a: 1993, b: 2119, light: "sepia", place: "s19-flashback-back", blink: "wide" },
  { id: 21, a: 2119, b: 2253, light: "night", place: "s20-two-shot-home", blink: "close" },
  { id: 22, a: 2253, b: 2331, light: "night", place: "s21-mirror-gaze", blink: "close" },
  { id: 23, a: 2331, b: 2421, light: "night", place: "s22-empty-seat-money", blink: "close" },
  { id: 24, a: 2421, b: 2504, light: "night", place: "s23-mirror-full", blink: "close" },
  { id: 25, a: 2504, b: 2594, light: "golden", place: "s24-morning-wide", blink: "wide" },
  { id: 26, a: 2594, b: 2708, light: "golden", place: "s25-morning-crowd", blink: "close" },
  { id: 27, a: 2708, b: 2798, light: "golden", place: "s26-bambang-relief", blink: "close" },
  { id: 28, a: 2798, b: 2960, light: "golden", place: "s27-mirror-morning", blink: "close" },
  { id: 29, a: 2960, b: 3043, light: "golden", place: "s28-closing-drive", blink: "close" },
];
export const blinkForFlight = (id: number): BlinkProfile =>
  FLIGHTS.find((fl) => fl.id === id)?.blink ?? "wide";
export const XFADE: Record<number, number> = { 2: 8, 3: 12, 4: 8, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 8, 17: 12, 18: 8, 19: 12, 20: 30, 21: 30, 22: 8, 23: 8, 24: 8, 25: 24, 26: 8, 27: 8, 28: 8, 29: 12 };

export const timeline = makeTimeline(FLIGHTS, XFADE);

/** light per frame: sepia hanya S19 (ingatan), golden hanya pagi (S24-S28) */
export const lightAt = (f: number): Light => (f >= 2504 ? "golden" : f >= 1993 && f < 2119 ? "sepia" : "night");
export const lightForFlight = (id: number): Light => (id === 20 ? "sepia" : id >= 25 ? "golden" : "night");

/** UJI KABUT (keputusan Ajayy 2026-12-11 01:05 WIB, storyboard Phase 5):
 *  kabut HANYA di 5 shot ini — tipis/sedang, level tanah, jangan tutupi
 *  karakter/wajah/teks prop. Shot lain TANPA kabut (C1 berlaku, fog base
 *  lights.ts 30/420 night, 50/380 golden). Nilai fog = (near, far) dalam
 *  meter dari kamera — karakter 3-8 m kena ~0% haze, set jauh berhaze tipis.
 *  S01 tipis latar jauh; S06 tipis ujung terminal; S07 SEDANG hanya setinggi
 *  mata kaki/hem (pocong dekat kamera tetap tajam); S08 tipis di luar ambang
 *  pintu (interior jernih); S24 tipis pagi latar jauh. Diterapkan di
 *  world.update sebagai override per-shot atas fog preset light. */
export const FOG_SHOT: Record<number, { near: number; far: number }> = {
  1: { near: 12, far: 60 },
  6: { near: 10, far: 50 },
  7: { near: 6, far: 25 },
  8: { near: 10, far: 45 },
  25: { near: 14, far: 70 },
};

// ---- camera keys: STATIC ricksclips cameras (lock A1/A2).
//  Every shot is ONE static K keyframe with rate 0: the camera NEVER moves inside a shot
//  (no orbit, no drift, no roll, no push-in). Shot changes happen ONLY via the dissolve between
//  shots. Framing is close-up / medium close-up by default (seated character ~40-55% of frame
//  height, standing character 50-70%); the wide is used ONLY for S01/S06/S24.
//  Layout: angkot open-sided box x -3,5..1,5, z -7,5..-3,9 (near side open to camera);
//  back bench (pocong seat) BENCH z = -4,3, pocong x = 0,55; driver seat x = -2,6, z = -6,6;
//  spion panel x = -1,6, y 1,6, z = -6,9; halte shelter x 3..6,5, z -7,5..-4,5;
//  papan jurusan x = 2,6, z = -6,2. */
export const CAMS: Record<number, ReturnType<typeof key>[]> = {
  // Straight-on rule (QC ronde 1): kamera diagonal membuat subjek keluar frame —
  // fov horizontal portrait hanya ~26°, jadi tiap shot HARUS straight-on: kamera
  // di sumbu x subjek, look AT subjek. Diagonal = karakter hilang dari frame.
  1: [key(0, K(0, [3.2, 2.5, 7.5], [-1.2, 1.6, -6.8], 50, 0, 0))], // S01 wide v4 (F1): bulan masuk kiri atas, angkot + halte + papan
  2: [key(120, K(120, [-2.6, 1.5, -2.5], [-2.6, 1.2, -6.0], 44, 0, 0))], // S02 MCU Bambang kursi sopir, menghadap kanan (terminal)
  3: [key(240, K(240, [4.7, 2.0, 0.5], [3.6, 2.1, -6.0], 46, 0, 0))], // S03 medium lampu + papan: v2 — kamera mundur (v1 di z -1,5 terlalu dekat tiang halte: tiang raksasa menutupi papan + glow lampu memenuhi frame); garis pandang lewat di antara tiang (x 3,84 di z -4,6)
  4: [key(345, K(345, [0.0, 1.8, 0.5], [-0.3, 0.8, -5.5], 46, 0, 0))], // S04 angkot kosong (F3 v3, QC LOLOS)
  5: [key(435, K(435, [0.8, 1.5, -1.5], [0.9, 0.8, -4.3], 44, 0, 0))], // S05 CU pintu terbuka + bangku kosong terdekat
  6: [key(537, K(537, [5.0, 1.8, 3.0], [2.5, 1.2, -9.0], 50, 0, 0))], // S06 wide ujung terminal gelap: v2 — kamera geser ke kanan (v1 di x 1,0: papan jurusan menutupi pocong di ujung; dari x 5,0 garis pandang ke pocong lewat di kanan papan)
  7: [key(657, K(657, [2.0, 0.6, -3.0], [2.5, 1.0, -7.0], 46, 0, 0))], // S07 low medium di jalur lompatan, pocong membesar tiap lompatan
  8: [key(777, K(777, [0.0, 1.4, -6.5], [0.8, 1.0, -3.5], 46, 0, 0))], // S08 interior: pocong melompat masuk lewat sisi terbuka, duduk
  9: [key(897, K(897, [0.9, 1.5, -1.0], [0.55, 1.0, -4.0], 42, 0, 0))], // S09 pocong CU (F5, QC LOLOS), yawOff -0,28
  10: [key(1029, K(1029, [-2.6, 1.5, -3.8], [-2.6, 1.0, -6.0], 40, 0, 0))], // S10 CU wajah Bambang (nervous, keringat) — look y 1,0 (bukan 1,35): wajah duduk di ~1,1 m, look 1,35 menaruh mata di zona caption (QC f1070: caption menutupi mata)
  11: [key(1104, K(1104, [-3.1, 1.7, -4.4], [-1.6, 1.3, -6.9], 40, 0, 0))], // S11 OTS: v2 — look y 1,55->1,3 + kamera mundur (v1: kepala Bambang di bawah frame, hanya puncak topi yang terlihat; look lebih rendah menaikkan kepala ke frame bawah-kiri, spion tetap tajam di tengah-atas)
  12: [key(1232, K(1232, [0.0, 1.8, 2.0], [-1.0, 1.1, -5.0], 56, 0, 0))], // S12 two-shot menyamping: v2 — kamera depan-lebar (v1 side [2,5,1,6,-3,0]: panel pintu buram menutupi kanan + pocong tidak terlihat; dari depan, pintu di luar frame, Bambang kiri + pocong kanan seframe)
  13: [key(1317, K(1317, [0.9, 1.5, -1.0], [0.55, 1.0, -4.0], 42, 0, 0))], // S13 MCU pocong angkat 2 lengan ke dada
  14: [key(1419, K(1419, [1.2, 1.5, -1.0], [0.9, 1.0, -4.0], 44, 0, 0))], // S14 pocong menunjuk kanan (ruang kanan untuk lengan)
  15: [key(1494, K(1494, [-2.6, 1.5, -3.8], [-2.6, 1.0, -6.0], 40, 0, 0))], // S15a CU Bambang, kepala menoleh kiri->kanan — look y 1,0 (sama, caption di dada)
  16: [key(1560, K(1560, [2.6, 1.8, -1.0], [2.6, 1.9, -6.2], 44, 0, 0))], // S15b CU papan (F8 v3, QC LOLOS)
  17: [key(1647, K(1647, [0.3, 1.7, -2.3], [0.0, 0.35, -4.3], 38, 0, 0))], // S16 CU uang di bangku (F9, QC LOLOS)
  18: [key(1755, K(1755, [0.2, 1.0, -3.0], [-0.05, 0.35, -4.3], 30, 0, 0))], // S17 ECU sudut uang "1980"
  19: [key(1888, K(1888, [-2.6, 1.5, -3.8], [-2.6, 1.0, -6.0], 40, 0, 0))], // S18 CU Bambang melamun (neutral) — look y 1,0 (caption di dada)
  20: [key(1993, K(1993, [4.5, 1.8, -1.0], [4.5, 1.0, -5.2], 46, 0, 0))], // S19 flashback sepia: sosok dari belakang di bangku halte
  21: [key(2119, K(2119, [0.0, 1.8, 2.0], [-1.0, 1.1, -5.0], 56, 0, 0))], // S20 two-shot menyamping (kembali kini) — kamera depan-lebar (sama seperti S12)
  22: [key(2253, K(2253, [-2.6, 1.5, -3.8], [-2.6, 1.0, -6.0], 40, 0, 0))], // S21 CU Bambang menatap spion (neutral, waspada) — look y 1,0 (caption di dada)
  23: [key(2331, K(2331, [0.0, 1.8, 0.5], [-0.3, 0.8, -5.5], 46, 0, 0))], // S22 bangku belakang kosong + uang (kamera S04)
  24: [key(2421, K(2421, [-1.6, 1.6, -4.5], [-1.6, 1.6, -6.9], 36, 0, 0))], // S23 CU spion memenuhi frame
  25: [key(2504, K(2504, [3.2, 2.5, 7.5], [-1.2, 1.6, -6.8], 50, 0, 0))], // S24 wide pagi golden (kamera S01)
  26: [key(2594, K(2594, [-1.0, 2.0, 4.5], [-1.0, 1.0, -5.5], 52, 0, 0))], // S25 kerumunan pagi dalam angkot: v2 — kamera mundur z 2,5->4,5 (v1: pocong di bangku belakang kanan terpotong setengah di tepi kanan; dari lebih jauh, Bambang + pocong + penumpang seframe penuh)
  27: [key(2708, K(2708, [-2.6, 1.5, -3.8], [-2.6, 1.0, -6.0], 40, 0, 0))], // S26 MCU Bambang pagi (relief) — look y 1,0 (caption di dada)
  28: [key(2798, K(2798, [-1.6, 1.6, -4.5], [-1.6, 1.6, -6.9], 36, 0, 0))], // S27 CU spion pagi (kamera S23)
  29: [key(2960, K(2960, [-2.2, 1.5, -3.2], [-2.0, 1.2, -6.5], 46, 0, 0))], // S28 penutup: Bambang menyetir kiri + spion kanan atas
};
/** NO kicks — storyboard Phase 6: "TIDAK ADA benturan; jangan pakai kick di
 *  mana pun". Kicks lama (f620/f2320) DIHAPUS. */
export const KICKS: [number, number][] = [];
export const rig = makeCameraRig(CAMS, KICKS);

/** thin-lens DOF per frame (cInf px at 1080): close-ups 12, medium 8, wides 0 */
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f >= 2960) return { cInf: 12 }; // S28 penutup
  if (f >= 2798) return { cInf: 12 }; // S27 spion pagi
  if (f >= 2708) return { cInf: 12 }; // S26 Bambang pagi
  if (f >= 2594) return { cInf: 8 }; // S25 kerumunan medium-wide
  if (f >= 2504) return { cInf: 0 }; // S24 wide pagi
  if (f >= 2421) return { cInf: 12 }; // S23 spion penuh
  if (f >= 2331) return { cInf: 12 }; // S22 bangku kosong
  if (f >= 2253) return { cInf: 12 }; // S21 Bambang menatap spion
  if (f >= 2119) return { cInf: 12 }; // S20 two-shot
  if (f >= 1993) return { cInf: 12 }; // S19 flashback
  if (f >= 1888) return { cInf: 12 }; // S18 Bambang melamun
  if (f >= 1755) return { cInf: 12 }; // S17 ECU uang
  if (f >= 1647) return { cInf: 12 }; // S16 uang
  if (f >= 1560) return { cInf: 12 }; // S15b papan
  if (f >= 1494) return { cInf: 12 }; // S15a Bambang menoleh
  if (f >= 1419) return { cInf: 12 }; // S14 menunjuk
  if (f >= 1317) return { cInf: 12 }; // S13 angkat lengan
  if (f >= 1232) return { cInf: 12 }; // S12 two-shot
  if (f >= 1104) return { cInf: 12 }; // S11 OTS spion
  if (f >= 1029) return { cInf: 12 }; // S10 Bambang CU
  if (f >= 897) return { cInf: 12 }; // S09 pocong CU
  if (f >= 777) return { cInf: 12 }; // S08 masuk pintu
  if (f >= 657) return { cInf: 12 }; // S07 lompatan
  if (f >= 537) return { cInf: 0 }; // S06 wide ujung terminal
  if (f >= 435) return { cInf: 12 }; // S05 pintu + bangku
  if (f >= 345) return { cInf: 12 }; // S04 angkot kosong
  if (f >= 240) return { cInf: 12 }; // S03 lampu + papan
  if (f >= 120) return { cInf: 12 }; // S02 Bambang MCU
  return { cInf: 0 }; // S01 wide
};
