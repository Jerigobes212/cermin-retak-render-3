import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Figure, Shots, ShotDef, Captions, blinkAt, ramp, pop, keys, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, VOICE_END } from "./words";

// Ep6 "Buku Catatan yang Masih Radioaktif" — visual only, audio premixed in voice/voice.mp3
// Line start frames: 12 140 261 381 480 575 688 802 922 1023 1135 1252 1353 1516 1642, voice end 1750
export const FILM_FRAMES = 1816;
const G = 1500;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const Dust: React.FC<{ f: number; c?: string; n?: number }> = ({ f, c = "#ffe9c4", n = 28 }) => (
  <g fill={c}>{Array.from({ length: n }, (_, i) => (
    <circle key={i} cx={((i * 173 + f * (0.28 + (i % 5) * 0.09)) % 1140) - 30}
      cy={260 + ((i * 211 + Math.sin(f / 42 + i) * 24) % 1080)} r={1.6 + (i % 3)} opacity={0.07 + (i % 4) * 0.04} />
  ))}</g>
);
// pale-green radium particles drifting up
const RadDust: React.FC<{ f: number; x?: number; y?: number; spread?: number; n?: number }> =
  ({ f, x = 540, y = 1050, spread = 340, n = 26 }) => (
  <g fill="#b8ffb0">{Array.from({ length: n }, (_, i) => {
    const t = ((f / (90 + (i % 5) * 22) + hsh(i * 3)) % 1);
    return <circle key={i} cx={x + (hsh(i * 7) - 0.5) * spread + Math.sin(f / 18 + i * 2) * 22}
      cy={y - t * 520} r={2.4 + (i % 3) * 1.4} opacity={(1 - t) * 0.75} />;
  })}</g>
);

const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}><defs>
    <radialGradient id="vig6" cx="50%" cy="46%" r="75%">
      <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.82" />
    </radialGradient>
    <linearGradient id="archiveWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2e2a3d" /><stop offset="100%" stopColor="#1d1a29" />
    </linearGradient>
    <linearGradient id="labNight6" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#232c47" /><stop offset="100%" stopColor="#171f33" />
    </linearGradient>
    <linearGradient id="libDay" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c8d8e2" /><stop offset="100%" stopColor="#e9dfc4" />
    </linearGradient>
    <linearGradient id="cone6" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.34" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0.04" />
    </linearGradient>
    <radialGradient id="pool6" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.38" /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glow6" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.6" /><stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="radGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#9dff8f" stopOpacity="0.5" /><stop offset="100%" stopColor="#9dff8f" stopOpacity="0" />
    </radialGradient>
  </defs></svg>
);

const BigText: React.FC<{ x: number; y: number; t: string; size?: number; color?: string; popAt?: number; f: number }> =
  ({ x, y, t, size = 110, color = "#ffe9b0", popAt = 0, f }) => {
    const k = pop(f, popAt, 12); if (k <= 0) return null;
    return <text x={x} y={y} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={size}
      fill={color} stroke={INK} strokeWidth={size / 14} paintOrder="stroke"
      transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>{t}</text>;
  };

// archive shelves full of boxes/books (layered bg), scroll parallaxes
const Shelves: React.FC<{ scroll?: number; tone?: string }> = ({ scroll = 0, tone = "#3a3348" }) => {
  const off = ((scroll % 360) + 360) % 360;
  return (
    <g>
      {[300, 620, 940].map((y, row) => (
        <g key={y}>
          {[-1, 0, 1, 2, 3].map((u) => { const x = u * 360 - off; return (
            <g key={u}>
              <rect x={x + 14} y={y - 250} width={150} height={250} fill={tone} stroke="#14101f" strokeWidth={6} />
              <rect x={x + 14} y={y - 250} width={150} height={44} fill="#000" opacity={0.22} />
              <rect x={x + 48} y={y - 168} width={82} height={58} fill="#d8cdb2" stroke="#14101f" strokeWidth={4} />
              <path d={`M ${x + 60},${y - 146} l 58,0 M ${x + 60},${y - 128} l 44,0`} stroke="#6b5f45" strokeWidth={5} />
              {Array.from({ length: 5 }, (_, i) => (
                <rect key={i} x={x + 182 + i * 34} y={y - 208 - hsh(u * 9 + i + row) * 34} width={28}
                  height={208 + hsh(u * 9 + i + row) * 34}
                  fill={["#6e3a3a", "#3a5a6e", "#5a6e3a", "#6e5a2e", "#4a3a6e"][(i + row) % 5]} stroke="#14101f" strokeWidth={4} />))}
            </g>); })}
          <rect x={0} y={y} width={VW} height={22} fill="#241f33" />
        </g>))}
    </g>
  );
};

const Archive: React.FC<{ f: number; scroll?: number }> = ({ f, scroll = 0 }) => (
  <g>
    <rect width={VW} height={VH} fill="url(#archiveWall)" />
    <Shelves scroll={scroll} />
    <rect y={G} width={VW} height={VH - G} fill="#211c2e" />
    <rect y={G} width={VW} height={24} fill="#2e2840" />
    {Array.from({ length: 8 }, (_, i) => { const x = i * 170 - ((scroll * 1.15) % 170); return (
      <path key={i} d={`M ${x},${G + 28} L ${x - 70},${VH}`} stroke="#171325" strokeWidth={5} />); })}
    <Dust f={f} />
  </g>
);

// desk lamp = motivated light (cone + pool)
const DeskLamp: React.FC<{ x: number; y?: number; aimX?: number }> = ({ x, y = 620, aimX = 540 }) => (
  <g>
    <polygon points={`${x},${y} ${aimX - 430},${G - 210} ${aimX + 430},${G - 210}`} fill="url(#cone6)" />
    <ellipse cx={aimX} cy={G - 210} rx={430} ry={54} fill="url(#pool6)" />
    <path d={`M ${x - 90},${G - 230} L ${x - 40},${y + 90} L ${x},${y}`} stroke="#14101f" strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx={x - 95} cy={G - 222} rx={86} ry={22} fill="#1d5c4d" stroke={INK} strokeWidth={6} />
    <path d={`M ${x - 92},${y + 58} L ${x + 92},${y + 58} L ${x + 38},${y - 52} L ${x - 38},${y - 52} Z`} fill="#1d5c4d" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <circle cx={x} cy={y + 64} r={25} fill="#ffe9b0" />
    <circle cx={x} cy={y + 64} r={115} fill="url(#glow6)" />
  </g>
);

// open notebook with handwritten scribbles + faint green glow
const Notebook: React.FC<{ x: number; y: number; s?: number; f: number; glow?: number }> =
  ({ x, y, s = 1, f, glow = 0.7 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={0} cy={-40} r={330} fill="url(#radGlow)" opacity={glow * (0.75 + 0.25 * Math.sin(f / 14))} />
    <path d="M0,-190 Q-190,-236 -360,-196 L-360,150 Q-190,112 0,152 Q190,112 360,150 L360,-196 Q190,-236 0,-190 Z"
      fill="#e6dcc0" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
    <path d="M0,-190 Q-190,-236 -360,-196 L-360,150 Q-190,112 0,152 Z" fill="#efe5ca" />
    <path d="M0,-190 L0,152" stroke="#b8a888" strokeWidth={7} />
    {/* cover peeking below */}
    <path d="M-372,138 Q-190,98 0,140 Q190,98 372,138 L372,172 Q190,132 0,174 Q-190,132 -372,172 Z" fill="#5a3a2e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    {/* handwriting lines + formula scribbles */}
    <g stroke="#4a4234" strokeWidth={5.5} fill="none" strokeLinecap="round" opacity={0.85}>
      {[-140, -92, -44, 4, 52].map((dy, i) => (
        <path key={dy} d={`M-318,${dy} q60,-14 120,0 q60,12 118,-2 M42,${dy - 6} q60,-14 120,0 q58,12 116,-2`} opacity={i === 4 ? 0.5 : 1} />))}
    </g>
    <g fontFamily="Georgia, serif" fontStyle="italic" fill="#3a4a6e">
      <text x={-300} y={-152} fontSize={52} fontWeight={700}>Ra</text>
      <text x={120} y={-158} fontSize={46} fontWeight={700}>Po</text>
      <text x={-120} y={108} fontSize={40}>226</text>
    </g>
    {/* radium specks on the paper */}
    <g fill="#8fe87f">{Array.from({ length: 22 }, (_, i) => (
      <circle key={i} cx={(hsh(i * 5) - 0.5) * 640} cy={-170 + hsh(i * 11) * 300} r={2.6 + hsh(i) * 3}
        opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 16 + i * 1.7))} />))}</g>
  </g>
);

// Geiger counter: dial needle jumps, click arcs
const Geiger: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => {
  const needle = -52 + (Math.sin(f / 3.1) * 0.5 + Math.sin(f / 1.7) * 0.5) * 30 + 26;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-150} y={-190} width={300} height={200} rx={22} fill="#c8871e" stroke={INK} strokeWidth={8} />
      <rect x={-150} y={-190} width={300} height={52} rx={22} fill="#a86e14" stroke={INK} strokeWidth={6} />
      <circle cx={-62} cy={-72} r={58} fill="#f2ecd8" stroke={INK} strokeWidth={7} />
      {[-60, -30, 0, 30, 60].map((a) => (
        <path key={a} d={`M ${-62 + Math.sin(a * Math.PI / 180) * 42},${-72 - Math.cos(a * Math.PI / 180) * 42} L ${-62 + Math.sin(a * Math.PI / 180) * 52},${-72 - Math.cos(a * Math.PI / 180) * 52}`}
          stroke={a > 25 ? "#c8402e" : INK} strokeWidth={5} />))}
      <path d={`M-62,-72 L ${-62 + Math.sin(needle * Math.PI / 180) * 48},${-72 - Math.cos(needle * Math.PI / 180) * 48}`}
        stroke="#c8402e" strokeWidth={7} strokeLinecap="round" />
      <circle cx={-62} cy={-72} r={8} fill={INK} />
      {[0, 1, 2].map((i) => <circle key={i} cx={52 + i * 44} cy={-96} r={13} fill={i === 2 ? "#c8402e" : "#39415f"} stroke={INK} strokeWidth={4}
        opacity={i === 2 ? 0.5 + 0.5 * Math.abs(Math.sin(f / 4)) : 1} />)}
      <rect x={36} y={-58} width={96} height={30} rx={8} fill="#39415f" stroke={INK} strokeWidth={4} />
      {/* probe wand on cable */}
      <path d="M150,-60 q90,26 66,96" stroke="#14101f" strokeWidth={11} fill="none" strokeLinecap="round" />
      <g transform="translate(216 52) rotate(38)">
        <rect x={-17} y={-96} width={34} height={110} rx={15} fill="#8a93ad" stroke={INK} strokeWidth={6} />
        <rect x={-17} y={-96} width={34} height={30} rx={13} fill="#c8402e" stroke={INK} strokeWidth={5} />
      </g>
      {/* click arcs */}
      <g fill="none" stroke="#b8ffb0" strokeWidth={7} strokeLinecap="round">
        {[0, 1].map((i) => { const t = ((f / 18 + i / 2) % 1); return (
          <path key={i} d={`M ${196 + t * 44},${-128 - t * 30} q 30,34 8,72`} opacity={1 - t} />); })}
      </g>
    </g>
  );
};

// glowing flask
const Flask: React.FC<{ x: number; y: number; s?: number; f: number; color?: string; label?: string }> =
  ({ x, y, s = 1, f, color = "#9dff8f", label }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={0} cy={-90} r={190} fill="url(#radGlow)" opacity={0.8 + 0.2 * Math.sin(f / 12)} />
    <path d="M-26,-300 L26,-300 L26,-190 Q110,-120 104,-30 Q98,14 0,14 Q-98,14 -104,-30 Q-110,-120 -26,-190 Z"
      fill="#cfe4ea" opacity={0.55} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-92,-66 Q0,-96 92,-66 Q98,10 0,12 Q-98,10 -92,-66 Z" fill={color} opacity={0.85} />
    <g fill="#eaffea">{Array.from({ length: 9 }, (_, i) => {
      const t = ((f / (46 + i * 7) + hsh(i * 3)) % 1);
      return <circle key={i} cx={(hsh(i * 9) - 0.5) * 130} cy={-14 - t * 66} r={4 + hsh(i) * 6} opacity={1 - t} />; })}</g>
    <rect x={-34} y={-316} width={68} height={24} rx={8} fill="#8a93ad" stroke={INK} strokeWidth={5} />
    {label && <g><rect x={-52} y={-58} width={104} height={52} rx={8} fill="#f2ecd8" stroke={INK} strokeWidth={4} />
      <text x={0} y={-20} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={40} fill={INK}>{label}</text></g>}
  </g>
);

const Curie: React.FC<{ f: number; x: number; s?: number; mood?: any; walk?: number; facing?: 1 | -1;
  armL?: number; armR?: number; elbowL?: number; elbowR?: number; look?: [number, number]; headTilt?: number;
  ground?: number; opacity?: number; hairColor?: string; holdR?: React.ReactNode }> =
  ({ f, x, s = 1.8, mood = "neutral", walk, facing = 1, armL, armR, elbowL, elbowR, look = [0, 0],
     headTilt = 0, ground = G, opacity = 1, hairColor = "#3a2c22", holdR }) => (
    <g opacity={opacity}>
      <Figure x={x} y={ground} s={s} facing={facing} coat="#33355e" coatDark="#232442" hair="bun" hairColor={hairColor}
        scarf="#e6dcc0" mood={mood} look={look} blink={blinkAt(f, 4)} walk={walk}
        armL={armL} armR={armR} elbowL={elbowL} elbowR={elbowR} headTilt={headTilt} holdR={holdR} />
      {/* long skirt over the legs (era dress) */}
      <path d={`M ${x - 56 * s},${ground - 168 * s} L ${x + 56 * s},${ground - 168 * s} L ${x + 96 * s},${ground - 6} Q ${x},${ground + 10} ${x - 96 * s},${ground - 6} Z`}
        fill="#2a2c4e" stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={walk ? 0.92 : 1} />
      <path d={`M ${x - 30 * s},${ground - 160 * s} L ${x - 52 * s},${ground - 14} M ${x + 30 * s},${ground - 160 * s} L ${x + 52 * s},${ground - 14}`}
        stroke="#1c1e38" strokeWidth={4.5} opacity={0.8} />
    </g>
  );

// Curie lab at night: window moon, bench, shelves of flasks
const LabNight: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={VW} height={VH} fill="url(#labNight6)" />
    <rect x={700} y={190} width={300} height={470} fill="#101a33" stroke="#39445e" strokeWidth={10} />
    <circle cx={900} cy={320} r={50} fill="#eef1f8" /><circle cx={900} cy={320} r={118} fill="url(#glow6)" opacity={0.45} />
    {Array.from({ length: 20 }, (_, i) => <circle key={i} cx={724 + hsh(i) * 252} cy={220 + hsh(i * 3) * 400} r={2.4} fill="#dfe6ff" opacity={0.8} />)}
    <path d="M850,190 L850,660 M700,425 L1000,425" stroke="#39445e" strokeWidth={8} />
    {/* shelf of bottles */}
    <rect x={36} y={560} width={430} height={18} fill="#3a2c1e" stroke={INK} strokeWidth={5} />
    {[80, 165, 250, 335, 405].map((x, i) => (
      <g key={x}><rect x={x} y={560 - 92 - (i % 2) * 30} width={48} height={92 + (i % 2) * 30} rx={9}
        fill={["#7fb069", "#9dff8f", "#6aa8c8", "#e0a458", "#8fe8d8"][i]} opacity={0.8} stroke={INK} strokeWidth={4} />
        <rect x={x + 13} y={560 - 112 - (i % 2) * 30} width={22} height={22} fill="#39415f" stroke={INK} strokeWidth={3} /></g>))}
    {/* chalkboard with formulas */}
    <rect x={60} y={220} width={470} height={270} fill="#22392e" stroke="#4a3a28" strokeWidth={12} />
    <g fontFamily="Georgia, serif" fontStyle="italic" fill="#dce8dc" opacity={0.9}>
      <text x={100} y={300} fontSize={54}>Ra → Rn + α</text>
      <text x={100} y={380} fontSize={48}>Po · 1898</text>
      <text x={100} y={452} fontSize={44}>t½ = 1 600 ans</text>
    </g>
    <rect y={G} width={VW} height={VH - G} fill="#1a2138" />
    <rect y={G} width={VW} height={24} fill="#26304e" />
    <Dust f={f} c="#cfd8ff" />
  </g>
);

const Bench: React.FC<{ y?: number }> = ({ y = G - 300 }) => (
  <g>
    <rect x={90} y={y} width={900} height={36} fill="#4a3a28" stroke={INK} strokeWidth={6} />
    <rect x={140} y={y + 36} width={30} height={G - y - 36} fill="#3a2c1e" />
    <rect x={910} y={y + 36} width={30} height={G - y - 36} fill="#3a2c1e" />
    <rect x={140} y={y + 150} width={800} height={20} fill="#3a2c1e" opacity={0.7} />
  </g>
);

const Medal: React.FC<{ x: number; y: number; s?: number; label: string; f: number; popAt: number }> =
  ({ x, y, s = 1, label, f, popAt }) => {
    const k = pop(f, popAt, 14); if (k <= 0) return null;
    const sway = Math.sin((f - popAt) / 16) * 4;
    return (
      <g transform={`translate(${x} ${y}) rotate(${sway}) scale(${s * k})`}>
        <circle r={170} fill="url(#glow6)" opacity={0.8} />
        <path d="M-52,-240 L0,-96 L52,-240 L96,-240 L34,-70 L-34,-70 L-96,-240 Z" fill="#2e5c8a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d="M-20,-240 L0,-120 L20,-240" stroke="#e8c98a" strokeWidth={12} fill="none" />
        <circle cy={30} r={118} fill="#e8b93e" stroke={INK} strokeWidth={9} />
        <circle cy={30} r={92} fill="none" stroke="#b8871e" strokeWidth={6} />
        <path d="M0,-38 L17,8 L64,8 L27,36 L40,82 L0,54 L-40,82 L-27,36 L-64,8 L-17,8 Z" fill="#fff0bc" stroke="#b8871e" strokeWidth={5} strokeLinejoin="round" />
        <text y={212} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={54} fill="#ffe9b0" stroke={INK} strokeWidth={5} paintOrder="stroke">{label}</text>
      </g>
    );
  };

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  const fadeIn = ramp(f, 0, 10);
  const fadeOut = 1 - ramp(f, FILM_FRAMES - 18, FILM_FRAMES - 2);
  const B = [0, 137, 258, 378, 477, 572, 685, 799, 919, 1020, 1132, 1249, 1350, 1513, 1639, FILM_FRAMES];
  const shot = (i: number, render: (sf: number) => React.ReactNode, z1 = 1.06, fx = 540, fy = 1000): ShotDef =>
    ({ from: B[i], to: B[i + 1], z0: 1, z1, fx, fy, render: (sf) => render(sf) });

  const shots: ShotDef[] = [
    // 1 hook: notebook on archive desk, Geiger clicking, desk lamp, camera near-still
    shot(0, (sf) => (
      <g><Archive f={f} />
        <rect x={60} y={G - 230} width={960} height={40} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <rect x={110} y={G - 190} width={34} height={190} fill="#3a2c1e" /><rect x={936} y={G - 190} width={34} height={190} fill="#3a2c1e" />
        <DeskLamp x={190} y={640} aimX={520} />
        <Notebook x={465} y={G - 445} s={1.1} f={f} />
        <Geiger x={860} y={G - 215} s={0.92} f={f} />
        <RadDust f={f} x={500} y={G - 430} spread={560} />
        <BigText f={sf} popAt={62} x={500} y={380} t="RADIOAKTIF!" size={96} color="#b8ffb0" />
      </g>), 1.05, 520, 980),
    // 2 Curie intro, Po + Ra flasks pop on their words (sf ~70 / ~100)
    shot(1, (sf) => (
      <g><LabNight f={f} /><Bench />
        <Flask x={180} y={G - 300} s={0.92} f={f} label="Po" color="#8fe8d8" />
        <Flask x={905} y={G - 300} s={0.92} f={f} label="Ra" />
        <Curie f={f} x={540} s={2.0} mood="happy" look={[0, -2]} armR={58} elbowR={-42} armL={-58} elbowL={-42} />
        <BigText f={sf} popAt={34} x={540} y={330} t="MARIE CURIE" size={98} />
        <RadDust f={f} x={540} y={G - 380} spread={760} n={18} />
      </g>), 1.06),
    // 3 research without protection: bare hand stirring glowing flask, vapor
    shot(2, (sf) => (
      <g><LabNight f={f} /><Bench />
        <Flask x={700} y={G - 300} s={1.25} f={f} label="Ra" />
        {/* vapor curls */}
        <g stroke="#b8ffb0" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.65}>
          {[-40, 0, 40].map((dx, i) => (
            <path key={dx} d={`M ${700 + dx},${G - 700} q ${18 + Math.sin(f / 11 + i * 2) * 14},-70 ${Math.sin(f / 13 + i) * 30},-150`} />))}
        </g>
        <Curie f={f} x={380} s={1.95} mood="neutral" look={[10, 6]} headTilt={7}
          armR={keys(sf, [[0, 72], [30, 84], [60, 72], [90, 84]])} elbowR={-18} armL={-18}
          holdR={<path d="M10,-6 L120,-120" stroke="#c8cfdf" strokeWidth={11} strokeLinecap="round" />} />
        <BigText f={sf} popAt={70} x={430} y={360} t="TANPA PELINDUNG" size={76} color="#ffb3a0" />
        <RadDust f={f} x={640} y={G - 420} spread={520} />
      </g>), 1.06),
    // 4 dust sticking to the page (close-up, particles land on "menempel" sf ~30)
    shot(3, (sf) => (
      <g><Archive f={f} />
        <rect x={60} y={G - 230} width={960} height={40} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <DeskLamp x={170} y={600} aimX={560} />
        <Notebook x={570} y={G - 500} s={1.28} f={f} glow={0.9} />
        {/* falling dust grains */}
        <g fill="#b8ffb0">{Array.from({ length: 34 }, (_, i) => {
          const t = ((sf / 70 + hsh(i * 3)) % 1);
          return <circle key={i} cx={570 + (hsh(i * 7) - 0.5) * 760} cy={430 + t * 560}
            r={2.6 + hsh(i) * 3.4} opacity={0.25 + t * 0.7} />; })}</g>
        <BigText f={sf} popAt={26} x={570} y={350} t="DEBU RADIUM" size={88} color="#b8ffb0" />
      </g>), 1.08, 560, 950),
    // 5 radium-226 decays very slowly: atom shedding one particle
    shot(4, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#labNight6)" />
        <circle cx={540} cy={860} r={470} fill="url(#radGlow)" opacity={0.85} />
        {/* electron orbits */}
        <g fill="none" stroke="#6aa8c8" strokeWidth={6} opacity={0.85}>
          {[0, 60, 120].map((a) => (
            <ellipse key={a} cx={540} cy={860} rx={400} ry={150} transform={`rotate(${a + sf * 0.35} 540 860)`} />))}
        </g>
        {[0, 1, 2].map((i) => { const a = sf / 16 + i * 2.1; return (
          <circle key={i} cx={540 + Math.cos(a) * 400} cy={860 + Math.sin(a) * 150} r={17} fill="#bfe0f2" stroke={INK} strokeWidth={5} />); })}
        {/* nucleus cluster */}
        <g stroke={INK} strokeWidth={5}>
          {Array.from({ length: 15 }, (_, i) => {
            const a = i * 2.4, d = 26 + (i % 4) * 34;
            return <circle key={i} cx={540 + Math.cos(a) * d} cy={860 + Math.sin(a) * d * 0.92} r={36}
              fill={i % 2 ? "#c8402e" : "#8a93ad"} />; })}
        </g>
        {/* one alpha particle escaping slowly on "meluruh" (~sf 32) */}
        {sf > 30 && <g>
          <circle cx={540 + ramp(sf, 30, 95) * 430} cy={860 - ramp(sf, 30, 95) * 330} r={26} fill="#ffe98a" stroke={INK} strokeWidth={6} />
          <path d={`M ${600 + ramp(sf, 30, 95) * 300},${820 - ramp(sf, 30, 95) * 240} q 60,-40 130,-84`}
            stroke="#ffe98a" strokeWidth={7} fill="none" strokeDasharray="4 16" strokeLinecap="round" opacity={0.8} />
        </g>}
        <BigText f={sf} popAt={10} x={540} y={360} t="RADIUM-226" size={104} color="#b8ffb0" />
        <BigText f={sf} popAt={52} x={540} y={1420} t="MELURUH LAMBAT…" size={76} />
        <Dust f={f} c="#cfd8ff" />
      </g>), 1.05),
    // 6 half-life hourglass 1.600 years
    shot(5, (sf) => {
      const sand = ramp(sf, 0, 113) * 0.16; // barely moves
      return (
      <g><Archive f={f} />
        <g transform="translate(540 880)">
          <circle r={430} fill="url(#radGlow)" opacity={0.55} />
          <rect x={-270} y={-560} width={540} height={54} rx={16} fill="#4a3a28" stroke={INK} strokeWidth={8} />
          <rect x={-270} y={506} width={540} height={54} rx={16} fill="#4a3a28" stroke={INK} strokeWidth={8} />
          {[-238, 238].map((dx) => <rect key={dx} x={dx - 17} y={-506} width={34} height={1012} fill="#5d4630" stroke={INK} strokeWidth={6} />)}
          <path d="M-205,-506 L205,-506 Q205,-190 34,-26 L34,26 Q205,190 205,506 L-205,506 Q-205,190 -34,26 L-34,-26 Q-205,-190 -205,-506 Z"
            fill="#cfe4ea" opacity={0.4} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          {/* top sand (still mostly full) + thin stream + small pile below */}
          <path d={`M-188,-488 L188,-488 Q180,${-300 + sand * 260} 30,-52 L-30,-52 Q-180,${-300 + sand * 260} -188,-488 Z`} fill="#b8ffb0" opacity={0.9} />
          <rect x={-5} y={-40} width={10} height={430} fill="#b8ffb0" opacity={0.85} />
          <path d={`M-150,488 Q0,${400 - sand * 120} 150,488 Z`} fill="#b8ffb0" opacity={0.9} />
        </g>
        <BigText f={sf} popAt={66} x={540} y={300} t="1.600 TAHUN" size={118} color="#b8ffb0" />
        <RadDust f={f} x={540} y={1300} spread={600} n={16} />
      </g>); }, 1.05),
    // 7 most of the radium is still there: gauge nearly full
    shot(6, (sf) => (
      <g><Archive f={f} />
        <rect x={60} y={G - 230} width={960} height={40} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <DeskLamp x={180} y={620} aimX={480} />
        <Notebook x={470} y={G - 430} s={0.98} f={f} glow={1} />
        <RadDust f={f} x={470} y={G - 440} spread={540} n={30} />
        {/* gauge */}
        <g transform="translate(540 480)">
          <rect x={-380} y={-64} width={760} height={128} rx={64} fill="#241f33" stroke={INK} strokeWidth={8} />
          <rect x={-362} y={-46} width={724 * (0.86 + Math.sin(f / 20) * 0.01)} height={92} rx={46} fill="#8fe87f" />
          <text y={24} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={62} fill="#14240f">MASIH ADA!</text>
        </g>
      </g>), 1.06, 520, 980),
    // 8 Paris library: archivist walks right carrying the archive box, shelves parallax left
    shot(7, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#libDay)" />
        {/* tall arched windows + Eiffel silhouette */}
        {[90, 420, 750].map((x) => (
          <g key={x}>
            <path d={`M ${x},760 L ${x},330 Q ${x + 120},180 ${x + 240},330 L ${x + 240},760 Z`} fill="#dcebf2" stroke="#8a7a5e" strokeWidth={10} />
            <path d={`M ${x + 120},240 L ${x + 120},760 M ${x},500 L ${x + 240},500`} stroke="#8a7a5e" strokeWidth={7} />
          </g>))}
        <g stroke="#5d6a82" strokeWidth={13} fill="none" strokeLinecap="round" opacity={0.85}>
          <path d="M850,740 Q880,520 905,330 Q930,520 960,740 M868,610 L942,610 M884,470 L926,470 M905,330 L905,272" />
        </g>
        <circle cx={210} cy={330} r={62} fill="#fff3c4" /><circle cx={210} cy={330} r={140} fill="url(#glow6)" />
        <polygon points="210,330 40,1180 560,1180" fill="url(#cone6)" opacity={0.7} />
        {[-1,0,1,2].map((u)=>{const x=u*620-((sf*3.4)%620);return(<g key={u} opacity={0.92}>
          <rect x={x} y={790} width={300} height={710} fill="#6e5a44" stroke="#4a3a28" strokeWidth={8} />
          {[900,1080,1260].map((y)=>(<g key={y}>{Array.from({length:6},(_,i)=>(
            <rect key={i} x={x+22+i*44} y={y-128-hsh(u*9+i+y)*22} width={36} height={128+hsh(u*9+i+y)*22}
              fill={["#6e3a3a","#3a5a6e","#5a6e3a","#6e5a2e","#4a3a6e","#7a4a2e"][i]} stroke="#33291c" strokeWidth={4} />))}
            <rect x={x} y={y} width={300} height={18} fill="#4a3a28" /></g>))}
        </g>);})}
        <rect y={G} width={VW} height={VH - G} fill="#a89880" />
        <rect y={G} width={VW} height={26} fill="#bfae94" />
        {Array.from({ length: 8 }, (_, i) => { const x = i * 170 - ((sf * 3.9) % 170); return (
          <path key={i} d={`M ${x},${G + 30} L ${x - 70},${VH}`} stroke="#8a7a5e" strokeWidth={5} />); })}
        {/* archivist with gloves carrying sealed box, walking right */}
        <Figure x={keys(sf, [[0, 300], [120, 560]])} y={G} s={1.8} facing={1} coat="#2e6e5e" coatDark="#1e4d3f"
          hair="tuft" mood="neutral" look={[7, 2]} blink={blinkAt(f, 8)} walk={f * 0.3}
          armL={64} armR={64} elbowL={-46} elbowR={-46}
          holdR={<g transform="translate(18 -52) scale(0.78)">
            <rect x={-118} y={-92} width={236} height={150} fill="#8a7a5e" stroke={INK} strokeWidth={7} />
            <rect x={-118} y={-92} width={236} height={40} fill="#6e5f47" stroke={INK} strokeWidth={6} />
            <path d="M0,-92 L0,58" stroke="#c8402e" strokeWidth={14} />
            <circle cx={0} cy={-16} r={30} fill="#f2ecd8" stroke={INK} strokeWidth={5} />
            <path d="M0,-34 L0,2 M-16,-16 L16,-16" stroke="#c8402e" strokeWidth={7} strokeLinecap="round" />
          </g>} />
        <BigText f={sf} popAt={96} x={540} y={330} t="PARIS" size={130} color="#fff6df" />
        <Dust f={f} c="#ffffff" />
      </g>), 1.04),
    // 9 strict protocol: sealed box behind barrier, gloved hands, sign
    shot(8, (sf) => (
      <g><Archive f={f} />
        <rect x={150} y={330} width={780} height={126} rx={16} fill="#7a1f16" stroke={INK} strokeWidth={8} />
        <text x={540} y={416} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={74} letterSpacing={3} fill="#ffe9b0">AKSES DIBATASI</text>
        {/* sealed archive box on pedestal */}
        <rect x={340} y={G - 260} width={400} height={260} fill="#3a3348" stroke={INK} strokeWidth={7} />
        <g transform={`translate(540 ${G - 260})`}>
          <circle cy={-190} r={300} fill="url(#radGlow)" opacity={0.7} />
          <rect x={-230} y={-380} width={460} height={380} fill="#8a7a5e" stroke={INK} strokeWidth={9} />
          <rect x={-230} y={-380} width={460} height={86} fill="#6e5f47" stroke={INK} strokeWidth={7} />
          <path d="M0,-380 L0,0 M-230,-190 L230,-190" stroke="#c8402e" strokeWidth={18} />
          <rect x={-110} y={-150} width={220} height={104} fill="#f2ecd8" stroke={INK} strokeWidth={6} />
          <text y={-84} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={46} fill="#a02c1e">CURIE</text>
          <text y={-34} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={700} fontSize={34} fill={INK}>1898–1934</text>
        </g>
        {/* barrier rope */}
        {[150, 930].map((x) => (
          <g key={x}><rect x={x - 11} y={G - 330} width={22} height={330} fill="#c8871e" stroke={INK} strokeWidth={5} />
            <circle cx={x} cy={G - 348} r={24} fill="#e8b93e" stroke={INK} strokeWidth={6} />
            <ellipse cx={x} cy={G - 4} rx={62} ry={14} fill="#a86e14" stroke={INK} strokeWidth={5} /></g>))}
        <path d={`M150,${G - 330} Q540,${G - 210} 930,${G - 330}`} stroke="#c8402e" strokeWidth={20} fill="none" strokeLinecap="round" />
        <RadDust f={f} x={540} y={G - 300} spread={460} n={18} />
      </g>), 1.05),
    // 10 researchers read the scan on screen; original behind glass
    shot(9, (sf) => (
      <g><Archive f={f} />
        {/* glass case with notebook (left) */}
        <rect x={56} y={560} width={430} height={640} fill="#bfe0f2" opacity={0.16} stroke="#8a93ad" strokeWidth={9} />
        <Notebook x={271} y={960} s={0.52} f={f} glow={0.8} />
        <path d="M96,600 L240,600 L130,1160 L56,1160 Z" fill="#ffffff" opacity={0.14} />
        <rect x={56} y={1200} width={430} height={300} fill="#3a3348" stroke={INK} strokeWidth={7} />
        {/* monitor with scanned page (right) */}
        <g transform="translate(770 880)">
          <rect x={-250} y={-330} width={500} height={620} rx={22} fill="#222b40" stroke={INK} strokeWidth={9} />
          <rect x={-218} y={-298} width={436} height={520} fill="#efe5ca" />
          <g stroke="#4a4234" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85}>
            {[-230, -170, -110, -50, 10, 70, 130].map((dy) => (
              <path key={dy} d={`M-182,${dy} q52,-13 104,0 q52,11 102,-2 q44,-10 84,0`} />))}
          </g>
          <text x={-182} y={-252} fontFamily="Georgia, serif" fontStyle="italic" fontWeight={700} fontSize={52} fill="#3a4a6e">Ra</text>
          {/* scan line sweeping */}
          <rect x={-218} y={-298 + ((sf * 4.2) % 520)} width={436} height={10} fill="#8fe87f" opacity={0.85} />
          <rect x={-218} y={-298 + ((sf * 4.2) % 520) - 44} width={436} height={44} fill="#8fe87f" opacity={0.18} />
          <rect x={-36} y={290} width={72} height={110} fill="#222b40" stroke={INK} strokeWidth={6} />
          <rect x={-140} y={400} width={280} height={30} rx={12} fill="#222b40" stroke={INK} strokeWidth={6} />
        </g>
        <rect x={470} y={G - 170} width={560} height={34} fill="#4a3a28" stroke={INK} strokeWidth={6} />
        {/* researcher */}
        <Figure x={640} y={G} s={1.55} facing={1} coat="#2e5c8a" coatDark="#1e4066" hair="tuft" glasses
          mood="happy" look={[9, -2]} blink={blinkAt(f, 6)} armR={58} elbowR={-52} armL={-14} />
        <BigText f={sf} popAt={66} x={770} y={420} t="PINDAIAN" size={84} color="#bfe0f2" />
      </g>), 1.05),
    // 11 two Nobel medals, different fields
    shot(10, (sf) => (
      <g><LabNight f={f} />
        <Medal x={265} y={645} s={1.05} label="FISIKA" f={sf} popAt={64} />
        <Medal x={815} y={645} s={1.05} label="KIMIA" f={sf} popAt={88} />
        <Curie f={f} x={540} s={1.95} mood="happy" look={[0, -4]} armL={-84} armR={84} elbowL={-22} elbowR={-22} />
        <BigText f={sf} popAt={20} x={540} y={300} t="2× NOBEL" size={104} />
        <RadDust f={f} x={540} y={G - 300} spread={700} n={14} />
      </g>), 1.06),
    // 12 radiation damages her body: tired Curie, particles converging
    shot(11, (sf) => (
      <g><LabNight f={f} /><Bench />
        <Flask x={880} y={G - 300} s={1.05} f={f} label="Ra" />
        <Flask x={170} y={G - 300} s={0.8} f={f} label="Po" color="#8fe8d8" />
        <Curie f={f} x={520} s={2.0} mood="sad" look={[0, 8]} headTilt={keys(sf, [[0, 2], [60, 11]])}
          hairColor="#8a8578" armL={-8} armR={10} elbowL={-14} elbowR={-14} opacity={1 - ramp(sf, 40, 101) * 0.22} />
        {/* particles streaming toward her */}
        <g fill="#b8ffb0">{Array.from({ length: 24 }, (_, i) => {
          const t = ((sf / 64 + hsh(i * 3)) % 1);
          const sx = i % 2 ? 880 : 170, sy = G - 560;
          return <circle key={i} cx={sx + (520 - sx) * t} cy={sy + (G - 640 - sy) * t + Math.sin(t * 9 + i) * 34}
            r={3 + hsh(i) * 4} opacity={0.85 * Math.sin(t * Math.PI)} />; })}</g>
        <BigText f={sf} popAt={58} x={520} y={350} t="MERUSAK TUBUHNYA" size={78} color="#ffb3a0" />
      </g>), 1.07, 520, 980),
    // 13 died 1934: framed portrait, flowers, year
    shot(12, (sf) => (
      <g><Archive f={f} />
        <polygon points="540,300 190,1240 890,1240" fill="url(#cone6)" opacity={0.8} />
        <ellipse cx={540} cy={1240} rx={360} ry={48} fill="url(#pool6)" />
        {/* portrait frame */}
        <rect x={290} y={430} width={500} height={640} fill="#4a3a28" stroke={INK} strokeWidth={10} />
        <rect x={326} y={466} width={428} height={568} fill="#2c3550" stroke="#c8871e" strokeWidth={8} />
        <Curie f={f} x={540} s={1.28} ground={1034} mood="neutral" look={[0, 0]} hairColor="#8a8578" armL={-16} armR={16} />
        {/* black ribbon */}
        <path d="M790,430 L700,520 L748,568 L838,478 Z" fill="#14101f" opacity={0.92} />
        {/* flowers + candle on table */}
        <rect x={190} y={G - 260} width={700} height={38} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <rect x={240} y={G - 222} width={32} height={222} fill="#3a2c1e" /><rect x={808} y={G - 222} width={32} height={222} fill="#3a2c1e" />
        <g transform={`translate(330 ${G - 260})`}>
          <path d="M-52,0 L52,0 L34,-110 L-34,-110 Z" fill="#2e5c8a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[-46, 0, 46].map((dx, i) => (
            <g key={dx}><path d={`M0,-100 Q${dx},-160 ${dx},-196`} stroke="#2e6e3a" strokeWidth={8} fill="none" />
              <g fill={["#e88ab0", "#f2f0e6", "#c86a9e"][i]} stroke={INK} strokeWidth={4}>
                {[0, 1, 2, 3, 4].map((k) => { const a = k * Math.PI * 2 / 5; return (
                  <circle key={k} cx={dx + Math.cos(a) * 26} cy={-212 + Math.sin(a) * 26} r={21} />); })}
              </g><circle cx={dx} cy={-212} r={14} fill="#e8b93e" stroke={INK} strokeWidth={4} /></g>))}
        </g>
        <g transform={`translate(760 ${G - 260})`}>
          <rect x={-30} y={-150} width={60} height={150} rx={10} fill="#f2ecd8" stroke={INK} strokeWidth={6} />
          <path d={`M0,-150 q${Math.sin(f / 6) * 7},-44 0,-78 q16,34 0,78`} fill="#ffb347" stroke={INK} strokeWidth={4} />
          <circle cy={-196} r={86} fill="url(#glow6)" />
        </g>
        <BigText f={sf} popAt={58} x={540} y={356} t="1934" size={132} color="#e8e4d4" />
      </g>), 1.05),
    // 14 legacy: modern lab + atom, Curie's figure fading into light
    shot(13, (sf) => (
      <g>
        <rect width={VW} height={VH} fill="url(#labNight6)" />
        <circle cx={760} cy={640} r={380} fill="url(#radGlow)" opacity={0.7} />
        <g fill="none" stroke="#6aa8c8" strokeWidth={6} opacity={0.8}>
          {[0, 60, 120].map((a) => (
            <ellipse key={a} cx={760} cy={640} rx={300} ry={112} transform={`rotate(${a + sf * 0.5} 760 640)`} />))}
        </g>
        <g stroke={INK} strokeWidth={4}>
          {Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, d = 20 + (i % 3) * 28; return (
            <circle key={i} cx={760 + Math.cos(a) * d} cy={640 + Math.sin(a) * d * 0.92} r={29} fill={i % 2 ? "#c8402e" : "#8a93ad"} />); })}
        </g>
        <Bench />
        <Flask x={880} y={G - 300} s={0.95} f={f} label="Ra" />
        <Notebook x={300} y={G - 470} s={0.62} f={f} glow={0.85} />
        <Curie f={f} x={520} s={1.95} mood="happy" look={[6, -4]} armR={66} elbowR={-30} armL={-30}
          opacity={1 - ramp(sf, 60, 126) * 0.45} />
        <RadDust f={f} x={560} y={G - 320} spread={760} n={26} />
        <BigText f={sf} popAt={22} x={540} y={330} t="MENGUBAH SAINS" size={88} />
      </g>), 1.06),
    // 15 closing question: notebook + medals, Curie shrugs to camera
    shot(14, (sf) => (
      <g><Archive f={f} />
        <rect x={60} y={G - 230} width={960} height={40} fill="#4a3a28" stroke={INK} strokeWidth={7} />
        <DeskLamp x={180} y={620} aimX={500} />
        <Notebook x={330} y={G - 400} s={0.72} f={f} glow={0.9} />
        <Medal x={880} y={700} s={0.72} label="NOBEL" f={sf} popAt={8} />
        <Curie f={f} x={600} s={2.0} mood={sf < 50 ? "happy" : "sly"} look={[0, -2]}
          headTilt={keys(sf, [[0, 0], [55, -6], [110, 0]])}
          armL={keys(sf, [[0, -14], [55, -86], [120, -86]])} armR={keys(sf, [[0, 14], [55, 86], [120, 86]])}
          elbowL={-42} elbowR={-42} />
        <RadDust f={f} x={430} y={G - 380} spread={620} n={20} />
        <BigText f={sf} popAt={70} x={190} y={520} t="?" size={190} color="#b8ffb0" />
      </g>), 1.06, 540, 980),
  ];

  return (
    <AbsoluteFill style={{ background: "#1d1a29" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, opacity: fadeIn * fadeOut }}>
        <Shots f={f} shots={shots} />
        <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <rect width={VW} height={VH} fill="url(#vig6)" opacity={0.5} />
        </svg>
      </div>
      <Captions f={f} words={WORDS} chunks={CHUNKS} y={1360} />
    </AbsoluteFill>
  );
};
