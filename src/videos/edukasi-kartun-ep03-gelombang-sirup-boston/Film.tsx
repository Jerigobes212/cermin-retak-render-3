import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, eio, eout, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Edukasi kartun Ep03 "Gelombang Sirup Boston" (1919). Flat 2D ricksclips:
// mata besar, close-up 40-70%, outline stiker putih, subtitle bold kuning-putih,
// kamera DIAM per shot, benda dunia ter-anchor, kaki napak + bayangan kontak,
// arah lari searah hadap, dunia berlapis luas (pelabuhan, skyline, rel layang, jalan).
export const FILM_FRAMES = 2677;
const G = 1470;
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;
const MOL = "#6b3a17", MOLD = "#4a2610", MOLL = "#9a5a28";

const Sky: React.FC<{ id: string; warm?: boolean; mute?: boolean }> = ({ id, warm, mute }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={warm ? "#4a5a9d" : mute ? "#7d8aa8" : "#3f8fd2"} />
        <stop offset="55%" stopColor={warm ? "#e87a4d" : mute ? "#b8c4d8" : "#9fd8f7"} />
        <stop offset="100%" stopColor={warm ? "#ffd98a" : "#eaf6ff"} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.32" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
// satu cahaya bermotif: matahari musim dingin ter-anchor + kerucut + kolam cahaya
const Sun: React.FC<{ x?: number; y?: number; warm?: boolean }> = ({ x = 880, y = 240, warm }) => (
  <g>
    <polygon points={`${x},${y} ${x - 600},${G} ${x + 200},${G}`} fill="#fff3c4" opacity={0.14} />
    <ellipse cx={x - 200} cy={G} rx={420} ry={42} fill="#fff3c4" opacity={0.2} />
    <circle cx={x} cy={y} r={145} fill="#ffd94d" opacity={0.2} />
    <circle cx={x} cy={y} r={88} fill={warm ? "#ffb84d" : "#ffe27a"} stroke={INK} strokeWidth={7} />
    <circle cx={x - 26} cy={y - 28} r={17} fill="#fffbe0" opacity={0.9} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity={0.92}>
    <ellipse cx={0} cy={0} rx={120} ry={42} /><ellipse cx={-78} cy={14} rx={80} ry={32} /><ellipse cx={82} cy={14} rx={86} ry={34} />
  </g>
);
// skyline Boston jauh + menara gereja (ter-anchor)
const Skyline: React.FC<{ tone?: string }> = ({ tone = "#7d94b8" }) => (
  <g fill={tone} opacity={0.75}>
    {[[-20, 300, 150], [140, 210, 120], [270, 350, 140], [700, 260, 130], [840, 380, 150], [990, 240, 120]].map(([x, h, w], i) => (
      <rect key={i} x={x} y={G - 260 - h} width={w} height={h + 260} />
    ))}
    <polygon points="470,760 530,560 590,760" /><rect x={462} y={760} width={136} height={450} />
    <g fill="#eaf6ff" opacity={0.8}>
      {Array.from({ length: 36 }, (_, i) => <rect key={i} x={20 + hsh(i * 3) * 1020} y={G - 560 + hsh(i * 7) * 300} width={16} height={24} />)}
    </g>
  </g>
);
// kapal di pelabuhan (latar kanan, diam ter-anchor)
const Ship: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-260,0 L260,0 L190,86 L-190,86 Z" fill="#5b3a4a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-190} y={-64} width={300} height={64} fill="#e8e0d0" stroke={INK} strokeWidth={6} />
    <rect x={40} y={-150} width={54} height={96} fill="#3c4048" stroke={INK} strokeWidth={6} />
    <ellipse cx={67} cy={-170} rx={42} ry={20} fill="#ffffff" opacity={0.75} />
    <ellipse cx={100} cy={-205} rx={54} ry={24} fill="#ffffff" opacity={0.55} />
    <path d="M-230,-6 L-230,-240 M190,-6 L190,-210" stroke={INK} strokeWidth={9} strokeLinecap="round" />
    <path d="M-230,-240 L190,-210 M-230,-170 L190,-150" stroke={INK} strokeWidth={4} opacity={0.6} />
    <polygon points="-230,-240 -168,-222 -230,-200" fill="#e84d4d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
  </g>
);
// rel kereta layang ter-anchor; trainX opsional (kereta bergerak searah hadapnya)
const Elevated: React.FC<{ y?: number; trainX?: number; broken?: boolean }> = ({ y = 1010, trainX, broken }) => (
  <g>
    {[90, 360, 630, 900].map((x) => (
      <g key={x} stroke="#4a4a58" strokeWidth={20} strokeLinecap="round">
        <path d={`M${x},${y + 30} L${x - 34},${G - 120}`} /><path d={`M${x},${y + 30} L${x + 34},${G - 120}`} />
      </g>
    ))}
    <rect x={-20} y={y} width={1120} height={34} fill="#5b5b6e" stroke={INK} strokeWidth={6} />
    <path d={`M-20,${y - 16} L1100,${y - 16}`} stroke="#3c3c4a" strokeWidth={9} />
    {Array.from({ length: 18 }, (_, i) => <rect key={i} x={i * 62} y={y - 14} width={34} height={12} fill="#6e4a2c" />)}
    {broken && (
      <g transform={`rotate(16 760 ${y})`}>
        <rect x={700} y={y - 4} width={330} height={30} fill="#5b5b6e" stroke={INK} strokeWidth={6} />
        <path d={`M720,${y + 26} l30,90 M860,${y + 26} l-24,80`} stroke="#4a4a58" strokeWidth={16} strokeLinecap="round" />
      </g>
    )}
    {trainX !== undefined && (
      <g transform={`translate(${trainX} ${y - 22})`}>
        {[0, 1].map((c) => (
          <g key={c} transform={`translate(${c * -330} 0)`}>
            <rect x={-300} y={-168} width={312} height={140} rx={20} fill={c ? "#3f7d5a" : "#2f6d4a"} stroke="#fff" strokeWidth={14} />
            <rect x={-300} y={-168} width={312} height={140} rx={20} fill={c ? "#3f7d5a" : "#2f6d4a"} stroke={INK} strokeWidth={7} />
            {[-268, -188, -108, -28].map((wx) => <rect key={wx} x={wx} y={-142} width={58} height={66} rx={9} fill="#ffe9a8" stroke={INK} strokeWidth={6} />)}
            <circle cx={-230} cy={-8} r={27} fill="#26262e" stroke={INK} strokeWidth={6} />
            <circle cx={-70} cy={-8} r={27} fill="#26262e" stroke={INK} strokeWidth={6} />
          </g>
        ))}
        <circle cx={26} cy={-96} r={19} fill="#ffd94d" stroke={INK} strokeWidth={6} />
      </g>
    )}
  </g>
);
// rumah bata North End ter-anchor
const Houses: React.FC<{ y?: number; tilt?: number }> = ({ y = G - 110, tilt = 0 }) => (
  <g>
    {[[8, "#a8543c", 330], [330, "#8a5a7d", 400], [742, "#b87a3c", 350]].map(([x, tone, h], i) => (
      <g key={i} transform={i === 1 && tilt ? `rotate(${tilt} ${Number(x) + 160} ${y})` : undefined}>
        <rect x={Number(x)} y={y - Number(h)} width={322} height={Number(h)} fill={String(tone)} stroke={INK} strokeWidth={7} />
        <polygon points={`${Number(x) - 16},${y - Number(h)} ${Number(x) + 161},${y - Number(h) - 96} ${Number(x) + 338},${y - Number(h)}`} fill="#5b3a3a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {[0, 1].map((r) => [0, 1, 2].map((c) => (
          <rect key={`${r}-${c}`} x={Number(x) + 34 + c * 98} y={y - Number(h) + 48 + r * 128} width={58} height={84} rx={8} fill="#ffe9a8" stroke={INK} strokeWidth={6} />
        )))}
        <rect x={Number(x) + 128} y={y - 128} width={66} height={128} fill="#4a3421" stroke={INK} strokeWidth={6} />
      </g>
    ))}
  </g>
);
const Street: React.FC<{ tone?: string }> = ({ tone = "#8a8a96" }) => (
  <g>
    <rect x={0} y={G - 120} width={VW} height={VH - G + 120} fill={tone} />
    <rect x={0} y={G - 120} width={VW} height={46} fill={mix(tone, "#ffffff", 0.25)} />
    <path d={`M0,${G + 150} L1080,${G + 150}`} stroke="#f2e2c4" strokeWidth={12} strokeDasharray="70 54" />
    {Array.from({ length: 26 }, (_, i) => (
      <ellipse key={i} cx={hsh(i * 13) * 1080} cy={G + hsh(i * 7) * 330} rx={20 + hsh(i) * 36} ry={7} fill="#fff" opacity={0.35} />
    ))}
  </g>
);
// tangki raksasa 15m; painted=dicat cokelat; leak=tetesan; burst=0..1 pecah
const Tank: React.FC<{ x: number; y?: number; w?: number; h?: number; painted?: number; leak?: boolean; f: number; burst?: number; level?: boolean; groan?: boolean }> =
  ({ x, y = G - 90, w = 640, h = 900, painted = 0, leak, f, burst = 0, level, groan }) => {
    const steel = mix("#7d8a96", "#7a4a26", painted);
    const shake = groan ? Math.sin(f * 1.7) * 3 : 0;
    const split = burst * 190;
    return (
      <g transform={`translate(${x + shake} ${y})`}>
        <ellipse cx={0} cy={16} rx={w * 0.58} ry={30} fill="#000" opacity={0.22} />
        {/* badan kiri/kanan (terbelah saat burst) */}
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * split} ${burst * 26}) rotate(${side * burst * 9} ${side * w * 0.3} 0)`}>
            <path d={`M ${side < 0 ? -w / 2 : 0},0 L ${side < 0 ? -w / 2 : 0},${-h} Q ${side * w * 0.28},${-h - 66} ${side < 0 ? 0 : w / 2},${-h} L ${side < 0 ? 0 : w / 2},0 Z`}
              fill={steel} stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
            <path d={`M ${side < 0 ? -w / 2 : 0},0 L ${side < 0 ? -w / 2 : 0},${-h} Q ${side * w * 0.28},${-h - 66} ${side < 0 ? 0 : w / 2},${-h} L ${side < 0 ? 0 : w / 2},0 Z`}
              fill={steel} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          </g>
        ))}
        {burst < 0.1 && (
          <g>
            {[-0.66, -0.44, -0.22].map((t) => <path key={t} d={`M ${-w / 2},${h * t} L ${w / 2},${h * t}`} stroke={mix(steel, "#000000", 0.35)} strokeWidth={9} />)}
            {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={-w / 2 + 26 + (i % 11) * (w - 52) / 10} cy={-h + 60 + Math.floor(i / 11) * (h - 140)} r={8} fill={mix(steel, "#000000", 0.4)} />)}
            <path d={`M ${w * 0.18},${-h + 40} L ${w * 0.18},-30`} stroke={mix(steel, "#000000", 0.45)} strokeWidth={14} />
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${w * 0.18 - 30},${-90 - i * (h - 180) / 8} L ${w * 0.18 + 30},${-90 - i * (h - 180) / 8}`} stroke={mix(steel, "#000000", 0.45)} strokeWidth={9} />)}
            {level && (
              <g>
                <rect x={-w * 0.38} y={-h * 0.82} width={92} height={h * 0.66} rx={20} fill="#eaf6ff" stroke={INK} strokeWidth={7} />
                <rect x={-w * 0.38 + 8} y={-h * 0.82 + 26} width={76} height={h * 0.66 - 34} rx={14} fill={MOL} />
                <ellipse cx={-w * 0.38 + 46} cy={-h * 0.82 + 30} rx={36} ry={12} fill={MOLL} />
              </g>
            )}
            {/* retak */}
            <path d={`M ${-w * 0.1},${-h * 0.62} l 44,70 l -34,58 l 52,66`} stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.75} />
            {leak && (
              <g>
                {[0, 1, 2].map((i) => {
                  const ph = mod(f * 5 + i * 90, 260);
                  return <ellipse key={i} cx={-w * 0.06 + i * 34} cy={-h * 0.34 + ph} rx={11} ry={17} fill={MOL} opacity={ph > 240 ? 0 : 0.95} />;
                })}
                <path d={`M ${-w * 0.1},${-h * 0.4} q 10,${h * 0.2} -4,${h * 0.4}`} stroke={MOL} strokeWidth={20} fill="none" strokeLinecap="round" opacity={0.85} />
                <ellipse cx={-w * 0.04} cy={8} rx={150} ry={24} fill={MOL} />
                <ellipse cx={-w * 0.1} cy={2} rx={66} ry={13} fill={MOLL} opacity={0.8} />
              </g>
            )}
            {groan && (
              <g stroke="#e87a2d" strokeWidth={11} strokeLinecap="round" fill="none">
                <path d={`M ${-w / 2 - 66},${-h * 0.72} q -42,44 0,92`} opacity={0.55 + Math.sin(f / 5) * 0.4} />
                <path d={`M ${w / 2 + 66},${-h * 0.72} q 42,44 0,92`} opacity={0.55 + Math.cos(f / 5) * 0.4} />
              </g>
            )}
          </g>
        )}
        {burst >= 0.1 && (
          <g>
            <path d={`M0,${-h * 0.9} Q ${burst * 330},${-h * 0.62} ${burst * 430},${-60} L ${-burst * 430},${-60} Q ${-burst * 330},${-h * 0.62} 0,${-h * 0.9} Z`} fill={MOL} opacity={0.96} />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = -0.9 + i * 0.36, d = burst * (330 + hsh(i) * 220);
              return <circle key={i} cx={Math.sin(a) * d} cy={-h * 0.78 + Math.abs(Math.sin(a)) * d * 0.72 - burst * 90} r={26 + hsh(i * 3) * 30} fill={i % 2 ? MOL : MOLL} />;
            })}
            <ellipse cx={0} cy={14} rx={burst * 520} ry={44} fill={MOL} />
          </g>
        )}
      </g>
    );
  };
// gelombang molase: front = posisi ujung kanan (bergerak sendiri ke kanan), tinggi h
const Wave: React.FC<{ front: number; y?: number; h?: number; f: number }> = ({ front, y = G + 60, h = 560, f }) => {
  const wob = Math.sin(f / 6) * 16;
  return (
    <g>
      <path d={`M -80,${y} L -80,${y - h * 0.52} Q ${front * 0.4},${y - h * 0.72 + wob} ${front - 190},${y - h * 0.86}
        Q ${front + 30},${y - h} ${front + 66},${y - h * 0.6} Q ${front + 96},${y - h * 0.3} ${front + 40},${y} Z`}
        fill={MOL} stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
      <path d={`M -80,${y} L -80,${y - h * 0.52} Q ${front * 0.4},${y - h * 0.72 + wob} ${front - 190},${y - h * 0.86}
        Q ${front + 30},${y - h} ${front + 66},${y - h * 0.6} Q ${front + 96},${y - h * 0.3} ${front + 40},${y} Z`}
        fill={MOL} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M ${front - 210},${y - h * 0.8} Q ${front - 30},${y - h * 0.98} ${front + 30},${y - h * 0.72} Q ${front - 60},${y - h * 0.66} ${front - 120},${y - h * 0.6}`}
        fill="none" stroke={MOLL} strokeWidth={30} strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={front - 90 - i * 130 + Math.sin(f / 7 + i * 2) * 14} cy={y - h * (0.42 + (i % 3) * 0.13)} r={24 + (i % 3) * 12} fill={MOLL} opacity={0.75} />
      ))}
      {[0, 1, 2].map((i) => {
        const ph = mod(f * 4 + i * 70, 210);
        return <ellipse key={i} cx={front + 30 + i * 44} cy={y - h * 0.5 + ph} rx={13} ry={20} fill={MOL} opacity={ph > 190 ? 0 : 0.95} />;
      })}
    </g>
  );
};
const Puddle: React.FC<{ x: number; y: number; rx: number }> = ({ x, y, rx }) => (
  <g><ellipse cx={x} cy={y} rx={rx} ry={rx * 0.16} fill={MOL} /><ellipse cx={x - rx * 0.3} cy={y - 6} rx={rx * 0.42} ry={rx * 0.08} fill={MOLL} opacity={0.8} /></g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; tone?: string }> = ({ x, y, text, sub, s = 1, tone = "#f7ead0" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-300} y={-92} width={600} height={sub ? 196 : 150} rx={26} fill={tone} stroke="#fff" strokeWidth={16} />
    <rect x={-300} y={-92} width={600} height={sub ? 196 : 150} rx={26} fill={tone} stroke={INK} strokeWidth={8} />
    <text x={0} y={sub ? -8 : 34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={text.length > 14 ? 56 : 70} fill="#3a2a18">{text}</text>
    {sub && <text x={0} y={62} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={50} fill="#8a5a28">{sub}</text>}
  </g>
);
const Car: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={0} cy={12} rx={300} ry={24} fill="#000" opacity={0.2} />
    <path d="M-290,-40 L-270,-150 L-120,-160 L-96,-268 L150,-268 L196,-160 L282,-148 L296,-40 Z" fill="#2c4a5e" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
    <path d="M-290,-40 L-270,-150 L-120,-160 L-96,-268 L150,-268 L196,-160 L282,-148 L296,-40 Z" fill="#2c4a5e" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <rect x={-76} y={-248} width={96} height={76} rx={10} fill="#bfe6f7" stroke={INK} strokeWidth={6} />
    <rect x={38} y={-248} width={96} height={76} rx={10} fill="#bfe6f7" stroke={INK} strokeWidth={6} />
    <circle cx={288} cy={-104} r={22} fill="#ffd94d" stroke={INK} strokeWidth={6} />
    {[-180, 180].map((wx) => (
      <g key={wx}><circle cx={wx} cy={-34} r={58} fill="#26262e" stroke="#fff" strokeWidth={12} /><circle cx={wx} cy={-34} r={58} fill="#26262e" stroke={INK} strokeWidth={7} /><circle cx={wx} cy={-34} r={20} fill="#c9c9d4" stroke={INK} strokeWidth={5} /></g>
    ))}
  </g>
);
const Bucket: React.FC<{ x: number; y: number; s?: number; full?: boolean }> = ({ x, y, s = 1, full }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-56,0 Q0,-86 56,0" fill="none" stroke={INK} strokeWidth={9} />
    <path d="M-62,0 L62,0 L46,104 L-46,104 Z" fill="#b84a3a" stroke="#fff" strokeWidth={13} strokeLinejoin="round" />
    <path d="M-62,0 L62,0 L46,104 L-46,104 Z" fill="#b84a3a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    {full && <ellipse cx={0} cy={4} rx={54} ry={13} fill={MOL} />}
  </g>
);
// partikel salju/debu musim dingin bergerak (atmosfer, bukan kabut)
const Snow: React.FC<{ f: number; n?: number }> = ({ f, n = 30 }) => (
  <g fill="#ffffff">
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.5 + (i % 4) * 0.18), 1180) - 50;
      const y = mod(hsh(i * 7) * 1700 + f * (0.9 + (i % 3) * 0.4), 1750);
      return <circle key={i} cx={x} cy={y} r={2.4 + (i % 3) * 1.5} opacity={0.35 + (i % 4) * 0.1} />;
    })}
  </g>
);
const Harbor: React.FC<{ f: number; id: string; warm?: boolean; mute?: boolean; houses?: boolean; rail?: boolean; ship?: boolean }> =
  ({ f, id, warm, mute, houses = true, rail = true, ship = true }) => (
    <g>
      <Sky id={id} warm={warm} mute={mute} />
      <Sun warm={warm} x={warm ? 850 : 880} y={warm ? 430 : 240} />
      <Cloud x={240} y={230} s={0.9} /><Cloud x={600} y={140} s={0.6} />
      <Skyline tone={mute ? "#8a96ac" : "#7d94b8"} />
      {ship && <Ship x={820} y={G - 300} s={0.82} />}
      <rect x={0} y={G - 240} width={VW} height={130} fill="#4d9dc9" opacity={0.85} />
      <path d={`M0,${G - 210} Q 270,${G - 238} 540,${G - 210} T 1080,${G - 210}`} stroke="#bfe6f7" strokeWidth={9} fill="none" opacity={0.8} />
      {houses && <Houses />}
      <Street tone={mute ? "#7d7d8a" : "#8a8a96"} />
      {rail && <Elevated />}
    </g>
  );

const WORKER = { shirt: "#3f6d8e", pants: "#4a3b2c", hat: "slouch" as const };
const RESIDENT = { shirt: "#b84a3a", pants: "#3a3a52", hat: "none" as const };
const BOSS = { shirt: "#3a3a52", pants: "#26262e", hat: "none" as const };
const KID = { shirt: "#e8b83d", pants: "#4d7fa8", hat: "none" as const };
const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});

const shots: ShotDef[] = [
  // 1 hook: gelombang cokelat mengejar, warga lari searah hadap (kanan)
  shot(0, (f) => {
    const front = lerp(180, 560, eout(ramp(f, 0, 110)));
    const runX = lerp(620, 830, ramp(f, 0, 115));
    return (
      <g>
        <Harbor f={f} id="s1" rail={false} />
        <Wave front={front} h={640} f={f} />
        <Human x={runX} y={G + 96} s={1.02} {...RESIDENT} mood="surprised" blink={blinkAt(f, 1)} look={[10, 0]} walk={f / 2.6} sweat={0.9} />
        <g transform="translate(330 250)"><Sign x={0} y={0} text="Boston, 1919" s={0.8} /></g>
        <g transform={`translate(700 470) scale(${pop(f, 40)})`}><Sign x={0} y={0} text="56 km/jam!" s={0.92} /></g>
        <Snow f={f} /><Vig id="s1" />
      </g>
    );
  }),
  // 2 Boston 1919, warga dengar gemuruh, menoleh ke tangki
  shot(1, (f) => (
    <g>
      <Harbor f={f} id="s2" />
      <Tank x={880} w={330} h={560} f={f} groan={f > 60} />
      <Human x={330} y={G + 70} s={1.0} {...RESIDENT} mood={f > 55 ? "surprised" : "neutral"} blink={blinkAt(f, 2)} look={[10, -6]} armR={120} elbowR={-88} />
      <Human x={620} y={G + 44} s={0.82} {...WORKER} mood="worried" blink={blinkAt(f, 5)} look={[10, -8]} moustache />
      <g transform={`translate(430 320) scale(${pop(f, 18)})`}><Sign x={0} y={0} text="BOSTON" sub="15 Januari 1919" /></g>
      <Snow f={f} /><Vig id="s2" />
    </g>
  )),
  // 3 dikira kereta layang lewat
  shot(2, (f) => {
    const trainX = lerp(-420, 1420, ramp(f, 0, 92));
    return (
      <g>
        <Harbor f={f} id="s3" rail={false} />
        <Elevated trainX={trainX} />
        <Human x={400} y={G + 72} s={1.0} {...RESIDENT} mood="neutral" blink={blinkAt(f, 3)} look={[8, -10]} armR={152} elbowR={-10} />
        <Human x={720} y={G + 52} s={0.86} {...WORKER} mood="neutral" blink={blinkAt(f, 7)} look={[6, -10]} moustache />
        <Snow f={f} /><Vig id="s3" />
      </g>
    );
  }),
  // 4 tangki 15m pecah (impact shake + dip hanya di beat "pecah" f~106)
  shot(3, (f) => {
    const burst = eout(ramp(f, 104, 132));
    const shake = f >= 104 && f < 114 ? Math.sin(f * 2.6) * 12 : 0;
    const dip = f >= 104 && f < 106 ? 0.55 : 0;
    return (
      <g transform={`translate(${shake} 0)`}>
        <Harbor f={f} id="s4" houses={false} rail={false} />
        <Tank x={540} w={700} h={980} f={f} burst={burst} groan={f > 40 && f < 104} />
        <Human x={150} y={G + 92} s={0.8} {...WORKER} mood="surprised" blink={blinkAt(f, 4)} look={[10, -8]} armL={-120} elbowL={-30} armR={120} elbowR={-30} sweat={0.9} />
        <g transform={`translate(540 250) scale(${pop(f, 30)})`}><Sign x={0} y={0} text="15 METER" s={0.86} /></g>
        <Snow f={f} /><Vig id="s4" />
        {dip > 0 && <rect width={VW} height={VH} fill="#000" opacity={dip} />}
      </g>
    );
  }),
  // 5 isi 2,3 juta galon molase (level window)
  shot(4, (f) => (
    <g>
      <Harbor f={f} id="s5" houses={false} rail={false} />
      <Tank x={430} w={620} h={920} f={f} level />
      <Human x={880} y={G + 76} s={0.94} {...WORKER} mood="determined" blink={blinkAt(f, 6)} look={[-10, -6]} armL={-118} elbowL={-16} moustache />
      <g transform={`translate(700 300) scale(${pop(f, 46)})`}><Sign x={0} y={0} text="2,3 JUTA GALON" sub="molase kental" s={0.94} /></g>
      <Puddle x={430} y={G + 6} rx={300} />
      <Snow f={f} /><Vig id="s5" />
    </g>
  )),
  // 6 dibangun buru-buru 1915, crane + pekerja memalu
  shot(5, (f) => (
    <g>
      <Harbor f={f} id="s6" houses={false} rail={false} />
      <Tank x={620} w={600} h={700} f={f} />
      <g stroke="#4a4a58" strokeWidth={20} strokeLinecap="round">
        <path d={`M150,${G - 80} L150,330 M150,330 L700,330`} fill="none" />
        <path d={`M150,430 L330,330 M700,330 L700,470`} fill="none" strokeWidth={10} />
      </g>
      <rect x={640} y={452} width={120} height={70} rx={10} fill="#7d8a96" stroke={INK} strokeWidth={7} />
      <Human x={300} y={G + 80} s={0.96} {...WORKER} mood="determined" blink={blinkAt(f, 8)} look={[10, 0]}
        armR={96 + Math.sin(f / 4) * 34} elbowR={-52} moustache sweat={0.8} />
      <Human x={910} y={G + 56} s={0.8} facing={-1} {...WORKER} mood="worried" blink={blinkAt(f, 10)} look={[-8, -6]} />
      <g transform={`translate(360 250) scale(${pop(f, 62)})`}><Sign x={0} y={0} text="1915" sub="kebutuhan perang" s={0.9} /></g>
      <Snow f={f} /><Vig id="s6" />
    </g>
  )),
  // 7 bocor + bunyi menggeram sejak awal
  shot(6, (f) => (
    <g>
      <Harbor f={f} id="s7" houses={false} rail={false} />
      <Tank x={560} w={660} h={940} f={f} leak groan={f > 66} />
      <Human x={180} y={G + 84} s={0.92} {...RESIDENT} mood="worried" blink={blinkAt(f, 9)} look={[10, -4]} armR={64} elbowR={-70} sweat={0.85} />
      <g transform={`translate(820 300) scale(${pop(f, 78)})`}><Sign x={0} y={0} text="BOCOR!" s={0.8} tone="#ffd9c4" /></g>
      <Snow f={f} /><Vig id="s7" />
    </g>
  )),
  // 8 anak-anak kumpulkan rembesan dengan ember
  shot(7, (f) => (
    <g>
      <Harbor f={f} id="s8" houses={false} rail={false} />
      <Tank x={700} w={600} h={900} f={f} leak />
      <Human x={330} y={G + 92} s={0.56} {...KID} mood="happy" blink={blinkAt(f, 11)} look={[10, 4]} armR={20} elbowR={-12} armL={-26} />
      <Bucket x={412} y={G - 64} s={0.92} full />
      <Human x={150} y={G + 70} s={0.5} {...KID} shirt="#7dd87d" mood="happy" blink={blinkAt(f, 13)} look={[10, 6]} armR={86} elbowR={-30} />
      <Bucket x={560} y={G + 40} s={1.0} full />
      <Puddle x={620} y={G + 30} rx={240} />
      <Snow f={f} /><Vig id="s8" />
    </g>
  )),
  // 9 warga mengeluh, perusahaan mengecat tangki cokelat (roller di tangan pekerja di perancah)
  shot(8, (f) => {
    const painted = ramp(f, 20, 104);
    return (
      <g>
        <Harbor f={f} id="s9" houses={false} rail={false} />
        <Tank x={680} w={620} h={920} f={f} painted={painted} leak />
        <g stroke="#6e4a2c" strokeWidth={16} strokeLinecap="round">
          <path d={`M250,${G - 60} L250,${G - 560} M470,${G - 60} L470,${G - 560} M220,${G - 560} L500,${G - 560}`} fill="none" />
        </g>
        <Human x={360} y={G - 552} s={0.72} {...WORKER} mood="neutral" blink={blinkAt(f, 12)} look={[10, 0]}
          armR={118 + Math.sin(f / 5) * 16} elbowR={-8} moustache />
        <Human x={150} y={G + 88} s={0.9} {...RESIDENT} mood="determined" blink={blinkAt(f, 14)} look={[10, -8]} armR={132} elbowR={-12} />
        <Bucket x={520} y={G + 52} s={1.0} full />
        <Snow f={f} /><Vig id="s9" />
      </g>
    );
  }),
  // 10 bukan diperbaiki, cuma disamarkan (bocor tetap menetes)
  shot(9, (f) => (
    <g>
      <Harbor f={f} id="s10" houses={false} rail={false} />
      <Tank x={540} w={680} h={960} f={f} painted={1} leak />
      <Human x={170} y={G + 92} s={0.92} {...BOSS} mood="smug" blink={blinkAt(f, 15)} look={[10, 0]} armR={128 + Math.sin(f / 4.5) * 26} elbowR={-18} moustache />
      <g transform={`translate(650 270) scale(${pop(f, 44)})`}><Sign x={0} y={0} text="CUMA DISAMARKAN" s={0.94} tone="#ffd9c4" /></g>
      <g transform={`translate(240 640) scale(${pop(f, 16)})`}><Sign x={0} y={0} text={'"Cat saja."'} s={0.66} /></g>
      <Snow f={f} /><Vig id="s10" />
    </g>
  )),
  // 11 gelombang menerjang North End, warga lari ke kanan
  shot(10, (f) => {
    const front = lerp(120, 620, eout(ramp(f, 6, 128)));
    return (
      <g>
        <Harbor f={f} id="s11" rail={false} />
        <Wave front={front} h={600} f={f} />
        <Human x={lerp(760, 940, ramp(f, 0, 130))} y={G + 96} s={0.98} {...RESIDENT} mood="surprised" blink={blinkAt(f, 16)} look={[10, 0]} walk={f / 2.7} sweat={0.9} />
        <Human x={lerp(640, 800, ramp(f, 0, 130))} y={G + 58} s={0.78} {...WORKER} mood="worried" blink={blinkAt(f, 18)} look={[10, 0]} walk={f / 2.9 + 2} moustache />
        <Snow f={f} /><Vig id="s11" />
      </g>
    );
  }),
  // 12 bangunan roboh, mobil terseret, rel layang rusak
  shot(11, (f) => {
    const tilt = lerp(0, 13, eio(ramp(f, 26, 96)));
    const carX = lerp(300, 560, eio(ramp(f, 10, 110)));
    return (
      <g>
        <Harbor f={f} id="s12" houses={false} rail={false} />
        <Houses tilt={tilt} />
        <Elevated broken />
        <Puddle x={540} y={G + 96} rx={560} />
        <Wave front={360} h={330} f={f} />
        <Car x={carX} y={G + 66} rot={-9} s={0.92} />
        <Snow f={f} /><Vig id="s12" />
      </g>
    );
  }),
  // 13 molase mendingin makin kental, sepatu terjebak seperti lem
  shot(12, (f) => (
    <g>
      <Harbor f={f} id="s13" rail={false} />
      <Puddle x={540} y={G + 110} rx={620} />
      <g stroke={MOL} strokeWidth={17} strokeLinecap="round" fill="none">
        <path d={`M470,${G + 70} q -16,-90 8,-150 M610,${G + 76} q 20,-84 -6,-142`} opacity={0.9} />
      </g>
      <Human x={540} y={G + 108} s={1.02} {...WORKER} mood="worried" blink={blinkAt(f, 17)} look={[0, 12]}
        armL={-122} elbowL={-36} armR={122} elbowR={-36} bob={Math.sin(f / 7) * 7} moustache sweat={0.9} />
      <g transform={`translate(540 320) scale(${pop(f, 62)})`}><Sign x={0} y={0} text="MAKIN KENTAL" sub="seperti lem" s={0.94} /></g>
      <Snow f={f} n={44} /><Vig id="s13" />
    </g>
  )),
  // 14 korban: hormat, tanpa grafis — papan angka + warga menunduk + lilin
  shot(13, (f) => (
    <g>
      <Harbor f={f} id="s14" mute rail={false} ship={false} />
      <g transform={`translate(540 430) scale(${pop(f, 20)})`}>
        <Sign x={0} y={0} text="21 meninggal" sub="±150 luka-luka" s={1.06} tone="#f2e8dc" />
      </g>
      <Human x={330} y={G + 84} s={0.96} {...RESIDENT} mood="sad" blink={blinkAt(f, 19)} look={[0, 12]} armL={-30} armR={30} elbowL={-24} elbowR={-24} bob={4} />
      <Human x={740} y={G + 84} s={0.96} {...WORKER} mood="sad" blink={blinkAt(f, 21)} look={[0, 12]} armL={-30} armR={30} elbowL={-24} elbowR={-24} bob={4} moustache />
      {[470, 540, 610].map((x, i) => (
        <g key={x} transform={`translate(${x} ${G + 96})`}>
          <rect x={-17} y={-74} width={34} height={74} rx={8} fill="#f7ead0" stroke={INK} strokeWidth={5} />
          <ellipse cx={0} cy={-96 + Math.sin(f / 5 + i * 2) * 4} rx={14} ry={24} fill="#ffb84d" stroke="#e87a2d" strokeWidth={5} />
          <circle cx={0} cy={-96} r={40} fill="#ffd94d" opacity={0.22} />
        </g>
      ))}
      <Snow f={f} n={18} /><Vig id="s14" />
    </g>
  )),
  // 15 perusahaan salahkan bom, pengadilan: tangki tidak layak (palu hakim)
  shot(14, (f) => (
    <g>
      <Sky id="s15" /><Sun />
      <rect x={0} y={G - 120} width={VW} height={VH - G + 120} fill="#c9b896" />
      {[120, 360, 720, 960].map((x) => (
        <g key={x}><rect x={x - 46} y={430} width={92} height={G - 550} fill="#e8e0d0" stroke={INK} strokeWidth={7} />
          <rect x={x - 62} y={398} width={124} height={38} fill="#d8cbb2" stroke={INK} strokeWidth={6} /></g>
      ))}
      <polygon points="40,400 540,190 1040,400" fill="#e8e0d0" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <Human x={300} y={G + 80} s={0.94} {...BOSS} mood={f > 78 ? "worried" : "smug"} blink={blinkAt(f, 20)} look={[10, 0]} armR={104} elbowR={-84} moustache sweat={f > 78 ? 0.9 : 0} />
      <Human x={790} y={G + 80} s={0.94} facing={-1} {...RESIDENT} mood="determined" blink={blinkAt(f, 22)} look={[-10, 0]} armL={-118} elbowL={-14} />
      <g transform={`translate(545 620) rotate(${f > 66 && f < 84 ? -24 + Math.sin((f - 66) / 3) * 18 : 0}) scale(${pop(f, 66)})`}>
        <rect x={-16} y={-10} width={32} height={150} rx={14} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
        <rect x={-84} y={-72} width={168} height={72} rx={20} fill="#8a5a38" stroke="#fff" strokeWidth={13} />
        <rect x={-84} y={-72} width={168} height={72} rx={20} fill="#8a5a38" stroke={INK} strokeWidth={7} />
      </g>
      <g transform={`translate(540 1080) scale(${pop(f, 84)})`}><Sign x={0} y={0} text="TANGKI TIDAK LAYAK" s={0.9} tone="#ffd9c4" /></g>
      <Snow f={f} n={14} /><Vig id="s15" />
    </g>
  )),
  // 16 bertahun kemudian, hari panas masih bau molase
  shot(15, (f) => (
    <g>
      <Harbor f={f} id="s16" warm rail={false} />
      <Puddle x={540} y={G + 96} rx={430} />
      {[360, 540, 720].map((x, i) => (
        <path key={x} d={`M${x},${G + 40} q ${Math.sin(f / 9 + i * 2) * 34},-110 0,-210 q ${Math.cos(f / 9 + i) * 30},-96 6,-180`}
          stroke={MOLL} strokeWidth={15} fill="none" strokeLinecap="round" opacity={0.65} />
      ))}
      <Human x={540} y={G + 96} s={1.0} {...RESIDENT} mood="surprised" blink={blinkAt(f, 23)} look={[0, 10]} armR={86} elbowR={-96} sweat={0.85} />
      <g transform={`translate(540 300) scale(${pop(f, 92)})`}><Sign x={0} y={0} text="MASIH BAU MOLASE" s={0.94} /></g>
      <Vig id="s16" />
    </g>
  )),
  // 17 penutup senja: jalan tenang + pesan keselamatan
  shot(16, (f) => (
    <g>
      <Harbor f={f} id="s17" warm rail={false} />
      <Tank x={880} w={300} h={500} f={f} painted={1} />
      <Human x={360} y={G + 88} s={0.98} {...RESIDENT} mood="determined" blink={blinkAt(f, 24)} look={[8, 0]} armR={104} elbowR={-24} />
      <Human x={640} y={G + 92} s={0.56} {...KID} mood="happy" blink={blinkAt(f, 26)} look={[-8, 0]} armL={-110} elbowL={-26} />
      <g transform={`translate(470 320) scale(${pop(f, 96)})`}><Sign x={0} y={0} text="UTAMAKAN" sub="KESELAMATAN" s={0.98} /></g>
      <Snow f={f} n={16} /><Vig id="s17" />
    </g>
  )),
  // 18 penutup debat: lalai vs zamannya
  shot(17, (f) => (
    <g>
      <Harbor f={f} id="s18" warm rail={false} />
      <Tank x={540} w={420} h={620} f={f} painted={1} />
      <Human x={270} y={G + 92} s={1.0} {...RESIDENT} mood="determined" blink={blinkAt(f, 27)} look={[10, 0]} armR={118} elbowR={-20} />
      <Human x={820} y={G + 92} s={1.0} facing={-1} {...BOSS} mood="smug" blink={blinkAt(f, 29)} look={[-10, 0]} armL={-118} elbowL={-20} moustache />
      <g transform={`translate(270 560) scale(${pop(f, 30)})`}><Sign x={0} y={0} text="LALAI?" s={0.62} tone="#ffd9c4" /></g>
      <g transform={`translate(820 560) scale(${pop(f, 62)})`}><Sign x={0} y={0} text="ZAMANNYA?" s={0.62} /></g>
      <g transform={`translate(540 300) scale(${pop(f, 108)})`}><Sign x={0} y={0} text="KAMU TIM MANA?" s={0.96} /></g>
      <Snow f={f} n={14} /><Vig id="s18" />
    </g>
  )),
];
// cut punch-in ±2,5 dtk di shot panjang (cut, bukan gerak kamera; kamera tetap diam per sub-shot)
[1, 4, 5, 14, 15].forEach((i) => {
  const orig = shots[i].render;
  shots[i] = { ...shots[i], render: (f, p) => (
    <g transform={f > 76 ? "translate(-65 -115) scale(1.12)" : undefined}>{orig(f, p)}</g>
  ) };
});

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#9fd8f7" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
// fix syntax papan Cat saja (amandemen beat diremehkan)
