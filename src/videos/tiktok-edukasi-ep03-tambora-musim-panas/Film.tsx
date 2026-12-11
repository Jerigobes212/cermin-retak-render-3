import React from "react";
import { useCurrentFrame } from "remotion";
import { Captions, Figure, INK, Shots, ShotDef, blinkAt, clamp01, eio, lerp, mix, pop, ramp, rnd } from "./kit";
import { CHUNKS, CUES, WORDS } from "./words";

export const FILM_FRAMES = 1650;
const STARTS = [0, ...CUES.slice(1).map((c) => c - 4)];
const shot = (i: number, render: ShotDef["render"], z1 = 1.05): ShotDef => ({
  from: STARTS[i], to: i + 1 < STARTS.length ? STARTS[i + 1] : FILM_FRAMES, z0: 1, z1, fx: 540, fy: 900, render,
});
const FONT = "Inter, Arial, Helvetica, sans-serif";

// ---------- latar bersama ----------
const Sky: React.FC<{ top: string; mid: string; bot: string }> = ({ top, mid, bot }) => (
  <g><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor={top} /><stop offset="55%" stopColor={mid} /><stop offset="100%" stopColor={bot} />
  </linearGradient></defs><rect width={1080} height={1920} fill="url(#sky)" /></g>
);
const Vignette = () => (
  <g><defs><radialGradient id="vig" cx="50%" cy="46%" r="75%">
    <stop offset="62%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.42" />
  </radialGradient></defs><rect width={1080} height={1920} fill="url(#vig)" /></g>
);
// satu cahaya bermotif: kerucut + kolam cahaya
const Sun: React.FC<{ x: number; y: number; r?: number; dim?: number; poolY?: number }> = ({ x, y, r = 78, dim = 0, poolY = 1460 }) => (
  <g opacity={1 - dim * 0.75}>
    <polygon points={`${x},${y} ${x - 430},${poolY} ${x + 430},${poolY}`} fill="#ffe9a8" opacity={0.16} />
    <ellipse cx={x} cy={poolY} rx={430} ry={52} fill="#ffe9a8" opacity={0.18} />
    <circle cx={x} cy={y} r={r * 1.55} fill="#ffdf8a" opacity={0.28} />
    <circle cx={x} cy={y} r={r} fill={mix("#ffd94d", "#9a958a", dim)} stroke={INK} strokeWidth={7} />
    {Array.from({ length: 8 }).map((_, k) => {
      const a = (k / 8) * Math.PI * 2;
      return <line key={k} x1={x + Math.cos(a) * r * 1.18} y1={y + Math.sin(a) * r * 1.18} x2={x + Math.cos(a) * r * 1.42} y2={y + Math.sin(a) * r * 1.42} stroke="#ffcf4d" strokeWidth={10} strokeLinecap="round" />;
    })}
  </g>
);
const Moon: React.FC<{ x: number; y: number; poolY?: number }> = ({ x, y, poolY = 1460 }) => (
  <g><polygon points={`${x},${y} ${x - 360},${poolY} ${x + 360},${poolY}`} fill="#dfe9ff" opacity={0.12} />
    <ellipse cx={x} cy={poolY} rx={360} ry={46} fill="#dfe9ff" opacity={0.13} />
    <circle cx={x} cy={y} r={62} fill="#f4f1e2" stroke={INK} strokeWidth={7} />
    <circle cx={x - 20} cy={y - 12} r={11} fill="#ddd8c4" /><circle cx={x + 18} cy={y + 20} r={8} fill="#ddd8c4" /></g>
);
// atmosfer bergerak: partikel halus melayang (bukan kabut)
const Particles: React.FC<{ f: number; n?: number; color?: string; seed?: string; fall?: number }> = ({ f, n = 26, color = "#ffffff", seed = "p", fall = 0 }) => (
  <g fill={color}>{Array.from({ length: n }).map((_, k) => {
    const x0 = rnd(seed + k) * 1080, y0 = rnd(seed + "y" + k) * 1500;
    const x = ((x0 + f * (0.5 + rnd(seed + "s" + k))) % 1140) - 30;
    const y = fall ? ((y0 + f * fall * (0.7 + rnd(seed + "v" + k) * 0.7)) % 1560) : y0 + Math.sin(f / 22 + k) * 14;
    return <circle key={k} cx={x} cy={y} r={2.5 + rnd(seed + "r" + k) * 4} opacity={0.28 + rnd(seed + "o" + k) * 0.4} />;
  })}</g>
);
const Ground: React.FC<{ y?: number; c1: string; c2: string }> = ({ y = 1420, c1, c2 }) => (
  <g><path d={`M0,${y} Q270,${y - 46} 540,${y - 8} Q810,${y + 26} 1080,${y - 20} L1080,1920 L0,1920 Z`} fill={c1} />
    <path d={`M0,${y + 150} Q360,${y + 100} 720,${y + 150} Q940,${y + 180} 1080,${y + 140} L1080,1920 L0,1920 Z`} fill={c2} /></g>
);
const Palm: React.FC<{ x: number; y: number; s?: number; dark?: string }> = ({ x, y, s = 1, dark = "#1e6b46" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeLinecap="round">
    <path d="M0,0 Q14,-110 34,-196" fill="none" stroke="#7a5230" strokeWidth={17} />
    <path d="M0,0 Q14,-110 34,-196" fill="none" stroke={INK} strokeWidth={3} opacity={0.4} />
    {[-70, -38, -8, 24, 56].map((a, k) => {
      const r = (a * Math.PI) / 180;
      return <path key={k} d={`M34,-196 Q${34 + Math.sin(r) * 90},${-196 - Math.cos(r) * 62} ${34 + Math.sin(r) * 168},${-196 - Math.cos(r) * 40 + 58}`} fill="none" stroke={dark} strokeWidth={15} />;
    })}
    <circle cx={22} cy={-186} r={13} fill="#8a5a2b" strokeWidth={4} /><circle cx={46} cy={-182} r={12} fill="#8a5a2b" strokeWidth={4} />
  </g>
);
const Pine: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = "#1d4d3a" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-9} y={-56} width={18} height={56} fill="#6b4423" stroke={INK} strokeWidth={4} />
    <path d="M0,-300 L64,-168 L34,-168 L82,-76 L-82,-76 L-34,-168 L-64,-168 Z" fill={c} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
  </g>
);
const House: React.FC<{ x: number; y: number; s?: number; wall?: string; roof?: string }> = ({ x, y, s = 1, wall = "#f2e3c2", roof = "#a03c2a" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-95} y={-150} width={190} height={150} fill={wall} stroke={INK} strokeWidth={7} />
    <path d="M-118,-148 L0,-238 L118,-148 Z" fill={roof} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-26} y={-92} width={52} height={92} fill="#7a5230" stroke={INK} strokeWidth={6} />
    <rect x={-78} y={-122} width={40} height={40} fill="#ffe9a8" stroke={INK} strokeWidth={5} />
    <rect x={40} y={-122} width={40} height={40} fill="#ffe9a8" stroke={INK} strokeWidth={5} />
  </g>
);
// gunung berapi kerucut terpotong (Tambora)
const Volcano: React.FC<{ x: number; base: number; w: number; h: number; c?: string; dark?: string; lava?: number }> = ({ x, base, w, h, c = "#5d6b52", dark = "#42503c", lava = 0 }) => (
  <g>
    <path d={`M${x - w / 2},${base} L${x - w * 0.13},${base - h} L${x + w * 0.13},${base - h} L${x + w / 2},${base} Z`} fill={c} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d={`M${x},${base - h} L${x + w * 0.13},${base - h} L${x + w / 2},${base} L${x + w * 0.12},${base} Z`} fill={dark} opacity={0.75} />
    <ellipse cx={x} cy={base - h} rx={w * 0.13} ry={h * 0.035} fill="#2e2a33" stroke={INK} strokeWidth={6} />
    {lava > 0 && <g opacity={lava}><ellipse cx={x} cy={base - h} rx={w * 0.1} ry={h * 0.026} fill="#ff7a26" />
      <path d={`M${x - 8},${base - h + 6} q-26,${h * 0.3} -14,${h * 0.55}`} stroke="#ff8c2e" strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d={`M${x + 22},${base - h + 4} q30,${h * 0.26} 20,${h * 0.48}`} stroke="#ffb02e" strokeWidth={10} fill="none" strokeLinecap="round" /></g>}
    {[-0.3, -0.18, 0.2, 0.32].map((t, k) => (
      <path key={k} d={`M${x + t * w * 0.42},${base - h * 0.82} L${x + t * w},${base - 8}`} stroke={INK} strokeWidth={4} opacity={0.28} />
    ))}
  </g>
);
// kolom abu membumbung + payung abu
const AshColumn: React.FC<{ f: number; x: number; topY: number; baseY: number; grow: number; dark?: boolean }> = ({ f, x, topY, baseY, grow, dark }) => {
  const g = clamp01(grow); if (g <= 0.01) return null;
  const curTop = lerp(baseY - 60, topY, eio(g));
  const cols = dark ? ["#3a3a44", "#4c4c58", "#5d5d6a"] : ["#6d6d78", "#83838f", "#9a9aa4"];
  return <g>
    {Array.from({ length: 16 }).map((_, k) => {
      const t = k / 15, y = lerp(baseY - 30, curTop + 60, t);
      const wob = Math.sin(f / 9 + k * 1.7) * (8 + t * 26);
      const r = lerp(56, 128, t) * (0.55 + g * 0.45);
      return <circle key={k} cx={x + wob + (rnd("ash" + k) - 0.5) * 60 * t} cy={y} r={r} fill={cols[k % 3]} opacity={0.92} />;
    })}
    {/* payung abu menyebar di puncak */}
    {Array.from({ length: 9 }).map((_, k) => {
      const dx = (k - 4) * 96 * g, y = curTop + Math.abs(k - 4) * 17 + Math.sin(f / 11 + k * 2) * 7;
      return <circle key={"u" + k} cx={x + dx} cy={y} r={104 - Math.abs(k - 4) * 9} fill={cols[k % 3]} opacity={0.95} />;
    })}
    {/* lontaran batu pijar */}
    {Array.from({ length: 12 }).map((_, k) => {
      const ph = ((f * 0.9 + k * 17) % 46) / 46, ang = -Math.PI / 2 + (rnd("rk" + k) - 0.5) * 1.5;
      const dist = ph * 330, px = x + Math.cos(ang) * dist, py = baseY - 40 + Math.sin(ang) * dist + ph * ph * 260;
      return <circle key={"r" + k} cx={px} cy={py} r={7 - ph * 3} fill={ph < 0.5 ? "#ffb02e" : "#5a4a3a"} opacity={1 - ph * 0.4} />;
    })}
  </g>;
};
const Lightning: React.FC<{ f: number; x: number; y: number }> = ({ f, x, y }) => {
  const on = f % 47 < 4 || (f + 23) % 61 < 3;
  if (!on) return null;
  return <path d={`M${x},${y} l-34,86 l30,-6 l-44,104 l86,-128 l-34,4 l40,-60 Z`} fill="#fff3a6" stroke="#e8b81e" strokeWidth={4} strokeLinejoin="round" />;
};
const Label: React.FC<{ x: number; y: number; text: string; size?: number; bg?: string; fg?: string; rot?: number; scale?: number }> = ({ x, y, text, size = 54, bg = "#16161d", fg = "#ffffff", rot = 0, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
    <rect x={-(text.length * size * 0.34 + 34)} y={-size * 0.78} width={text.length * size * 0.68 + 68} height={size * 1.5} rx={18} fill={bg} stroke={INK} strokeWidth={6} />
    <text textAnchor="middle" dominantBaseline="middle" fontFamily={FONT} fontWeight={900} fontSize={size} fill={fg}>{text}</text>
  </g>
);
const Globe: React.FC<{ x: number; y: number; r: number; f: number }> = ({ x, y, r, f }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#2e7fc2" stroke={INK} strokeWidth={8} />
    <clipPath id="globeClip"><circle cx={x} cy={y} r={r - 4} /></clipPath>
    <g clipPath="url(#globeClip)">
      {[[0.72, 0.3, 0.34], [0.86, 0.62, 0.2], [0.3, 0.36, 0.3], [0.42, 0.7, 0.22], [0.58, 0.52, 0.26]].map(([tx, ty, tr], k) => {
        const drift = ((f * 0.55 + k * 40) % (r * 2.4)) - r * 0.2;
        return <ellipse key={k} cx={x - r + tx * r * 2 * 0.5 + drift * 0.35} cy={y - r + ty * r * 2} rx={tr * r} ry={tr * r * 0.72} fill="#3f9e57" stroke={INK} strokeWidth={4} />;
      })}
      <ellipse cx={x - r * 0.34} cy={y - r * 0.4} rx={r * 0.42} ry={r * 0.2} fill="#ffffff" opacity={0.2} transform={`rotate(-24 ${x - r * 0.34} ${y - r * 0.4})`} />
    </g>
    {[-0.55, 0, 0.55].map((t, k) => <ellipse key={k} cx={x} cy={y + t * r} rx={r * Math.sqrt(1 - t * t)} ry={r * 0.16} fill="none" stroke="#bfe0f5" strokeWidth={3.5} opacity={0.55} />)}
  </g>
);
const Villager: React.FC<{ x: number; y: number; s?: number; f: number; mood?: "neutral" | "worried" | "happy" | "surprised" | "sad"; walk?: number; facing?: 1 | -1; coat?: string; scarf?: string; armR?: number; armL?: number; look?: [number, number]; seed?: number }> =
  ({ x, y, s = 1, f, mood = "neutral", walk, facing = 1, coat = "#c8402e", scarf, armR, armL, look, seed = 0 }) => (
    <g>
      <Figure x={x} y={y} s={s} facing={facing} coat={coat} coatDark={mix(coat, "#000000", 0.3)} mood={mood}
        walk={walk} blink={blinkAt(f, seed)} look={look ?? [4, -4]} scarf={scarf} armR={armR} armL={armL} hair="tuft" />
      {/* caping petani di atas kepala */}
      <g transform={`translate(${x} ${y - 404 * s}) scale(${s})`}>
        <path d="M-104,16 Q0,-58 104,16 Q0,34 -104,16 Z" fill="#e3c078" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M-70,8 Q0,-34 70,8 M-38,2 Q0,-20 38,2" stroke="#b8934a" strokeWidth={4} fill="none" />
      </g>
    </g>
  );

// ---------- 14 shot ----------
const SHOTS: ShotDef[] = [
  // 1 hook: Tambora meletus, langit siang menggelap (kamera hampir diam)
  shot(0, (f) => {
    const dark = ramp(f, 30, 120);
    return <g>
      <Sky top={mix("#3d8fd1", "#23232e", dark)} mid={mix("#9fd3ef", "#4a4a55", dark)} bot={mix("#f7e3b0", "#6d6257", dark)} />
      <Sun x={880} y={300} r={72} dim={dark} poolY={1470} />
      <Volcano x={470} base={1460} w={980} h={760} lava={ramp(f, 14, 40)} />
      <AshColumn f={f} x={470} topY={210} baseY={700} grow={ramp(f, 6, 110)} />
      <Lightning f={f} x={640} y={330} />
      <Ground y={1440} c1={mix("#4c8a4f", "#3c4a3a", dark)} c2={mix("#356b3a", "#2a382a", dark)} />
      <House x={170} y={1490} s={0.72} /><House x={880} y={1510} s={0.6} wall="#e8d9b8" />
      <Palm x={90} y={1520} s={0.9} /><Palm x={990} y={1500} s={0.8} />
      <Villager x={770} y={1560} s={0.95} f={f} mood={f > 55 ? "surprised" : "worried"} look={[-6, -8]} armR={-58} seed={1} />
      <Particles f={f} seed="h1" color="#cfc8b8" fall={1.6} />
      <Vignette />
    </g>;
  }, 1.035),
  // 2 nama + lokasi: pagi cerah, warga berjalan ke kanan, latar parallax ke kiri
  shot(1, (f) => {
    const px = -f * 1.6;
    return <g>
      <Sky top="#2f83c4" mid="#8ecdf0" bot="#fdeec0" />
      <Sun x={190} y={280} r={74} poolY={1470} />
      <Volcano x={640} base={1450} w={860} h={640} c="#5d7a52" />
      <g transform={`translate(${px * 0.4} 0)`}><Palm x={240} y={1470} s={0.85} /><Palm x={980} y={1460} s={0.7} /></g>
      <Ground y={1430} c1="#57a047" c2="#3d7d34" />
      <g transform={`translate(${px} 0)`}>
        <House x={300} y={1500} s={0.78} /><House x={760} y={1480} s={0.66} wall="#f7ead0" roof="#7a4a8c" /><House x={1180} y={1500} s={0.78} />
        <Palm x={520} y={1540} /><Palm x={1010} y={1520} s={0.9} />
      </g>
      <Villager x={lerp(300, 620, ramp(f, 0, 100))} y={1570} s={1} f={f} mood="happy" walk={f * 0.32} look={[5, -2]} seed={2} />
      <Label x={615} y={300} text="TAMBORA • SUMBAWA" size={47} scale={pop(f, 16, 12)} />
      <Particles f={f} seed="h2" color="#fff6d8" />
      <Vignette />
    </g>;
  }),
  // 3 tanggal + letusan dahsyat, warga lari ke kanan
  shot(2, (f) => {
    const boom = ramp(f, 78, 96); // kata "meletus" ~frame lokal 86
    return <g>
      <Sky top={mix("#7a6a55", "#1d1d26", boom)} mid={mix("#c9a877", "#45424e", boom)} bot={mix("#f0d9a8", "#5d554c", boom)} />
      <Sun x={150} y={260} r={64} dim={0.35 + boom * 0.6} poolY={1470} />
      <Volcano x={520} base={1460} w={1020} h={800} c="#4d5a48" dark="#36402f" lava={0.4 + boom * 0.6} />
      <AshColumn f={f} x={520} topY={170} baseY={660} grow={0.35 + boom * 0.65} dark />
      <Lightning f={f} x={700} y={300} /><Lightning f={f + 19} x={330} y={380} />
      <Ground y={1440} c1="#46543e" c2="#303c2a" />
      <House x={150} y={1500} s={0.7} /><Palm x={960} y={1520} s={0.9} dark="#274a36" />
      <Villager x={lerp(240, 830, eio(ramp(f, 60, 150)))} y={1570} s={1} f={f} mood={boom > 0.2 ? "surprised" : "worried"}
        walk={f > 60 ? f * 0.5 : 0} look={[-7, -6]} armR={-70} armL={40} seed={3} />
      <g transform={`translate(540 268) rotate(-3) scale(${pop(f, 8, 12)})`}>
        <rect x={-300} y={-92} width={600} height={184} rx={20} fill="#fdf6e3" stroke={INK} strokeWidth={8} />
        <rect x={-300} y={-92} width={600} height={56} rx={20} fill="#c8402e" />
        <text textAnchor="middle" y={-48} fontFamily={FONT} fontWeight={900} fontSize={44} fill="#ffffff">APRIL</text>
        <text textAnchor="middle" y={62} fontFamily={FONT} fontWeight={900} fontSize={92} fill="#16161d">10 • 1815</text>
      </g>
      <Particles f={f} seed="h3" color="#b8b0a0" fall={2.2} n={34} />
      <Vignette />
    </g>;
  }),
  // 4 terbesar dalam sejarah: perbandingan skala + stempel
  shot(3, (f) => (
    <g>
      <Sky top="#4a4a58" mid="#8a8578" bot="#d8c9a3" />
      <Sun x={905} y={270} r={62} dim={0.55} poolY={1470} />
      <Volcano x={250} base={1460} w={430} h={300} c="#6d7a63" />
      <Volcano x={860} base={1460} w={460} h={380} c="#63755c" />
      <Volcano x={545} base={1470} w={880} h={900} c="#4d5a48" dark="#333f2e" lava={0.75} />
      <AshColumn f={f} x={545} topY={150} baseY={570} grow={0.85} dark />
      <Ground y={1450} c1="#4c5a42" c2="#36422e" />
      <Villager x={300} y={1580} s={0.8} f={f} mood="surprised" look={[6, -9]} armR={-120} seed={4} />
      <Villager x={790} y={1580} s={0.8} f={f} mood="worried" facing={-1} coat="#2e6b8c" look={[-6, -9]} armL={-120} seed={5} />
      <Label x={540} y={1120} text="TERBESAR DALAM SEJARAH" size={50} bg="#c8402e" rot={-4} scale={pop(f, 30, 10)} />
      <Particles f={f} seed="h4" color="#cfc8b8" fall={1.8} />
      <Vignette />
    </g>
  )),
  // 5 abu naik ke stratosfer: lapisan langit
  shot(4, (f) => {
    const rise = ramp(f, 18, 86); // kata "naik" ~lokal 29, "stratosfer" ~70
    return <g>
      <Sky top="#10182e" mid="#2c4a7a" bot="#a8c8e0" />
      {Array.from({ length: 40 }).map((_, k) => <circle key={k} cx={rnd("st" + k) * 1080} cy={rnd("sty" + k) * 560} r={2 + rnd("str" + k) * 2.5} fill="#ffffff" opacity={0.5 + rnd("sto" + k) * 0.5} />)}
      <Moon x={905} y={240} poolY={1500} />
      <line x1={40} y1={430} x2={1040} y2={430} stroke="#ffd94d" strokeWidth={6} strokeDasharray="22 16" />
      <Label x={540} y={352} text="STRATOSFER" size={54} bg="#ffd94d" fg="#16161d" scale={pop(f, 62, 10)} />
      {[980, 1080, 1180].map((y, k) => (
        <g key={k} fill="#eef4fa" opacity={0.9}>
          <ellipse cx={210 + Math.sin(f / 30 + k) * 18} cy={y} rx={190} ry={46} />
          <ellipse cx={880 - Math.sin(f / 26 + k) * 16} cy={y + 26} rx={210} ry={50} />
        </g>
      ))}
      <Volcano x={540} base={1620} w={900} h={520} c="#3d4a42" dark="#2a352e" lava={0.9} />
      <AshColumn f={f} x={540} topY={300} baseY={1100} grow={0.25 + rise * 0.75} />
      <Ground y={1580} c1="#2e4234" c2="#21301f" />
      <Particles f={f} seed="h5" color="#d8d2c2" fall={1.2} />
      <Vignette />
    </g>;
  }),
  // 6 menyebar mengelilingi planet
  shot(5, (f) => {
    const spread = ramp(f, 6, 78); // "menyebar" lokal ~8, "mengelilingi" ~25
    return <g>
      <Sky top="#0b1026" mid="#1c2a52" bot="#33507e" />
      {Array.from({ length: 60 }).map((_, k) => <circle key={k} cx={rnd("s6" + k) * 1080} cy={rnd("s6y" + k) * 1700} r={1.8 + rnd("s6r" + k) * 2.6} fill="#ffffff" opacity={0.35 + rnd("s6o" + k) * 0.6} />)}
      <Sun x={150} y={250} r={58} poolY={1560} />
      <Globe x={540} y={880} r={360} f={f} />
      {/* selubung abu menyapu mengelilingi bola */}
      {Array.from({ length: 26 }).map((_, k) => {
        const a = -Math.PI / 2 + (k / 25) * Math.PI * 2 * spread;
        const rr = 428 + Math.sin(f / 12 + k * 1.9) * 16;
        return <circle key={k} cx={540 + Math.cos(a) * rr} cy={880 + Math.sin(a) * rr} r={52 + rnd("ring" + k) * 34} fill={k % 2 ? "#6d6d78" : "#83838f"} opacity={0.88} />;
      })}
      <circle cx={540} cy={520} r={15} fill="#ff8c2e" stroke={INK} strokeWidth={4} />
      <Particles f={f} seed="h6" color="#cfd8ea" n={20} />
      <Vignette />
    </g>;
  }, 1.03),
  // 7 partikel memantulkan sinar matahari
  shot(6, (f) => {
    const bounce = ramp(f, 20, 70); // "memantulkan" lokal ~24
    return <g>
      <Sky top="#16264a" mid="#3a5f8c" bot="#9db8cc" />
      <Sun x={205} y={300} r={86} poolY={1500} />
      {/* lapisan abu */}
      {Array.from({ length: 11 }).map((_, k) => (
        <circle key={k} cx={70 + k * 96 + Math.sin(f / 14 + k * 2) * 9} cy={700 + (k % 2) * 34} r={76} fill={k % 2 ? "#6d6d78" : "#7d7d88"} opacity={0.96} />
      ))}
      <Label x={540} y={560} text="LAPISAN ABU" size={46} scale={pop(f, 6, 10)} />
      {/* panah sinar datang lalu memantul balik */}
      {[330, 540, 750].map((x, k) => {
        const inLen = ramp(f, 4 + k * 7, 34 + k * 7), outLen = ramp(f, 34 + k * 7, 66 + k * 7);
        return <g key={k} stroke="#ffd94d" strokeWidth={13} strokeLinecap="round" fill="none">
          <line x1={x - 120} y1={430} x2={x - 120 + 120 * inLen} y2={430 + 215 * inLen} />
          {inLen > 0.92 && <path d={`M${x - 26},${618} L${x},${648} L${x - 40},${640}`} fill="#ffd94d" stroke="none" />}
          <line x1={x} y1={645} x2={x + 130 * outLen} y2={645 - 225 * outLen} opacity={bounce} />
          {outLen > 0.92 && <path d={`M${x + 104},${448} L${x + 134},${416} L${x + 138},${458}`} fill="#ffd94d" stroke="none" opacity={bounce} />}
        </g>;
      })}
      {/* permukaan bumi melengkung + petani menatap langit redup */}
      <path d="M-80,1560 Q540,1330 1160,1560 L1160,1920 L-80,1920 Z" fill="#3d7d4a" stroke={INK} strokeWidth={7} />
      <Pine x={170} y={1480} s={0.85} /><Pine x={920} y={1470} s={0.95} />
      <Villager x={540} y={1540} s={0.95} f={f} mood="worried" look={[0, -9]} armR={-105} seed={7} />
      <Particles f={f} seed="h7" color="#e8e2d2" fall={1.1} />
      <Vignette />
    </g>;
  }),
  // 8 suhu bumi turun: termometer raksasa
  shot(7, (f) => {
    const drop = ramp(f, 8, 44); // "turun" lokal ~33
    const mercury = lerp(560, 940, eio(drop));
    return <g>
      <Sky top="#2c3e5e" mid="#5e7ea6" bot="#c3d4e2" />
      <Sun x={885} y={270} r={60} dim={0.65} poolY={1470} />
      <Ground y={1440} c1="#7d94a6" c2="#5d7488" />
      <Pine x={140} y={1490} /><Pine x={950} y={1480} s={0.9} c="#274a5e" />
      {/* termometer */}
      <g>
        <rect x={448} y={330} width={104} height={760} rx={52} fill="#eef4fa" stroke={INK} strokeWidth={8} />
        <rect x={476} y={mercury} width={48} height={1090 - mercury} fill={mix("#e03c2a", "#2e7fc2", drop)} />
        <circle cx={500} cy={1150} r={104} fill={mix("#e03c2a", "#2e7fc2", drop)} stroke={INK} strokeWidth={8} />
        {[420, 560, 700, 840, 980].map((y, k) => <line key={k} x1={552} y1={y} x2={592} y2={y} stroke={INK} strokeWidth={6} strokeLinecap="round" />)}
        <path d={`M640,${mercury + 40} l64,0 m0,0 l-24,-24 m24,24 l-24,24`} stroke="#2e7fc2" strokeWidth={13} fill="none" strokeLinecap="round" opacity={drop} transform={`rotate(90 672 ${mercury + 40})`} />
      </g>
      <Villager x={800} y={1570} s={0.95} f={f} mood="worried" coat="#2e6b8c" scarf="#e0a02e" look={[-6, -4]} seed={8} />
      {/* napas beruap */}
      {[0, 1, 2].map((k) => {
        const ph = ((f + k * 16) % 48) / 48;
        return <circle key={k} cx={800 + 58 + ph * 66} cy={1570 - 330 - ph * 26} r={10 + ph * 20} fill="#ffffff" opacity={(1 - ph) * 0.55} />;
      })}
      <Particles f={f} seed="h8" color="#ffffff" fall={2.4} n={36} />
      <Vignette />
    </g>;
  }),
  // 9 1816 Tahun Tanpa Musim Panas
  shot(8, (f) => (
    <g>
      <Sky top="#3a3f4a" mid="#6d6d72" bot="#b8ab90" />
      <Sun x={540} y={330} r={92} dim={0.8} poolY={1470} />
      {Array.from({ length: 8 }).map((_, k) => <circle key={k} cx={120 + k * 122 + Math.sin(f / 16 + k * 2) * 10} cy={452 + (k % 2) * 30} r={72} fill="#5d5d66" opacity={0.92} />)}
      <Ground y={1430} c1="#6d7a52" c2="#4c5a3a" />
      <House x={185} y={1490} s={0.8} wall="#ddd2b8" roof="#5d4a3a" />
      <Pine x={935} y={1490} c="#33503e" />
      <Villager x={720} y={1570} s={1} f={f} mood="sad" coat="#5d6b7a" scarf="#c8402e" look={[0, -8]} seed={9} />
      <Label x={540} y={740} text="1816" size={118} bg="#16161d" scale={pop(f, 14, 12)} />
      <Label x={540} y={920} text="TAHUN TANPA MUSIM PANAS" size={48} bg="#c8402e" scale={pop(f, 58, 12)} />
      <Particles f={f} seed="h9" color="#e2ded2" fall={1.5} n={30} />
      <Vignette />
    </g>
  )),
  // 10 salju bulan Juni di Amerika Utara
  shot(9, (f) => (
    <g>
      <Sky top="#46586e" mid="#7d94ac" bot="#d5dee6" />
      <Sun x={160} y={270} r={58} dim={0.7} poolY={1470} />
      <Ground y={1430} c1="#e8eef4" c2="#c9d6e2" />
      <House x={300} y={1480} s={0.95} wall="#b85c3c" roof="#5d3a2a" />
      <Pine x={880} y={1490} s={1.05} c="#2a4d44" /><Pine x={985} y={1470} s={0.8} c="#2a4d44" />
      {/* manusia salju dadakan di bulan Juni */}
      <g><circle cx={640} cy={1448} r={66} fill="#ffffff" stroke={INK} strokeWidth={6} />
        <circle cx={640} cy={1336} r={46} fill="#ffffff" stroke={INK} strokeWidth={6} />
        <circle cx={624} cy={1326} r={5.5} fill={INK} /><circle cx={656} cy={1326} r={5.5} fill={INK} />
        <path d="M640,1338 L692,1348 L640,1356 Z" fill="#e07a26" stroke={INK} strokeWidth={4} />
        <path d="M586,1400 L510,1348 M694,1400 L766,1352" stroke="#6b4423" strokeWidth={9} strokeLinecap="round" /></g>
      <Villager x={430} y={1580} s={0.92} f={f} mood="surprised" coat="#7a3a5c" scarf="#e0a02e" look={[7, -5]} armR={-80} seed={10} />
      <g transform={`translate(800 560) rotate(4) scale(${pop(f, 62, 12)})`}>
        <rect x={-170} y={-130} width={340} height={260} rx={18} fill="#fdf6e3" stroke={INK} strokeWidth={8} />
        <rect x={-170} y={-130} width={340} height={72} rx={18} fill="#2e7fc2" />
        <text textAnchor="middle" y={-80} fontFamily={FONT} fontWeight={900} fontSize={52} fill="#ffffff">JUNI</text>
        <text textAnchor="middle" y={66} fontFamily={FONT} fontWeight={900} fontSize={104} fill="#16161d">❄</text>
      </g>
      <Particles f={f} seed="h10" color="#ffffff" fall={3} n={52} />
      <Vignette />
    </g>
  )),
  // 11 panen gagal di Eropa
  shot(10, (f) => (
    <g>
      <Sky top="#4a4038" mid="#7d6d58" bot="#c2a97e" />
      <Sun x={880} y={290} r={64} dim={0.6} poolY={1470} />
      <Ground y={1420} c1="#8a7a4a" c2="#6d5d36" />
      {/* baris gandum layu menunduk */}
      {Array.from({ length: 22 }).map((_, k) => {
        const x = 60 + k * 46 + (rnd("w" + k) - 0.5) * 22, y = 1470 + (k % 3) * 62, h = 190 + rnd("wh" + k) * 90;
        const droop = 46 + Math.sin(f / 20 + k) * 7;
        return <g key={k} stroke="#b89a4e" strokeWidth={7} fill="none" strokeLinecap="round">
          <path d={`M${x},${y} Q${x + 6},${y - h * 0.6} ${x + droop},${y - h}`} />
          <ellipse cx={x + droop + 8} cy={y - h + 16} rx={13} ry={30} fill="#c9ab5c" stroke={INK} strokeWidth={3.5} transform={`rotate(38 ${x + droop + 8} ${y - h + 16})`} />
        </g>;
      })}
      <House x={190} y={1460} s={0.72} wall="#e2d4b4" roof="#6d4a3a" />
      {/* keranjang kosong terbalik */}
      <g transform="translate(760 1560) rotate(168)">
        <path d="M-86,0 L86,0 L62,104 L-62,104 Z" fill="#a97c46" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M-78,34 L78,34 M-70,68 L70,68" stroke="#7a5a2e" strokeWidth={6} />
      </g>
      <Villager x={540} y={1580} s={1} f={f} mood="sad" coat="#6d5a3a" look={[0, 7]} armR={26} armL={-26} seed={11} />
      {/* gagak melintas */}
      {[0, 1].map((k) => {
        const x = ((f * 3.2 + k * 340) % 1300) - 110, y = 420 + k * 90 + Math.sin(f / 7 + k * 3) * 16, flap = Math.sin(f / 3.4 + k * 2) * 20;
        return <path key={k} d={`M${x - 44},${y - flap} Q${x - 14},${y + 12} ${x},${y} Q${x + 14},${y + 12} ${x + 44},${y - flap}`} stroke="#23232c" strokeWidth={11} fill="none" strokeLinecap="round" />;
      })}
      <Particles f={f} seed="h11" color="#d8c9a3" fall={1} n={22} />
      <Vignette />
    </g>
  )),
  // 12 sumbernya gunung di seberang dunia: peta + busur titik
  shot(11, (f) => {
    const arc = ramp(f, 20, 86);
    return <g>
      <Sky top="#14243e" mid="#24405e" bot="#3d5d7a" />
      <Moon x={150} y={240} poolY={1500} />
      {/* peta dunia sederhana */}
      <g>
        <rect x={70} y={470} width={940} height={620} rx={36} fill="#2e6b9e" stroke={INK} strokeWidth={8} />
        <path d="M150,560 Q260,510 350,570 Q400,640 330,700 Q300,800 240,880 Q190,800 200,700 Q140,640 150,560 Z" fill="#4da35e" stroke={INK} strokeWidth={5} />
        <path d="M470,540 Q580,500 660,560 Q700,640 620,690 Q640,800 560,900 Q500,800 510,690 Q440,620 470,540 Z" fill="#57a86a" stroke={INK} strokeWidth={5} />
        <path d="M700,540 Q860,500 950,580 Q960,680 860,720 Q900,820 800,880 Q740,780 760,680 Q690,620 700,540 Z" fill="#4da35e" stroke={INK} strokeWidth={5} />
        {[620, 760, 900].map((y, k) => <line key={k} x1={86} y1={y} x2={994} y2={y} stroke="#bfe0f5" strokeWidth={3} opacity={0.4} />)}
      </g>
      {/* titik Sumbawa menyala + busur ke seberang dunia */}
      <circle cx={838} cy={838} r={20 + Math.sin(f / 6) * 5} fill="#ff8c2e" stroke={INK} strokeWidth={5} />
      <circle cx={838} cy={838} r={44 + (f % 36)} fill="none" stroke="#ffb02e" strokeWidth={5} opacity={1 - (f % 36) / 36} />
      <path d="M838,838 Q540,430 250,640" fill="none" stroke="#ffd94d" strokeWidth={8} strokeDasharray="4 20" strokeLinecap="round" opacity={arc} />
      <path d="M838,838 Q620,470 520,600" fill="none" stroke="#ffd94d" strokeWidth={8} strokeDasharray="4 20" strokeLinecap="round" opacity={arc} />
      <Label x={838} y={960} text="SUMBAWA" size={44} bg="#c8402e" scale={pop(f, 48, 10)} />
      <Ground y={1480} c1="#2a4234" c2="#1e3026" />
      <Villager x={540} y={1600} s={0.9} f={f} mood="surprised" look={[7, -8]} armR={-125} seed={12} />
      <Particles f={f} seed="h12" color="#cfd8ea" n={20} />
      <Vignette />
    </g>;
  }),
  // 13 satu letusan mengubah cuaca satu planet
  shot(12, (f) => (
    <g>
      <Sky top="#0b1026" mid="#1c2a52" bot="#33507e" />
      {Array.from({ length: 50 }).map((_, k) => <circle key={k} cx={rnd("s13" + k) * 1080} cy={rnd("s13y" + k) * 1650} r={1.8 + rnd("s13r" + k) * 2.4} fill="#ffffff" opacity={0.35 + rnd("s13o" + k) * 0.6} />)}
      <Globe x={540} y={900} r={345} f={f} />
      {Array.from({ length: 24 }).map((_, k) => {
        const a = (k / 24) * Math.PI * 2 + f * 0.004, rr = 412 + Math.sin(f / 12 + k * 1.9) * 14;
        return <circle key={k} cx={540 + Math.cos(a) * rr} cy={900 + Math.sin(a) * rr} r={48 + rnd("r13" + k) * 30} fill={k % 2 ? "#6d6d78" : "#83838f"} opacity={0.85} />;
      })}
      {/* Tambora kecil di permukaan bola */}
      <g transform="translate(690 640) scale(0.34)"><Volcano x={0} base={120} w={380} h={300} lava={1} /></g>
      <AshColumn f={f} x={690} topY={430} baseY={620} grow={0.55} />
      {/* ikon cuaca mengelilingi */}
      <g fontFamily={FONT} fontWeight={900} textAnchor="middle">
        <text x={185} y={520 + Math.sin(f / 14) * 12} fontSize={96} fill="#bfe0f5">❄</text>
        <text x={905} y={560 + Math.cos(f / 15) * 12} fontSize={88} fill="#9fc4e8">☂</text>
        <text x={200} y={1300 + Math.cos(f / 13) * 12} fontSize={84} fill="#8a93a6">☁</text>
        <text x={890} y={1310 + Math.sin(f / 16) * 12} fontSize={84} fill="#ffd94d" opacity={0.55}>☀</text>
      </g>
      <Particles f={f} seed="h13" color="#cfd8ea" n={20} />
      <Vignette />
    </g>
  ), 1.03),
  // 14 pertanyaan penutup: deretan gunung senja
  shot(13, (f) => (
    <g>
      <Sky top="#2c2a4a" mid="#7a4a5e" bot="#e89a5a" />
      <Sun x={540} y={1180} r={110} dim={0.25} poolY={1500} />
      <Volcano x={180} base={1470} w={520} h={520} c="#4a4258" dark="#382f44" />
      <Volcano x={900} base={1470} w={560} h={620} c="#423a50" dark="#302840" lava={0.35} />
      <Volcano x={545} base={1480} w={640} h={760} c="#38304a" dark="#2a2438" lava={0.55} />
      <AshColumn f={f} x={545} topY={430} baseY={720} grow={0.4} dark />
      <Ground y={1460} c1="#332e42" c2="#241f30" />
      <Palm x={110} y={1540} s={0.85} dark="#1e2e2a" /><Palm x={975} y={1530} s={0.8} dark="#1e2e2a" />
      <Villager x={540} y={1610} s={1.02} f={f} mood="worried" coat="#c8402e" look={[0, -8]} armR={-95} seed={14} />
      <g transform={`translate(770 980) scale(${pop(f, 66, 12)})`}>
        <circle r={74} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text textAnchor="middle" dominantBaseline="middle" y={6} fontFamily={FONT} fontWeight={900} fontSize={104} fill="#16161d">?</text>
      </g>
      <Particles f={f} seed="h14" color="#f0c9a3" n={24} />
      <Vignette />
    </g>
  ), 1.04),
];

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{ width: 1080, height: 1920, position: "relative", background: "#101018", overflow: "hidden" }}>
      <Shots f={f} shots={SHOTS} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </div>
  );
};
