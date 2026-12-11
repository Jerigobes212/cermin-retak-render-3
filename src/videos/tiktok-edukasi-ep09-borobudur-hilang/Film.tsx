import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, keys, clamp01, lerp, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS } from "./words";

// Ep 9 "Candi Raksasa yang Hilang" (borobudur-hilang). Line cue frames:
// 12 123 220 360 467 570 659 782 876 1010 1099 1188 1315 1415 1554 · voice end 1668
export const FILM_FRAMES = 1735;
const LF = [12, 123, 220, 360, 467, 570, 659, 782, 876, 1010, 1099, 1188, 1315, 1415, 1554];
const G = 1500; // ground line
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig9" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.8" />
    </radialGradient>
    {([["dawn9", "#2c3e6e", "#e8906a", "#f7c873"], ["day9", "#7ec8e8", "#bfe6f2", "#eaf7e0"],
       ["dusk9", "#3a3568", "#b85c6e", "#f0a868"], ["night9", "#0a1028", "#18244a", "#2a3358"],
       ["grey9", "#5a6068", "#8a8f96", "#b8b4a8"], ["morn9", "#9fd4c8", "#d8ecc8", "#f4ecc8"]] as const).map(([id, a, b, c]) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={a} /><stop offset="58%" stopColor={b} /><stop offset="100%" stopColor={c} />
      </linearGradient>))}
    <linearGradient id="cone9" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.34" /><stop offset="100%" stopColor="#ffe9a8" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool9" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.4" /><stop offset="100%" stopColor="#ffe9a8" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow9" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff3c8" stopOpacity="0.75" /><stop offset="100%" stopColor="#fff3c8" stopOpacity="0" />
    </radialGradient>
  </defs></svg>
);

// one motivated light per shot: cone + pool
const LightCone: React.FC<{ x: number; y: number; gy?: number; w?: number; o?: number }> = ({ x, y, gy = G + 30, w = 360, o = 1 }) => (
  <g opacity={o}>
    <polygon points={`${x - 26},${y} ${x - w},${gy} ${x + w},${gy}`} fill="url(#cone9)" />
    <ellipse cx={x} cy={gy} rx={w} ry={52} fill="url(#pool9)" />
    <circle cx={x} cy={y} r={120} fill="url(#glow9)" />
  </g>
);
const Dust: React.FC<{ f: number; c?: string }> = ({ f, c = "#fff6d8" }) => (
  <g fill={c}>{Array.from({ length: 34 }, (_, i) => (
    <circle key={i} cx={mod(i * 173 + f * (0.4 + (i % 5) * 0.14), 1140) - 30}
      cy={260 + mod(i * 211 + Math.sin(f / 42 + i) * 30, 1120)} r={1.7 + (i % 3)} opacity={0.1 + (i % 4) * 0.05} />))}</g>
);
const Clouds: React.FC<{ f: number; c: string; o?: number }> = ({ f, c, o = 0.5 }) => (
  <g fill={c} opacity={o}>{[0, 1, 2].map((i) => {
    const cx = mod(hsh(i * 7 + 4) * 1400 + f * (0.3 + i * 0.1), 1500) - 210, cy = [170, 300, 440][i];
    return <g key={i}><ellipse cx={cx} cy={cy} rx={175} ry={26} /><ellipse cx={cx + 110} cy={cy + 14} rx={125} ry={20} /><ellipse cx={cx - 118} cy={cy + 16} rx={105} ry={18} /></g>;
  })}</g>
);
const Sky: React.FC<{ f: number; id: string; cloud?: string }> = ({ f, id, cloud = "#ffffff" }) => (
  <g><rect width={VW} height={VH} fill={`url(#${id})`} /><Clouds f={f} c={cloud} o={0.42} /></g>
);
const Sun: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 62, c = "#ffd968" }) => (
  <g><circle cx={x} cy={y} r={r * 2.6} fill="url(#glow9)" /><circle cx={x} cy={y} r={r} fill={c} stroke="#e8a83c" strokeWidth={6} /></g>
);
const Mountains: React.FC<{ tone: string; tone2: string; base?: number }> = ({ tone, tone2, base = 1180 }) => (
  <g>
    <path d={`M-40,${base} L180,${base - 330} L360,${base - 140} L560,${base - 420} L760,${base - 180} L940,${base - 360} L1120,${base - 120} L1120,${base} Z`} fill={tone} opacity={0.75} />
    <path d={`M-40,${base + 90} L240,${base - 120} L470,${base + 10} L720,${base - 190} L960,${base - 40} L1120,${base - 130} L1120,${base + 90} Z`} fill={tone2} opacity={0.85} />
  </g>
);
const Tree: React.FC<{ x: number; y: number; s?: number; tone?: string; dark?: string; f?: number }> =
  ({ x, y, s = 1, tone = "#2e6b3e", dark = "#1d4a2a", f = 0 }) => {
  const sway = Math.sin(f / 38 + x) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-16,0 q6,-190 -8,-330 l30,0 q-6,150 10,330 Z" fill="#4a3524" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-6,-240 q-70,-40 -104,-104 M6,-280 q66,-34 96,-96 M0,-320 q-30,-60 -74,-84" stroke="#4a3524" strokeWidth={15} fill="none" strokeLinecap="round" />
      <path d="M-30,2 q-44,4 -70,20 M28,2 q42,2 66,18" stroke="#3a2a1c" strokeWidth={11} fill="none" strokeLinecap="round" />
      <g transform={`translate(${sway} 0)`}>
        {[[-96, -372, 96], [92, -398, 104], [0, -452, 128], [-52, -318, 82], [58, -322, 86]].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 ? dark : tone} stroke={INK} strokeWidth={5} />))}
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={-130 + hsh(i * 3 + x) * 260} cy={-520 + hsh(i * 5 + x) * 230} r={7 + (i % 3) * 3} fill="#57a05e" opacity={0.65} />))}
      </g>
      {/* hanging vines */}
      <path d={`M-118,-330 q8,90 -6,168 M104,-348 q-6,80 6,150`} stroke={dark} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.8} />
    </g>);
};
const Bush: React.FC<{ x: number; y: number; s?: number; tone?: string }> = ({ x, y, s = 1, tone = "#2e6b3e" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone} stroke={INK} strokeWidth={5}>
    <circle cx={-52} cy={-26} r={44} /><circle cx={0} cy={-48} r={56} /><circle cx={54} cy={-24} r={42} />
  </g>
);
const Grass: React.FC<{ tone?: string; y?: number }> = ({ tone = "#3d7a44", y = G }) => (
  <g>
    <rect y={y} width={VW} height={VH - y} fill={tone} />
    <rect y={y} width={VW} height={26} fill="#000" opacity={0.14} />
    <g stroke="#2a5c32" strokeWidth={5} strokeLinecap="round">
      {Array.from({ length: 42 }, (_, i) => { const x = hsh(i * 7) * VW, gy = y + 40 + hsh(i * 11) * 330;
        return <path key={i} d={`M${x},${gy} q-6,-30 -16,-42 M${x + 8},${gy} q2,-34 12,-48`} opacity={0.7} />; })}
    </g>
  </g>
);
// bell stupa with diamond holes + ringed spire; origin = base centre
const Stupa: React.FC<{ x: number; y: number; s?: number; tone?: string; dark?: string }> =
  ({ x, y, s = 1, tone = "#8a8578", dark = "#6b665a" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-118} y={-34} width={236} height={34} fill={dark} stroke={INK} strokeWidth={6} />
    <path d="M-104,-34 Q-108,-190 0,-212 Q108,-190 104,-34 Z" fill={tone} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M30,-200 Q96,-168 100,-60 L66,-40 Q70,-150 30,-200 Z" fill="#000" opacity={0.14} />
    <g fill={dark} stroke={INK} strokeWidth={3.5}>
      {[-64, -32, 0, 32, 64].map((dx) => <path key={dx} d={`M${dx},-128 l15,20 l-15,20 l-15,-20 Z`} />)}
      {[-48, -16, 16, 48].map((dx) => <path key={dx} d={`M${dx},-176 l12,16 l-12,16 l-12,-16 Z`} />)}
    </g>
    <path d="M-104,-84 Q0,-64 104,-84 M-96,-150 Q0,-132 96,-150" stroke={dark} strokeWidth={5} fill="none" opacity={0.8} />
    <rect x={-30} y={-238} width={60} height={28} fill={dark} stroke={INK} strokeWidth={5} />
    {[-262, -284, -304].map((yy, i) => <rect key={yy} x={-22 + i * 5} y={yy} width={44 - i * 10} height={20} fill={tone} stroke={INK} strokeWidth={4.5} />)}
    <path d="M0,-356 L13,-306 L-13,-306 Z" fill={dark} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
  </g>
);
// stepped Borobudur terraces; cover 0..1 = ash/vegetation swallowing the lower part
const Borobudur: React.FC<{ cx: number; base: number; w?: number; tone?: string; cover?: number; f?: number }> =
  ({ cx, base, w = 920, tone = "#8a8578", cover = 0, f = 0 }) => {
  const steps = 5, sh = 74;
  return (
    <g>
      {Array.from({ length: steps }, (_, i) => {
        const sw = w * (1 - i * 0.145), y = base - (i + 1) * sh;
        return (
          <g key={i}>
            <path d={`M${cx - sw / 2},${base - i * sh} L${cx - sw / 2 + 34},${y} L${cx + sw / 2 - 34},${y} L${cx + sw / 2},${base - i * sh} Z`}
              fill={i % 2 ? "#7d786b" : tone} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <g stroke="#5f5a4f" strokeWidth={3.5} opacity={0.75}>
              {Array.from({ length: 9 }, (_, k) => { const bx = cx - sw / 2 + 60 + k * (sw - 120) / 8;
                return <path key={k} d={`M${bx},${y + 12} l0,${sh - 24}`} />; })}
            </g>
            {/* relief niches */}
            <g fill="#6b665a">{[-0.36, -0.22, 0.22, 0.36].map((t) => (
              <path key={t} d={`M${cx + t * sw - 17},${base - i * sh - 8} l0,-40 q17,-18 34,0 l0,40 Z`} />))}</g>
          </g>);
      })}
      {/* central staircase */}
      <path d={`M${cx - 52},${base} L${cx - 30},${base - steps * sh} L${cx + 30},${base - steps * sh} L${cx + 52},${base} Z`} fill="#6b665a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${cx - 50 + i * 2.6},${base - 38 - i * 38} L${cx + 50 - i * 2.6},${base - 38 - i * 38}`} stroke="#4f4b42" strokeWidth={5} />))}
      {/* small stupas on top terrace + main stupa */}
      {[-300, -196, 196, 300].map((dx) => <Stupa key={dx} x={cx + dx * (w / 920)} y={base - steps * sh} s={0.34 * (w / 920)} />)}
      <Stupa x={cx} y={base - steps * sh} s={0.78 * (w / 920)} />
      {cover > 0.01 && (
        <g opacity={Math.min(1, cover * 1.6)}>
          <path d={`M${cx - w / 2 - 30},${base + 6} Q${cx - w / 4},${base - cover * 430 - 60} ${cx},${base - cover * 360 - 30} Q${cx + w / 4},${base - cover * 460 - 50} ${cx + w / 2 + 30},${base + 6} Z`}
            fill="#3d6b3a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {[-0.38, -0.18, 0.05, 0.26, 0.42].map((t, i) => (
            <Tree key={i} x={cx + t * w} y={base - cover * (300 + (i % 3) * 70)} s={0.42 + (i % 2) * 0.14} f={f + i * 20} />))}
          <g fill="#57a05e">{Array.from({ length: 20 }, (_, i) => (
            <circle key={i} cx={cx - w / 2 + hsh(i * 3) * w} cy={base - hsh(i * 7) * cover * 420} r={9 + (i % 3) * 5} opacity={0.8} />))}</g>
        </g>)}
    </g>);
};
const BigText: React.FC<{ x: number; y: number; t: string; size?: number; c?: string; popAt?: number; f?: number }> =
  ({ x, y, t, size = 92, c = "#fff6d8", popAt, f = 0 }) => {
  const k = popAt === undefined ? 1 : pop(f, popAt, 12);
  if (k <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <text textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size} letterSpacing={3}
        fill={c} stroke={INK} strokeWidth={size / 7} paintOrder="stroke" strokeLinejoin="round">{t}</text>
    </g>);
};
type P = { f: number; x: number; y?: number; s?: number; coat: string; mood?: any; walk?: number; facing?: 1 | -1;
  look?: [number, number]; armL?: number; armR?: number; elbowL?: number; elbowR?: number; hair?: "tuft" | "bun" | "none";
  hairColor?: string; glasses?: boolean; scarf?: string; headTilt?: number; sweat?: number; holdR?: React.ReactNode; seed?: number };
const Person: React.FC<P> = (p) => (
  <Figure x={p.x} y={p.y ?? G} s={p.s ?? 1.5} facing={p.facing ?? 1} coat={p.coat} hair={p.hair ?? "tuft"}
    hairColor={p.hairColor} mood={p.mood ?? "neutral"} look={p.look ?? [0, 0]} blink={blinkAt(p.f, p.seed ?? 3)}
    walk={p.walk} armL={p.armL} armR={p.armR} elbowL={p.elbowL} elbowR={p.elbowR} glasses={p.glasses}
    scarf={p.scarf} headTilt={p.headTilt} sweat={p.sweat} holdR={p.holdR} />
);
const Parang = (
  <g transform="rotate(-38)"><rect x={-7} y={-6} width={14} height={52} rx={6} fill="#6b4a2a" stroke={INK} strokeWidth={4} />
    <path d="M-4,-6 q-26,-70 6,-128 q26,58 12,128 Z" fill="#cfd6e2" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" /></g>
);
const StoneBlock = (
  <g transform="translate(0 -46)"><rect x={-58} y={-40} width={116} height={80} rx={8} fill="#8a8578" stroke={INK} strokeWidth={6} />
    <path d="M-58,-12 L58,-12 M-20,-40 L-20,-12 M24,-12 L24,40" stroke="#5f5a4f" strokeWidth={4} /></g>
);

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10), fadeOut = 1 - ramp(f, FILM_FRAMES - 20, FILM_FRAMES - 2);
  const shot = (i: number, render: (sf: number) => React.ReactNode, o: Partial<ShotDef> = {}): ShotDef => ({
    from: i === 0 ? 0 : LF[i] - 3, to: i === LF.length - 1 ? FILM_FRAMES : LF[i + 1] - 3,
    z0: 1, z1: 1.06, fx: 540, fy: 1020, ...o, render,
  });

  const shots: ShotDef[] = [
    // 1 hook: stupa half-buried in morning jungle, sun shaft through canopy
    shot(0, (sf) => (
      <g><Sky f={f} id="morn9" /><Mountains tone="#5e8a72" tone2="#48755c" />
        <LightCone x={660} y={210} gy={G + 40} w={330} />
        <Sun x={660} y={210} r={52} />
        <Grass y={G - 30} tone="#3a7040" />
        <Tree x={120} y={G + 30} s={1.5} f={f} /><Tree x={968} y={G + 20} s={1.35} f={f + 30} />
        <Tree x={300} y={G - 60} s={0.95} tone="#35704a" f={f + 12} />
        {/* buried stupa: mound + roots over it */}
        <Stupa x={590} y={G + 96} s={1.55} />
        <path d={`M210,${G + 90} Q420,${G - 130} 590,${G - 96} Q790,${G - 140} 990,${G + 90} L990,${G + 130} L210,${G + 130} Z`} fill="#3d6b3a" stroke={INK} strokeWidth={5} />
        <g stroke="#3a2a1c" strokeWidth={10} fill="none" strokeLinecap="round">
          <path d={`M430,${G - 60} q70,44 150,34 M760,${G - 80} q-60,54 -140,52`} /></g>
        <Bush x={330} y={G + 70} s={1.1} /><Bush x={880} y={G + 80} s={1.25} />
        <g fill="#ffffff" opacity={0.16}><ellipse cx={400} cy={G - 190} rx={330} ry={34} /><ellipse cx={720} cy={G - 110} rx={380} ry={30} /></g>
        <Dust f={f} /></g>), { z0: 1, z1: 1.05, fx: 590, fy: 1080 }),
    // 2 name: temple revealed, pilgrim walks right, trees parallax left
    shot(1, (sf) => {
      const scroll = sf * 2.2;
      return (
      <g><Sky f={f} id="day9" /><Mountains tone="#7aa8c8" tone2="#5e9470" />
        <LightCone x={190} y={190} w={300} o={0.8} /><Sun x={190} y={190} r={56} />
        <Grass y={G - 20} tone="#4a8a4c" />
        <Borobudur cx={560} base={G + 10} w={860} f={f} />
        {[-1, 0, 1].map((u) => <Tree key={u} x={u * 620 + 90 - mod(scroll, 620)} y={G + 46} s={1.05} f={f + u * 17} />)}
        <Person f={f} x={keys(sf, [[0, 210], [97, 400]])} s={1.45} coat="#c85a2e" mood="happy" walk={f * 0.32} look={[6, -4]} />
        <BigText x={540} y={330} t="BOROBUDUR" size={96} popAt={18} f={sf} />
        <Dust f={f} /></g>); }),
    // 3 built 8th-9th century: construction, workers carry stone, scaffolding
    shot(2, (sf) => (
      <g><Sky f={f} id="day9" /><Mountains tone="#8ab8d4" tone2="#6ea87c" />
        <LightCone x={890} y={180} w={290} o={0.8} /><Sun x={890} y={180} r={54} />
        <Grass y={G - 10} tone="#5c9450" />
        <Borobudur cx={540} base={G} w={800} f={f} />
        {/* bamboo scaffolding */}
        <g stroke="#b08a4e" strokeWidth={9} strokeLinecap="round">
          <path d={`M150,${G} L150,${G - 430} M300,${G} L300,${G - 500} M150,${G - 210} L300,${G - 210} M150,${G - 420} L300,${G - 420} M150,${G} L300,${G - 420}`} />
          <path d={`M790,${G} L790,${G - 470} M940,${G} L940,${G - 400} M790,${G - 230} L940,${G - 230} M790,${G - 460} L940,${G - 460}`} />
        </g>
        <Person f={f} x={keys(sf, [[0, 180], [137, 430]])} s={1.4} coat="#8a5a34" mood="neutral" walk={f * 0.3}
          armR={88} elbowR={-18} holdR={StoneBlock} sweat={0.5} />
        <Person f={f} x={820} y={G - 238} s={1.05} coat="#a83c2e" mood="happy" armR={keys(sf, [[0, 20], [40, 105], [80, 20], [120, 105]])} seed={7} />
        <BigText x={540} y={300} t="ABAD 8–9" size={104} popAt={55} f={sf} />
        <Dust f={f} /></g>)),
    // 4 Syailendra dynasty: king with crown + banners before temple
    shot(3, (sf) => (
      <g><Sky f={f} id="morn9" /><Mountains tone="#6e9a80" tone2="#54826a" />
        <LightCone x={540} y={170} w={380} o={0.75} /><Sun x={540} y={170} r={50} />
        <Grass y={G - 10} tone="#4a8a4c" />
        <Borobudur cx={540} base={G - 190} w={760} f={f} />
        {[170, 910].map((x, i) => (
          <g key={x}><rect x={x - 7} y={G - 640} width={14} height={640} fill="#5a4030" stroke={INK} strokeWidth={4} />
            <path d={`M${x},${G - 640} q${i ? -120 : 120},26 ${i ? -104 : 104},86 q${i ? 56 : -56},-34 ${i ? 104 : -104},-6 Z`} fill="#a83c2e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <circle cx={x + (i ? -52 : 52)} cy={G - 592} r={17} fill="#f2c14e" stroke={INK} strokeWidth={4} /></g>))}
        <Person f={f} x={540} s={1.9} coat="#7a2e5e" mood="happy" armR={keys(sf, [[0, 15], [45, 78], [90, 78]])} elbowR={-12} look={[0, -2]} />
        {/* crown over head (head centre y = G-352*1.9) */}
        <g transform={`translate(540 ${G - 352 * 1.9 - 104})`}>
          <path d="M-72,26 L-58,-44 L-26,2 L0,-62 L26,2 L58,-44 L72,26 Z" fill="#f2c14e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <circle cx={0} cy={8} r={11} fill="#c8402e" stroke={INK} strokeWidth={4} />
          <circle cx={-44} cy={12} r={8} fill="#2e7a8a" /><circle cx={44} cy={12} r={8} fill="#2e7a8a" />
        </g>
        <Person f={f} x={300} s={1.35} coat="#c85a2e" mood="happy" headTilt={10} seed={5} />
        <Person f={f} x={782} s={1.35} coat="#2e6b8a" mood="happy" facing={-1} headTilt={-10} seed={9} />
        <Dust f={f} /></g>), { z0: 1.04, z1: 1.1, fy: 980 }),
    // 5 abandoned: pilgrims walk away left at dusk, temple empty
    shot(4, (sf) => {
      const scroll = sf * 2.0;
      return (
      <g><Sky f={f} id="dusk9" cloud="#5a4a72" />
        <LightCone x={170} y={430} gy={G + 20} w={320} o={0.85} /><Sun x={170} y={430} r={66} c="#f08a4e" />
        <Mountains tone="#4a4470" tone2="#3d5a4e" />
        <Grass y={G - 10} tone="#3d6b44" />
        <Borobudur cx={620} base={G - 60} w={780} cover={0.16 + ramp(sf, 0, 100) * 0.14} f={f} />
        {[-1, 0, 1].map((u) => <Tree key={u} x={u * 640 + 60 + mod(scroll, 640)} y={G + 40} s={1.0} tone="#2a5c38" dark="#1d4429" f={f + u * 13} />)}
        <Person f={f} x={keys(sf, [[0, 640], [100, 330]])} s={1.45} coat="#8a5a34" mood="sad" facing={-1} walk={f * 0.3} look={[-4, 5]} />
        <Person f={f} x={keys(sf, [[0, 820], [100, 520]])} s={1.3} coat="#5e4a72" mood="sad" facing={-1} walk={f * 0.3 + 2} hair="bun" hairColor="#2a2a30" seed={6} />
        <Dust f={f} c="#ffd9b0" /></g>); }),
    // 6 mystery: close stupa, shrug, big ?
    shot(5, (sf) => (
      <g><Sky f={f} id="dusk9" cloud="#4a4066" /><Mountains tone="#453f68" tone2="#37503f" />
        <LightCone x={850} y={300} w={280} o={0.8} /><Sun x={850} y={300} r={52} c="#f0a868" />
        <Grass y={G - 20} tone="#35603c" />
        <Stupa x={700} y={G + 30} s={2.0} />
        <Tree x={130} y={G + 30} s={1.3} tone="#2a5c38" dark="#1d4429" f={f} />
        <Bush x={470} y={G + 60} s={1.1} tone="#2a5c38" />
        <Person f={f} x={370} s={1.85} coat="#2e6b8a" mood="worried"
          armL={keys(sf, [[10, -12], [42, -108], [86, -108]])} armR={keys(sf, [[10, 12], [42, 108], [86, 108]])}
          elbowL={38} elbowR={-38} headTilt={keys(sf, [[10, 0], [42, 7]])} look={[5, -6]} />
        <BigText x={700} y={470} t="?" size={210} c="#ffd968" popAt={38} f={sf} />
        <Dust f={f} c="#ffd9b0" /></g>), { z0: 1.05, z1: 1.12, fx: 520, fy: 1000 }),
    // 7 volcanic ash + jungle swallow it
    shot(6, (sf) => {
      const cov = 0.25 + ramp(sf, 6, 115) * 0.62;
      return (
      <g><Sky f={f} id="grey9" cloud="#6a6e74" />
        {/* erupting volcano far left */}
        <path d={`M-60,${G - 240} L190,${G - 760} L250,${G - 760} L500,${G - 240} Z`} fill="#5a5450" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M190,${G - 760} q30,-150 -16,-262 q70,-30 96,44 q44,-58 96,-22 q-44,120 -22,240 Z`} fill="#7a7e84" opacity={0.92} />
        <path d={`M206,${G - 752} q14,120 -8,230 M252,${G - 752} q26,110 44,200`} stroke="#e85a2e" strokeWidth={13} fill="none" strokeLinecap="round" />
        <LightCone x={880} y={240} w={240} o={0.4} /><Sun x={880} y={240} r={46} c="#e8c898" />
        <Grass y={G - 10} tone="#4a6b44" />
        <Borobudur cx={600} base={G + 10} w={840} cover={cov} f={f} />
        {/* falling ash */}
        <g fill="#d8d4cc">{Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={mod(hsh(i * 3) * 1180 - f * 0.7, 1140) - 30}
            cy={mod(hsh(i * 7) * 1600 + f * (2.2 + (i % 4) * 0.7), 1650)} r={2.4 + (i % 3) * 1.4} opacity={0.55} />))}</g>
        <Dust f={f} c="#e8e4da" /></g>); }),
    // 8 villagers keep the story: bale at night, oil lamp
    shot(7, (sf) => (
      <g><Sky f={f} id="night9" cloud="#232e52" />
        <g fill="#dfe6ff">{Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={hsh(i * 3 + 1) * VW} cy={hsh(i * 3 + 2) * 620 + 30} r={1.6} opacity={0.4 + hsh(i) * 0.55} />))}</g>
        <circle cx={880} cy={250} r={150} fill="url(#glow9)" opacity={0.7} />
        <circle cx={880} cy={250} r={54} fill="#eef1f8" /><circle cx={858} cy={232} r={10} fill="#c9d2e6" /><circle cx={900} cy={268} r={7} fill="#c9d2e6" />
        <Mountains tone="#141d3c" tone2="#101a30" base={1220} />
        <Grass y={G + 60} tone="#16281e" />
        {/* bale: posts + thatch roof + platform */}
        <g>
          <path d={`M110,${G - 560} L540,${G - 780} L970,${G - 560} L900,${G - 500} L540,${G - 680} L180,${G - 500} Z`} fill="#6b4a2a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <g stroke="#4f3620" strokeWidth={5}>{[0.2, 0.4, 0.6, 0.8].map((t) => (
            <path key={t} d={`M${lerp(150, 930, t)},${G - 548 + Math.abs(t - 0.5) * 60} L${lerp(240, 840, t)},${G - 520 + Math.abs(t - 0.5) * 40}`} />))}</g>
          {[210, 870].map((x) => <rect key={x} x={x - 16} y={G - 520} width={32} height={520} fill="#4f3620" stroke={INK} strokeWidth={5} />)}
          <rect x={150} y={G - 96} width={780} height={42} fill="#7a5a38" stroke={INK} strokeWidth={6} />
          <g stroke="#5a4030" strokeWidth={4}>{[0.16, 0.32, 0.5, 0.68, 0.84].map((t) => (
            <path key={t} d={`M${150 + 780 * t},${G - 96} l0,42`} />))}</g>
          {[230, 820].map((x) => <rect key={x} x={x} y={G - 54} width={34} height={110} fill="#4f3620" stroke={INK} strokeWidth={5} />)}
        </g>
        <LightCone x={540} y={G - 300} gy={G - 60} w={330} o={0.95} />
        {/* oil lamp on platform */}
        <g transform={`translate(540 ${G - 96})`}>
          <path d="M-42,0 q6,-30 42,-32 q36,2 42,32 Z" fill="#8a5a34" stroke={INK} strokeWidth={5} />
          <ellipse cx={0} cy={-52 + Math.sin(f / 6) * 3} rx={13} ry={24} fill="#ffd968" stroke="#e8862e" strokeWidth={4} />
        </g>
        <Person f={f} x={330} y={G - 96} s={1.35} coat="#8a5a34" mood="happy" hair="bun" hairColor="#c9c4ba"
          armR={keys(sf, [[0, 30], [30, 96], [58, 44], [86, 96]])} elbowR={-20} look={[7, -2]} />
        <Person f={f} x={745} y={G - 96} s={1.3} coat="#2e6b5e" mood="surprised" facing={-1} look={[-6, -3]} seed={8} />
        <Person f={f} x={640} y={G - 96} s={0.95} coat="#c8402e" mood="happy" facing={-1} look={[-5, -5]} seed={4} />
        {/* story bubble: tiny stupa in the air */}
        <g opacity={ramp(sf, 26, 48)}>
          <ellipse cx={540} cy={G - 560} rx={128} ry={96} fill="#fff8e6" stroke={INK} strokeWidth={6} />
          <path d={`M500,${G - 478} l-24,52 l64,-30 Z`} fill="#fff8e6" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <Stupa x={540} y={G - 492} s={0.34} />
        </g>
        <Dust f={f} c="#ffe9b0" /></g>), { z0: 1.02, z1: 1.09, fy: 1040 }),
    // 9 1814: news reaches Raffles — messenger runs in with letter
    shot(8, (sf) => (
      <g><Sky f={f} id="morn9" /><Mountains tone="#6e9a80" tone2="#54826a" />
        <LightCone x={880} y={200} w={280} o={0.8} /><Sun x={880} y={200} r={52} />
        <Grass y={G - 10} tone="#4a8a4c" />
        {/* colonial house / veranda */}
        <g>
          <rect x={560} y={G - 560} width={440} height={560} fill="#e8dcc4" stroke={INK} strokeWidth={6} />
          <path d={`M520,${G - 548} L780,${G - 720} L1040,${G - 548} Z`} fill="#8a4a34" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[610, 730, 850].map((x) => <g key={x}><rect x={x} y={G - 470} width={84} height={150} fill="#7ec8e8" stroke={INK} strokeWidth={5} />
            <path d={`M${x + 42},${G - 470} l0,150 M${x},${G - 395} l84,0`} stroke={INK} strokeWidth={4} /></g>)}
          <rect x={736} y={G - 250} width={92} height={250} fill="#5a4030" stroke={INK} strokeWidth={5} />
          {[586, 966].map((x) => <rect key={x} x={x} y={G - 520} width={26} height={520} fill="#f4ecd8" stroke={INK} strokeWidth={5} />)}
        </g>
        <Tree x={110} y={G + 20} s={1.25} f={f} />
        <Person f={f} x={keys(sf, [[0, 170], [70, 470], [131, 470]])} s={1.45} coat="#c85a2e" mood="surprised"
          walk={sf < 70 ? f * 0.38 : 0} armR={keys(sf, [[60, 20], [86, 92]])} elbowR={-8} sweat={0.6}
          holdR={<g transform="rotate(-12)"><rect x={-6} y={-58} width={96} height={66} rx={5} fill="#fff8e6" stroke={INK} strokeWidth={5} />
            <path d="M-6,-58 L42,-22 L90,-58" fill="none" stroke={INK} strokeWidth={4} /></g>} />
        <Person f={f} x={700} s={1.6} coat="#24304e" mood={sf < 86 ? "neutral" : "surprised"} facing={-1} glasses
          armR={keys(sf, [[80, 12], [104, 84]])} look={[-7, 0]} seed={11} />
        <BigText x={360} y={320} t="1814" size={150} popAt={14} f={sf} />
        <Dust f={f} /></g>)),
    // 10 Raffles, British ruler: flag + map table, pointing order
    shot(9, (sf) => (
      <g><Sky f={f} id="day9" /><Mountains tone="#7aa8c8" tone2="#5e9470" />
        <LightCone x={200} y={190} w={280} o={0.8} /><Sun x={200} y={190} r={54} />
        <Grass y={G - 10} tone="#4a8a4c" />
        {/* Union Jack simplified */}
        <g>
          <rect x={852} y={G - 780} width={14} height={780} fill="#5a4030" stroke={INK} strokeWidth={4} />
          <g transform={`translate(866 ${G - 780})`}>
            <rect width={196} height={124} fill="#24306e" stroke={INK} strokeWidth={6} />
            <path d="M0,0 L196,124 M196,0 L0,124" stroke="#f4f4f2" strokeWidth={22} />
            <path d="M98,0 L98,124 M0,62 L196,62" stroke="#f4f4f2" strokeWidth={38} />
            <path d="M98,0 L98,124 M0,62 L196,62" stroke="#c8402e" strokeWidth={22} />
          </g>
        </g>
        <Tree x={100} y={G + 20} s={1.2} f={f} />
        {/* map table */}
        <g>
          <rect x={430} y={G - 210} width={380} height={34} fill="#7a5a38" stroke={INK} strokeWidth={6} />
          {[470, 740].map((x) => <rect key={x} x={x} y={G - 176} width={30} height={176} fill="#5a4030" stroke={INK} strokeWidth={5} />)}
          <rect x={462} y={G - 300} width={316} height={96} rx={6} fill="#f4e8c8" stroke={INK} strokeWidth={5} transform={`rotate(-2 620 ${G - 252})`} />
          <path d={`M490,${G - 238} q70,-44 130,-16 q70,30 128,-22`} stroke="#8a9a6a" strokeWidth={7} fill="none" strokeLinecap="round" />
          <circle cx={648} cy={G - 262} r={13} fill="#c8402e" stroke={INK} strokeWidth={4} />
          <Stupa x={648} y={G - 276} s={0.11} />
        </g>
        <Person f={f} x={330} s={1.75} coat="#24304e" mood="neutral" glasses
          armR={keys(sf, [[16, 18], [46, 96], [86, 96]])} elbowR={-6} look={[8, 2]} />
        <Person f={f} x={905} s={1.4} coat="#6b7a4e" mood="happy" facing={-1} headTilt={8} seed={6} />
        <Dust f={f} /></g>), { z0: 1.03, z1: 1.1, fy: 1000 }),
    // 11 clearing the jungle: workers chop, stupa emerges
    shot(10, (sf) => {
      const chop = Math.sin(sf / 5.2) * 46;
      return (
      <g><Sky f={f} id="morn9" /><Mountains tone="#6e9a80" tone2="#54826a" />
        <LightCone x={760} y={210} gy={G + 30} w={330} /><Sun x={760} y={210} r={54} />
        <Grass y={G - 20} tone="#3f7a42" />
        <Borobudur cx={620} base={G - 40} w={800} cover={0.55 - ramp(sf, 0, 86) * 0.3} f={f} />
        <Tree x={96} y={G + 30} s={1.45} f={f} /><Tree x={990} y={G + 26} s={1.3} f={f + 22} />
        <Person f={f} x={300} s={1.55} coat="#c85a2e" mood="neutral" sweat={0.8}
          armR={62 + chop} elbowR={-24} holdR={Parang} look={[7, 3]} />
        <Person f={f} x={790} s={1.45} coat="#2e6b5e" mood="neutral" facing={-1} sweat={0.7}
          armR={62 + Math.sin(sf / 5.2 + 2.4) * 46} elbowR={-24} holdR={Parang} seed={7} />
        {/* flying leaves at chop beats */}
        <g fill="#57a05e">{Array.from({ length: 16 }, (_, i) => {
          const t = ((sf + i * 9) % 44) / 44, bx = i % 2 ? 790 : 300;
          return <ellipse key={i} cx={bx + (i % 2 ? -1 : 1) * t * 150 + Math.sin(i * 7) * 30}
            cy={G - 430 + t * t * 330} rx={13} ry={7} opacity={1 - t} transform={`rotate(${t * 260} ${bx} ${G - 300})`} />; })}</g>
        <Bush x={520} y={G + 70} s={1.15} />
        <Dust f={f} /></g>); }),
    // 12 two months: sun cycles + calendar, temple uncovered
    shot(11, (sf) => {
      const cov = 0.42 - ramp(sf, 4, 120) * 0.42;
      const sunA = (sf / 124) * Math.PI * 2.2;
      const sx = 540 + Math.cos(sunA) * 400, sy = 430 - Math.sin(sunA) * 250;
      return (
      <g><Sky f={f} id="day9" /><Mountains tone="#7aa8c8" tone2="#5e9470" />
        <LightCone x={sx} y={sy} w={260} o={0.65} /><Sun x={sx} y={sy} r={48} />
        <Grass y={G - 10} tone="#4a8a4c" />
        <Borobudur cx={520} base={G} w={830} cover={Math.max(0, cov)} f={f} />
        <Person f={f} x={keys(sf, [[0, 230], [124, 700]])} s={1.35} coat="#c85a2e" mood="happy" walk={f * 0.34}
          armR={84} elbowR={-16} holdR={Parang} />
        {/* calendar card */}
        <g transform={`translate(872 560) rotate(4)`}>
          <rect x={-108} y={-128} width={216} height={256} rx={16} fill="#fff8e6" stroke={INK} strokeWidth={7} />
          <rect x={-108} y={-128} width={216} height={58} rx={16} fill="#c8402e" stroke={INK} strokeWidth={5} />
          {[-60, 60].map((dx) => <circle key={dx} cx={dx} cy={-128} r={13} fill="#8a93ad" stroke={INK} strokeWidth={4} />)}
          <g fill="#c9c4ba">{Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={-84 + (i % 4) * 46} y={-48 + Math.floor(i / 4) * 52} width={34} height={38} rx={6}
              fill={i < Math.floor(ramp(sf, 0, 120) * 12) ? "#f2c14e" : "#e4ded2"} stroke={INK} strokeWidth={3} />))}</g>
        </g>
        <BigText x={430} y={330} t="2 BULAN" size={118} popAt={30} f={sf} />
        <Dust f={f} /></g>); }),
    // 13 today, largest Buddhist temple: dawn, visitors
    shot(12, (sf) => (
      <g><Sky f={f} id="dawn9" cloud="#8a6a8a" /><Mountains tone="#4a5a7e" tone2="#3d6450" />
        <LightCone x={540} y={560} gy={G + 40} w={430} o={0.9} /><Sun x={540} y={560} r={74} c="#ffb35c" />
        <Grass y={G - 10} tone="#3f7a4c" />
        <Borobudur cx={540} base={G} w={900} f={f} />
        <g fill="#ffffff" opacity={0.14}><ellipse cx={330} cy={G - 150} rx={340} ry={30} /><ellipse cx={780} cy={G - 90} rx={360} ry={26} /></g>
        <Tree x={84} y={G + 34} s={1.25} tone="#2a5c38" dark="#1d4429" f={f} />
        <Tree x={1000} y={G + 30} s={1.15} tone="#2a5c38" dark="#1d4429" f={f + 18} />
        <Person f={f} x={keys(sf, [[0, 250], [97, 440]])} s={1.5} coat="#e84a6e" mood="happy" walk={f * 0.32} hair="bun" hairColor="#2a2a30" look={[5, -5]} />
        <Person f={f} x={800} s={1.5} coat="#2e8ac8" mood="happy" facing={-1} armR={86} elbowR={-34}
          holdR={<g transform="rotate(8)"><rect x={-16} y={-88} width={52} height={92} rx={9} fill="#16161d" stroke={INK} strokeWidth={4} />
            <rect x={-9} y={-80} width={38} height={68} fill="#bfe6f2" /><circle cx={10} cy={-6} r={5} fill="#f4f4f2" /></g>} seed={5} />
        <Dust f={f} c="#ffe0b8" /></g>), { z0: 0.98, z1: 1.05, fy: 1040 }),
    // 14 UNESCO since 1991: golden badge pops
    shot(13, (sf) => {
      const k = pop(sf, 52, 14);
      return (
      <g><Sky f={f} id="dawn9" cloud="#8a6a8a" /><Mountains tone="#4a5a7e" tone2="#3d6450" />
        <LightCone x={540} y={520} gy={G + 40} w={430} o={0.9} /><Sun x={540} y={520} r={70} c="#ffb35c" />
        <Grass y={G - 10} tone="#3f7a4c" />
        <Borobudur cx={540} base={G + 30} w={880} f={f} />
        <Tree x={84} y={G + 40} s={1.2} tone="#2a5c38" dark="#1d4429" f={f} />
        <Tree x={1000} y={G + 36} s={1.1} tone="#2a5c38" dark="#1d4429" f={f + 18} />
        {k > 0.01 && (
          <g transform={`translate(540 452) scale(${k})`}>
            <circle r={168} fill="#f2c14e" stroke={INK} strokeWidth={9} />
            <circle r={138} fill="none" stroke="#b8862e" strokeWidth={7} strokeDasharray="10 9" />
            <Stupa x={0} y={34} s={0.3} tone="#7a5a1e" dark="#5e4514" />
            <text y={104} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={54} letterSpacing={4} fill="#4a3608">UNESCO</text>
            <text y={-104} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={58} fill="#4a3608">1991</text>
          </g>)}
        <Person f={f} x={300} s={1.5} coat="#e84a6e" mood="happy" hair="bun" hairColor="#2a2a30"
          armL={keys(sf, [[46, -12], [74, -130]])} armR={keys(sf, [[46, 12], [74, 130]])} look={[4, -7]} />
        <Dust f={f} c="#ffe0b8" /></g>); }, { z0: 1.02, z1: 1.09, fy: 1000 }),
    // 15 closing question: dawn temple + visitor + ?
    shot(14, (sf) => (
      <g><Sky f={f} id="dawn9" cloud="#7a5e84" /><Mountains tone="#43527a" tone2="#375c48" />
        <LightCone x={680} y={500} gy={G + 40} w={400} o={0.9} /><Sun x={680} y={500} r={68} c="#ffb35c" />
        <Grass y={G - 10} tone="#3a7046" />
        <Borobudur cx={620} base={G + 10} w={860} f={f} />
        <g fill="#ffffff" opacity={0.13}><ellipse cx={400} cy={G - 130} rx={360} ry={30} /></g>
        <Tree x={96} y={G + 34} s={1.35} tone="#275636" dark="#1a4027" f={f} />
        <Person f={f} x={330} s={1.8} coat="#e8a812" mood="happy" look={[8, -6]} headTilt={-5}
          armR={keys(sf, [[30, 14], [62, 74]])} elbowR={-18} />
        <BigText x={830} y={360} t="?" size={190} c="#ffd968" popAt={66} f={sf} />
        <Dust f={f} c="#ffe0b8" /></g>), { z0: 1.08, z1: 1.0, fx: 540, fy: 1020 }),
  ];

  return (
    <AbsoluteFill style={{ background: "#1a2a24" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <rect width={VW} height={VH} fill="url(#vig9)" opacity={0.5} />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
