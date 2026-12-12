import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Human, Shots, ShotDef, Captions, blinkAt, ramp, pop, clamp01, lerp, eio, eout, mix, VW, VH, INK } from "./kit";
import { WORDS, CHUNKS, CUES } from "./words";

// Ep 02 edukasi kartun ricksclips: "Banjir Bir London" (1814).
// Visual saja (audio premix voice/voice.mp3 di-mux farm). Kamera DIAM per shot,
// benda dunia (tong lain, tiang lampu, papan, bangunan, matahari) ter-anchor diam,
// kaki napak + bayangan kontak, arah lari searah hadap, dunia luas berlapis.
export const FILM_FRAMES = 2710;
const G = 1470; // garis tanah
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a: number, n: number) => ((a % n) + n) % n;
const BEER = "#4a2408", BEER2 = "#6e3a12", FOAM = "#e8c98a";

// ---------- langit sore London + vignette ----------
const Sky: React.FC<{ id: string; dusk?: boolean }> = ({ id, dusk }) => (
  <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={dusk ? "#3d3a6e" : "#5a6ea8"} />
        <stop offset="52%" stopColor={dusk ? "#c65a3d" : "#e88a4d"} />
        <stop offset="100%" stopColor={dusk ? "#f2a65a" : "#ffd98a"} />
      </linearGradient>
      <radialGradient id={id + "v"} cx="50%" cy="42%" r="78%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.36" />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#${id})`} />
  </g>
);
const Vig: React.FC<{ id: string }> = ({ id }) => <rect width={VW} height={VH} fill={`url(#${id}v)`} pointerEvents="none" />;
// satu cahaya bermotif: matahari sore rendah ter-anchor + kerucut + kolam cahaya
const Sun: React.FC<{ x?: number; y?: number }> = ({ x = 150, y = 560 }) => (
  <g>
    <polygon points={`${x},${y} ${x + 80},${G} ${x + 760},${G}`} fill="#ffe9a8" opacity={0.12} />
    <ellipse cx={x + 420} cy={G} rx={420} ry={40} fill="#ffe9a8" opacity={0.18} />
    <circle cx={x} cy={y} r={140} fill="#ffb84d" opacity={0.22} />
    <circle cx={x} cy={y} r={84} fill="#ffab3d" stroke={INK} strokeWidth={7} />
    <circle cx={x - 24} cy={y - 26} r={16} fill="#ffe9b0" opacity={0.9} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#f7d9c4" opacity={0.9}>
    <ellipse cx={0} cy={0} rx={130} ry={42} /><ellipse cx={-84} cy={14} rx={84} ry={32} /><ellipse cx={88} cy={14} rx={90} ry={34} />
  </g>
);
const Dust: React.FC<{ f: number; n?: number }> = ({ f, n = 24 }) => (
  <g fill="#ffe9c4">
    {Array.from({ length: n }, (_, i) => {
      const x = mod(hsh(i * 3 + 1) * 1180 + f * (0.6 + (i % 4) * 0.2), 1180) - 50;
      const y = 260 + mod(hsh(i * 7) * 1180 + Math.sin(f / 34 + i) * 24, 1180);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3) * 1.4} opacity={0.15 + (i % 4) * 0.07} />;
    })}
  </g>
);

// ---------- rumah petak bata London (ter-anchor) ----------
const House: React.FC<{ x: number; y?: number; w?: number; h?: number; tone?: string; roof?: string; lit?: boolean; broken?: number }> =
  ({ x, y = G, w = 300, h = 560, tone = "#a85a44", roof = "#4a3a52", lit = true, broken = 0 }) => (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={tone} stroke={INK} strokeWidth={7} />
      <g stroke="#000" strokeWidth={4} opacity={0.14}>
        {Array.from({ length: Math.floor(h / 64) }, (_, i) => <path key={i} d={`M ${-w / 2},${-h + 64 * (i + 1)} L ${w / 2},${-h + 64 * (i + 1)}`} />)}
      </g>
      <polygon points={`${-w / 2 - 26},${-h} 0,${-h - 150} ${w / 2 + 26},${-h}`} fill={roof} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <rect x={w / 2 - 84} y={-h - 190} width={52} height={110} fill={mix(tone, "#000000", 0.18)} stroke={INK} strokeWidth={6} />
      {[-0.28, 0.28].map((fx, ci) => [-0.78, -0.48].map((fy, ri) => (
        <g key={ci + "-" + ri}>
          <rect x={fx * w - 42} y={fy * h - 56} width={84} height={112} fill={lit ? "#ffd94d" : "#3a4666"} stroke={INK} strokeWidth={6} />
          <path d={`M ${fx * w},${fy * h - 56} L ${fx * w},${fy * h + 56} M ${fx * w - 42},${fy * h} L ${fx * w + 42},${fy * h}`} stroke={INK} strokeWidth={5} />
        </g>
      )))}
      <path d={`M -52,0 L -52,-168 Q 0,-196 52,-168 L 52,0 Z`} fill="#4a2e1c" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <circle cx={34} cy={-86} r={8} fill="#e8c33d" stroke={INK} strokeWidth={4} />
      {broken > 0 && (
        <g opacity={broken}>
          <path d={`M ${-w / 2},${-h * 0.7} l 60,80 l -44,70 l 66,90 l -40,80`} stroke={INK} strokeWidth={10} fill="none" strokeLinejoin="round" />
          <polygon points={`${-w / 2},0 ${-w / 2 + 120},0 ${-w / 2 + 40},-130`} fill={mix(tone, "#000000", 0.3)} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
const StreetRow: React.FC<{ dusk?: boolean; brokenAt?: number }> = ({ dusk, brokenAt = -1 }) => (
  <g>
    {/* lapis jauh: atap + cerobong pabrik */}
    <g opacity={0.55}>
      <House x={90} y={G - 190} w={260} h={430} tone="#8a5a6e" lit={false} />
      <House x={990} y={G - 190} w={260} h={460} tone="#7d5468" lit={false} />
      <rect x={470} y={G - 880} width={74} height={520} fill="#8a4a3d" stroke={INK} strokeWidth={6} />
      <rect x={458} y={G - 910} width={98} height={44} fill="#6e3a30" stroke={INK} strokeWidth={6} />
    </g>
    <House x={180} w={330} h={620} tone="#b06248" broken={brokenAt === 0 ? 1 : 0} />
    <House x={540} w={340} h={700} tone="#9d5240" roof="#3d3248" broken={brokenAt === 1 ? 1 : 0} />
    <House x={905} w={330} h={600} tone="#ad6a4a" broken={brokenAt === 2 ? 1 : 0} />
    {/* jalan batu */}
    <rect x={0} y={G} width={VW} height={VH - G} fill={dusk ? "#5a4a52" : "#6e5a58"} />
    <g fill="#000" opacity={0.16}>
      {Array.from({ length: 46 }, (_, i) => (
        <ellipse key={i} cx={(i % 9) * 128 + hsh(i) * 60} cy={G + 40 + Math.floor(i / 9) * 78} rx={52} ry={15} />
      ))}
    </g>
    <path d={`M0,${G} L1080,${G}`} stroke={INK} strokeWidth={7} />
  </g>
);
// tiang lampu gas ter-anchor + kerucut cahaya
const Lamp: React.FC<{ x: number; y?: number; s?: number }> = ({ x, y = G, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <polygon points={`0,-560 -190,0 190,0`} fill="#ffe9a8" opacity={0.13} />
    <ellipse cx={0} cy={4} rx={190} ry={26} fill="#ffe9a8" opacity={0.16} />
    <rect x={-13} y={-520} width={26} height={520} fill="#2e2a33" stroke={INK} strokeWidth={5} />
    <path d="M-52,0 L52,0 L30,-64 L-30,-64 Z" fill="#2e2a33" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M-46,-520 L46,-520 L34,-616 L-34,-616 Z" fill="#ffd94d" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <polygon points="-58,-616 58,-616 0,-672" fill="#2e2a33" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <circle cx={0} cy={-566} r={17} fill="#fff3b0" />
  </g>
);
const Sign: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number }> = ({ x, y, text, sub, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-14} y={60} width={28} height={190} fill="#5b4028" stroke={INK} strokeWidth={6} />
    <rect x={-290} y={-100} width={580} height={sub ? 182 : 138} rx={22} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
    <rect x={-290} y={-100} width={580} height={sub ? 182 : 138} rx={22} fill="#f7ead0" stroke={INK} strokeWidth={8} />
    <text x={0} y={sub ? -20 : 24} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={sub ? 66 : 74} fill="#3a2a18">{text}</text>
    {sub && <text x={0} y={52} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={800} fontSize={50} fill="#8a5a28">{sub}</text>}
  </g>
);

// ---------- interior pabrik bir ----------
const BreweryWall: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={VW} height={VH} fill="#7d4636" />
    <g stroke="#000" strokeWidth={5} opacity={0.16}>
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M0,${i * 88} L1080,${i * 88}`} />)}
      {Array.from({ length: 22 }, (_, r) => Array.from({ length: 6 }, (_, c) => (
        <path key={r + "-" + c} d={`M ${(c * 190 + (r % 2) * 95) % 1140},${r * 88} L ${(c * 190 + (r % 2) * 95) % 1140},${r * 88 + 88}`} />
      )))}
    </g>
    {/* jendela lengkung + kerucut cahaya sore (satu cahaya bermotif) */}
    {[210, 540, 870].map((x) => (
      <g key={x}>
        <path d={`M ${x - 105},470 L ${x - 105},210 Q ${x},96 ${x + 105},210 L ${x + 105},470 Z`} fill="#ffd98a" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
        <path d={`M ${x},150 L ${x},470 M ${x - 105},330 L ${x + 105},330`} stroke={INK} strokeWidth={7} />
      </g>
    ))}
    <polygon points={`540,180 180,${G} 900,${G}`} fill="#ffe9a8" opacity={0.1} />
    <ellipse cx={540} cy={G} rx={400} ry={40} fill="#ffe9a8" opacity={0.14} />
    {/* balok kayu atas */}
    <rect x={0} y={0} width={VW} height={86} fill="#4a2e1c" stroke={INK} strokeWidth={6} />
    {[120, 420, 720, 1000].map((x) => <rect key={x} x={x} y={86} width={54} height={120} fill="#5b3a22" stroke={INK} strokeWidth={6} />)}
    {/* lantai batu */}
    <rect x={0} y={G} width={VW} height={VH - G} fill="#5f4a44" />
    <g stroke="#000" strokeWidth={5} opacity={0.2}>
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M0,${G + 70 + i * 84} L1080,${G + 70 + i * 84}`} />)}
      {Array.from({ length: 7 }, (_, i) => <path key={"v" + i} d={`M ${i * 180 - 60},${G} L ${i * 180 - 160},${VH}`} />)}
    </g>
    <path d={`M0,${G} L1080,${G}`} stroke={INK} strokeWidth={7} />
    <Dust f={f} n={18} />
  </g>
);

// ---------- tong fermentasi raksasa kayu + ring besi ----------
const Vat: React.FC<{
  x: number; y?: number; w?: number; h?: number; crack?: number; missingRing?: number;
  bulge?: number; dim?: boolean; label?: string;
}> = ({ x, y = G, w = 560, h = 980, crack = 0, missingRing = -1, bulge = 0, dim, label }) => {
  const rings = [0.14, 0.38, 0.62, 0.86];
  const bw = w * (1 + bulge * 0.06);
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.72 : 1}>
      <ellipse cx={0} cy={10} rx={bw * 0.56} ry={30} fill="#000" opacity={0.25} />
      {/* kaki penyangga kayu */}
      {[-0.34, 0.34].map((fx) => (
        <path key={fx} d={`M ${fx * w - 44},0 L ${fx * w + 44},0 L ${fx * w + 30},-120 L ${fx * w - 30},-120 Z`} fill="#4a2e1c" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      ))}
      <path d={`M ${-bw / 2},-90 Q ${-bw / 2 - 26},${-h / 2} ${-w / 2 + 16},${-h + 60} Q 0,${-h - 26} ${w / 2 - 16},${-h + 60} Q ${bw / 2 + 26},${-h / 2} ${bw / 2},-90 Q 0,-34 ${-bw / 2},-90 Z`}
        fill="#8a5a30" stroke="#fff" strokeWidth={22} strokeLinejoin="round" />
      <path d={`M ${-bw / 2},-90 Q ${-bw / 2 - 26},${-h / 2} ${-w / 2 + 16},${-h + 60} Q 0,${-h - 26} ${w / 2 - 16},${-h + 60} Q ${bw / 2 + 26},${-h / 2} ${bw / 2},-90 Q 0,-34 ${-bw / 2},-90 Z`}
        fill="#8a5a30" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      {/* papan vertikal */}
      <g stroke="#5f3c1c" strokeWidth={7} opacity={0.75} fill="none">
        {[-0.36, -0.18, 0, 0.18, 0.36].map((fx) => (
          <path key={fx} d={`M ${fx * bw},-96 Q ${fx * bw * 1.1},${-h / 2} ${fx * w * 0.92},${-h + 66}`} />
        ))}
      </g>
      <path d={`M ${-bw * 0.3},${-h + 90} Q ${-bw * 0.42},${-h / 2} ${-bw * 0.3},-140`} stroke="#c98d54" strokeWidth={34} fill="none" opacity={0.5} strokeLinecap="round" />
      {/* tutup atas */}
      <ellipse cx={0} cy={-h + 56} rx={w / 2 - 12} ry={54} fill="#a8743e" stroke={INK} strokeWidth={8} />
      <ellipse cx={0} cy={-h + 56} rx={w * 0.3} ry={30} fill="#8a5a30" stroke="#5f3c1c" strokeWidth={6} />
      {/* ring besi */}
      {rings.map((t, i) => i === missingRing ? null : (
        <g key={i}>
          <path d={`M ${-bw / 2 - 8},${-90 - t * (h - 180)} Q 0,${-62 - t * (h - 180)} ${bw / 2 + 8},${-90 - t * (h - 180)} L ${bw / 2 + 8},${-128 - t * (h - 180)} Q 0,${-100 - t * (h - 180)} ${-bw / 2 - 8},${-128 - t * (h - 180)} Z`}
            fill="#33303c" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[-0.36, -0.12, 0.12, 0.36].map((fx) => (
            <circle key={fx} cx={fx * bw} cy={-109 - t * (h - 180)} r={8} fill="#8a8a96" stroke={INK} strokeWidth={3} />
          ))}
        </g>
      ))}
      {crack > 0 && (
        <g opacity={clamp01(crack * 1.6)}>
          <path d={`M ${w * 0.1},${-h + 130} l -36,130 l 52,110 l -60,140 l 44,150`} stroke="#2e1a08" strokeWidth={13} fill="none" strokeLinejoin="round" />
          <path d={`M ${w * 0.1 - 20},${-h + 370} l -90,50 M ${w * 0.1 - 44},${-h + 510} l 96,44`} stroke="#2e1a08" strokeWidth={9} fill="none" strokeLinecap="round" />
          {/* bir merembes dari retakan */}
          <path d={`M ${w * 0.1 - 44},${-h + 510} q -8,${120 * crack} 6,${210 * crack}`} stroke={BEER2} strokeWidth={17} fill="none" strokeLinecap="round" opacity={0.9} />
        </g>
      )}
      {label && (
        <g transform={`translate(0 ${-h * 0.52})`}>
          <rect x={-190} y={-58} width={380} height={116} rx={18} fill="#f7ead0" stroke={INK} strokeWidth={7} />
          <text x={0} y={24} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={62} fill="#3a2a18">{label}</text>
        </g>
      )}
    </g>
  );
};
const Barrel: React.FC<{ x: number; y?: number; s?: number; rot?: number; float?: number }> =
  ({ x, y = G, s = 1, rot = 0, float = 0 }) => (
    <g transform={`translate(${x} ${y + float}) rotate(${rot}) scale(${s})`}>
      <ellipse cx={0} cy={6} rx={104} ry={16} fill="#000" opacity={0.22} />
      <path d="M-92,-16 Q-118,-120 -92,-224 Q0,-252 92,-224 Q118,-120 92,-16 Q0,8 -92,-16 Z" fill="#96622f" stroke="#fff" strokeWidth={16} strokeLinejoin="round" />
      <path d="M-92,-16 Q-118,-120 -92,-224 Q0,-252 92,-224 Q118,-120 92,-16 Q0,8 -92,-16 Z" fill="#96622f" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <g stroke="#633f1a" strokeWidth={6} fill="none"><path d="M-46,-30 Q-60,-120 -46,-232 M0,-24 L0,-240 M46,-30 Q60,-120 46,-232" /></g>
      {[-196, -122, -48].map((ry) => <path key={ry} d={`M-108,${ry} Q0,${ry + 22} 108,${ry} L108,${ry - 26} Q0,${ry - 4} -108,${ry - 26} Z`} fill="#33303c" stroke={INK} strokeWidth={5} strokeLinejoin="round" />)}
      <ellipse cx={0} cy={-228} rx={92} ry={24} fill="#b07a3e" stroke={INK} strokeWidth={6} />
    </g>
  );
// ring besi lepas (tergeletak / jatuh)
const IronRing: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s * 0.42})`}>
    <circle r={150} fill="none" stroke="#fff" strokeWidth={52} />
    <circle r={150} fill="none" stroke="#33303c" strokeWidth={38} />
    <circle r={150} fill="none" stroke="#5a5666" strokeWidth={12} strokeDasharray="26 44" />
  </g>
);

// ---------- gelombang / genangan bir porter gelap ----------
const BeerWave: React.FC<{ f: number; x?: number; y?: number; w?: number; h?: number; dir?: 1 | -1 }> =
  ({ f, x = 0, y = G, w = 1080, h = 520, dir = 1 }) => {
    const crest = Array.from({ length: 13 }, (_, i) => {
      const px = (i / 12) * w;
      const py = -h + Math.sin(f / 7 + i * 1.15) * 26 - Math.sin((i / 12) * Math.PI) * h * 0.34 * (dir > 0 ? (i / 12) : 1 - i / 12);
      return `${px},${py}`;
    }).join(" L ");
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={`M -60,60 L -60,${-h * 0.55} L ${crest} L ${w + 60},${-h * 0.5} L ${w + 60},60 Z`}
          fill={BEER} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <path d={`M -60,${-h * 0.34} Q ${w * 0.3},${-h * 0.52 + Math.sin(f / 9) * 14} ${w * 0.62},${-h * 0.36} Q ${w * 0.85},${-h * 0.24} ${w + 60},${-h * 0.34} L ${w + 60},60 L -60,60 Z`}
          fill={BEER2} opacity={0.75} />
        {/* buih di puncak */}
        {Array.from({ length: 16 }, (_, i) => {
          const px = (i / 15) * w + Math.sin(f / 6 + i * 2) * 8;
          const py = -h - Math.sin((i / 15) * Math.PI) * h * 0.3 + Math.sin(f / 7 + i * 1.3) * 22;
          return <circle key={i} cx={px} cy={py} r={26 + hsh(i * 3) * 30} fill={FOAM} stroke={INK} strokeWidth={5} opacity={0.95} />;
        })}
        {/* garis aliran */}
        <g stroke={FOAM} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.5}>
          {[0, 1, 2].map((r) => (
            <path key={r} d={`M ${mod(f * (6 + r * 2) + r * 300, w + 300) - 220},${-h * (0.2 + r * 0.16)} q 90,-16 180,0`} />
          ))}
        </g>
      </g>
    );
  };
const BeerPool: React.FC<{ f: number; y?: number; depth?: number }> = ({ f, y = G + 60, depth = 240 }) => (
  <g>
    <path d={`M0,${y + Math.sin(f / 10) * 6} Q 270,${y - 26} 540,${y + Math.sin(f / 8 + 2) * 6} Q 810,${y + 24} 1080,${y - 8} L1080,${y + depth} L0,${y + depth} Z`}
      fill={BEER} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d={`M0,${y + 54} Q 360,${y + 24} 720,${y + 58} Q 920,${y + 74} 1080,${y + 48} L1080,${y + depth} L0,${y + depth} Z`} fill={BEER2} opacity={0.7} />
    {Array.from({ length: 14 }, (_, i) => (
      <circle key={i} cx={60 + i * 74 + Math.sin(f / 9 + i * 2.4) * 10} cy={y + 6 + hsh(i * 5) * 30} r={15 + hsh(i) * 17} fill={FOAM} stroke={INK} strokeWidth={4} opacity={0.92} />
    ))}
    <g stroke={FOAM} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.45}>
      {[0, 1].map((r) => <path key={r} d={`M ${mod(f * 5 + r * 460, 1300) - 200},${y + 96 + r * 62} q 100,-14 200,0`} />)}
    </g>
  </g>
);

// ---------- perabot / properti ----------
const Table: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 460 }) => (
  <g transform={`translate(${x} ${y})`}>
    {[-w / 2 + 36, w / 2 - 36].map((lx) => <rect key={lx} x={lx - 20} y={-190} width={40} height={190} fill="#5b3a22" stroke={INK} strokeWidth={6} />)}
    <rect x={-w / 2} y={-238} width={w} height={52} rx={14} fill="#8a5a30" stroke="#fff" strokeWidth={14} />
    <rect x={-w / 2} y={-238} width={w} height={52} rx={14} fill="#8a5a30" stroke={INK} strokeWidth={7} />
    <path d={`M ${-w / 2 + 24},-212 L ${w / 2 - 24},-212`} stroke="#633f1a" strokeWidth={6} />
  </g>
);
const Chair: React.FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-86} y={-330} width={34} height={330} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
    <rect x={-86} y={-330} width={172} height={40} rx={12} fill="#8a5a30" stroke={INK} strokeWidth={6} />
    <rect x={-96} y={-176} width={210} height={42} rx={12} fill="#8a5a30" stroke={INK} strokeWidth={6} />
    <rect x={72} y={-134} width={34} height={134} fill="#6e4a2c" stroke={INK} strokeWidth={6} />
  </g>
);
const Desk: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 520 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-250} width={w} height={250} fill="#6e4a2c" stroke="#fff" strokeWidth={14} />
    <rect x={-w / 2} y={-250} width={w} height={250} fill="#6e4a2c" stroke={INK} strokeWidth={7} />
    <rect x={-w / 2 - 24} y={-292} width={w + 48} height={48} rx={14} fill="#8a5a30" stroke={INK} strokeWidth={7} />
    {[-0.3, 0.3].map((fx) => (
      <g key={fx}>
        <rect x={fx * w - 86} y={-208} width={172} height={150} rx={12} fill="#5b3a22" stroke={INK} strokeWidth={6} />
        <circle cx={fx * w} cy={-132} r={13} fill="#e8c33d" stroke={INK} strokeWidth={5} />
      </g>
    ))}
  </g>
);
const Paper: React.FC<{ x: number; y: number; s?: number; rot?: number; stamp?: boolean }> =
  ({ x, y, s = 1, rot = 0, stamp }) => (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-110} y={-150} width={220} height={300} rx={12} fill="#fdf6e0" stroke="#fff" strokeWidth={14} />
      <rect x={-110} y={-150} width={220} height={300} rx={12} fill="#fdf6e0" stroke={INK} strokeWidth={7} />
      <g stroke="#9a8a72" strokeWidth={9} strokeLinecap="round">
        {[-92, -44, 4, 52].map((ly) => <path key={ly} d={`M-76,${ly} L76,${ly}`} />)}
      </g>
      {stamp && (
        <g transform="rotate(-14)">
          <circle cx={34} cy={104} r={52} fill="none" stroke="#c0392b" strokeWidth={11} />
          <path d="M6,104 L28,128 L66,78" stroke="#c0392b" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
const Coins: React.FC<{ x: number; y: number; n?: number }> = ({ x, y, n = 5 }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${(i % 2) * 10 - 5} ${-i * 26})`}>
        <ellipse rx={62} ry={20} fill="#e8c33d" stroke={INK} strokeWidth={6} />
        <ellipse rx={38} ry={11} fill="#f7dc6e" />
      </g>
    ))}
  </g>
);
const Candle: React.FC<{ x: number; y: number; f: number; seed?: number }> = ({ x, y, f, seed = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={44} ry={10} fill="#000" opacity={0.25} />
    <rect x={-17} y={-92} width={34} height={92} rx={8} fill="#f2e8d8" stroke={INK} strokeWidth={5} />
    <ellipse cx={Math.sin(f / 5 + seed) * 4} cy={-122} rx={15} ry={30} fill="#ffb84d" stroke="#e87a2d" strokeWidth={4} />
    <ellipse cx={Math.sin(f / 5 + seed) * 4} cy={-114} rx={7} ry={16} fill="#fff3b0" />
    <circle cx={0} cy={-118} r={52} fill="#ffd94d" opacity={0.16} />
  </g>
);

const WORKER = { shirt: "#3d7a8a", pants: "#5b4a3a", hat: "cap" as const, apron: true };
const BOSS = { shirt: "#5a3d6e", pants: "#33303c", hat: "top" as const, moustache: true };
const WOMAN = { shirt: "#b04a6e", pants: "#7a3a52", hat: "bonnet" as const, dress: true, hair: "#7a4a8a" };
const MAN2 = { shirt: "#8a6a3d", pants: "#4a4a5e", hat: "bowler" as const };
const OFFICIAL = { shirt: "#2e4a6e", pants: "#2c2f36", hat: "bowler" as const, beard: true, hair: "#3a3a42" };

const bounds = CUES.map((c) => Math.max(0, c - 6));
const shot = (i: number, render: ShotDef["render"]): ShotDef => ({
  from: i === 0 ? 0 : bounds[i], to: i === CUES.length - 1 ? FILM_FRAMES : bounds[i + 1], render,
});

const baseShots: ShotDef[] = [
  // 1 hook: gelombang bir setinggi rumah di jalan St Giles, pegawai terkejut
  shot(0, (f) => {
    const rise = eout(ramp(f, 8, 62));
    return (
      <g>
        <Sky id="s1" /><Sun x={140} y={430} /><Cloud x={700} y={220} s={0.9} /><Cloud x={330} y={140} s={0.6} />
        <StreetRow />
        <BeerWave f={f} x={-80} y={G + 120} w={760} h={300 + rise * 430} />
        <Lamp x={1002} y={G + 30} s={0.94} />
        <Human x={828} y={G + 92} s={0.98} facing={-1} {...WORKER} mood="surprised" blink={blinkAt(f, 1)} look={[-10, -6]} armL={-128} elbowL={-30} armR={128} elbowR={-30} sweat={0.9} />
        <Sign x={540} y={330} text="London, 1814" s={0.95} />
        <Dust f={f} /><Vig id="s1" />
      </g>
    );
  }),
  // 2 sore di pabrik Horse Shoe, pegawai melihat masalah (menunjuk tong)
  shot(1, (f) => {
    const point = eout(ramp(f, 150, 186));
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={716} y={G + 30} w={600} h={1060} label="HORSE SHOE" />
        <Barrel x={128} y={G + 60} s={0.92} /><Barrel x={238} y={G + 26} s={0.74} />
        <Human x={330} y={G + 84} s={1.02} {...WORKER} mood={f > 150 ? "worried" : "neutral"} blink={blinkAt(f, 2)} look={[10, -8]}
          armR={lerp(16, 122, point)} elbowR={lerp(-14, -8, point)} armL={-22} sweat={point} />
        <g transform={`translate(716 300) scale(${pop(f, 178)})`}>
          <circle r={58} fill="#ffd94d" stroke="#fff" strokeWidth={14} /><circle r={58} fill="#ffd94d" stroke={INK} strokeWidth={7} />
          <text x={0} y={34} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={84} fill="#3a2a18">!</text>
        </g>
        <Sign x={300} y={330} text="17 OKT" sub="1814 · 16.30" s={0.78} />
        <Vig id="s2" />
      </g>
    );
  }),
  // 3 ring besi raksasa terlepas dari tong hampir 7 meter (beat: "terlepas" rel 146)
  shot(2, (f) => {
    const fall = ramp(f, 138, 168);
    const ringY = lerp(G - 760, G + 96, fall * fall);
    const ringX = lerp(560, 470, eout(fall));
    const bounce = f > 168 ? Math.abs(Math.sin((f - 168) / 5)) * 26 * Math.max(0, 1 - (f - 168) / 26) : 0;
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={600} y={G + 40} w={700} h={1240} missingRing={fall > 0.02 ? 2 : -1} bulge={ramp(f, 100, 150)} />
        {/* tangga ter-anchor */}
        <g stroke="#5b3a22" strokeWidth={17} strokeLinecap="round">
          <path d={`M 120,${G + 60} L 250,${G - 780}`} /><path d={`M 216,${G + 60} L 346,${G - 780}`} />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${132 + i * 14},${G - 30 - i * 92} L ${228 + i * 14},${G - 30 - i * 92}`} strokeWidth={13} />)}
        </g>
        {fall > 0.02 && <IronRing x={ringX} y={ringY - bounce} s={1.55} rot={fall * 24} />}
        <Human x={196} y={G + 96} s={0.9} {...WORKER} mood={f > 138 ? "surprised" : "worried"} blink={blinkAt(f, 3)} look={[10, -10]}
          armR={126} elbowR={-10} armL={-40} sweat={f > 138 ? 0.95 : 0.4} />
        <g transform={`translate(880 330) scale(${pop(f, 30)})`}>
          <rect x={-210} y={-74} width={420} height={148} rx={26} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
          <rect x={-210} y={-74} width={420} height={148} rx={26} fill="#f7ead0" stroke={INK} strokeWidth={8} />
          <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill="#3a2a18">± 7 meter</text>
        </g>
        <Vig id="s3" />
      </g>
    );
  }),
  // 4 ring lepas kejadian biasa: pegawai angkat bahu, tumpukan ring lama
  shot(3, (f) => {
    const shrug = Math.sin(Math.min(1, ramp(f, 20, 60)) * Math.PI);
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={800} y={G + 20} w={520} h={920} missingRing={2} dim />
        <IronRing x={150} y={G + 96} s={1.0} /><IronRing x={176} y={G + 58} s={0.92} rot={8} /><IronRing x={140} y={G + 22} s={0.84} rot={-6} />
        <Human x={470} y={G + 88} s={1.04} {...WORKER} mood="neutral" blink={blinkAt(f, 4)} look={[6, 4]}
          armL={-104 - shrug * 26} elbowL={-58} armR={104 + shrug * 26} elbowR={-58} bob={shrug * 16} />
        <g transform={`translate(470 400) scale(${pop(f, 66)})`}>
          <rect x={-300} y={-72} width={600} height={144} rx={26} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
          <rect x={-300} y={-72} width={600} height={144} rx={26} fill="#f7ead0" stroke={INK} strokeWidth={8} />
          <text x={0} y={28} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={46} fill="#3a2a18">beberapa kali setahun</text>
        </g>
        <Vig id="s4" />
      </g>
    );
  }),
  // 5 atasan: catat, perbaiki nanti (beat "catat" rel 60)
  shot(4, (f) => {
    const wave = f > 46 ? Math.sin((f - 46) / 3.6) * 38 * Math.max(0, 1 - (f - 46) / 92) : 0;
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={130} y={G + 10} w={380} h={760} missingRing={2} dim />
        <Desk x={700} y={G + 70} w={560} />
        <Paper x={580} y={G - 330} s={0.72} rot={-8} />
        <Coins x={850} y={G - 222} n={4} />
        <Human x={736} y={G + 84} s={1.0} {...BOSS} mood="smug" blink={blinkAt(f, 5)} look={f > 46 ? [12, -8] : [-10, 2]}
          armL={-106 + wave} elbowL={-34} armR={30} elbowR={-70} bob={f > 46 ? Math.abs(Math.sin((f - 46) / 3.6)) * 7 : 0} />
        <Human x={300} y={G + 92} s={0.96} facing={1} {...WORKER} mood="worried" blink={blinkAt(f, 6)} look={[10, 0]} armR={74} elbowR={-86} armL={-30} />
        <Paper x={448} y={G - 330} s={0.62} rot={10} />
        <g transform={`translate(700 360) scale(${pop(f, 56)})`}>
          <rect x={-330} y={-78} width={660} height={156} rx={28} fill="#fff" stroke="#fff" strokeWidth={16} />
          <rect x={-330} y={-78} width={660} height={156} rx={28} fill="#fff" stroke={INK} strokeWidth={8} />
          <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={54} fill="#3a2a18">“catat, perbaiki nanti”</text>
        </g>
        <Vig id="s5" />
      </g>
    );
  }),
  // 6 sejam kemudian tong PECAH (impact shake + dip hitam 2 frame di beat rel 86)
  shot(5, (f) => {
    const burst = ramp(f, 82, 104);
    const shake = f >= 82 && f < 92 ? Math.sin(f * 2.6) * 13 * (1 - (f - 82) / 10) : 0;
    const runX = f > 86 ? lerp(300, 760, eio(ramp(f, 86, 150))) : 300;
    return (
      <g transform={`translate(${shake} ${shake * 0.4})`}>
        <BreweryWall f={f} />
        {burst < 1 && <Vat x={640} y={G + 30} w={640} h={1120} missingRing={2} crack={ramp(f, 30, 82)} bulge={ramp(f, 40, 84)} />}
        {burst > 0 && (
          <g>
            {/* sisa tong pecah: papan beterbangan + semburan bir */}
            <path d={`M 360,${G + 30} Q 420,${G - 420} 520,${G - 560} L 600,${G + 30} Z`} fill="#8a5a30" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
            <path d={`M 760,${G + 30} L 820,${G - 480} Q 920,${G - 380} 940,${G + 30} Z`} fill="#7d4f28" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
            {Array.from({ length: 9 }, (_, i) => {
              const ang = -2.6 + i * 0.34, dist = eout(burst) * (330 + hsh(i * 7) * 330);
              const px = 650 + Math.cos(ang) * dist, py = G - 560 + Math.sin(ang) * dist + burst * burst * 430;
              return <rect key={i} x={px - 26} y={py - 120} width={52} height={240} rx={12} fill={i % 2 ? "#96622f" : "#7d4f28"}
                stroke={INK} strokeWidth={6} transform={`rotate(${i * 47 + burst * 160} ${px} ${py})`} />;
            })}
            <BeerWave f={f} x={300} y={G + 90} w={820} h={140 + eout(burst) * 430} />
            {Array.from({ length: 18 }, (_, i) => {
              const px = 650 + (hsh(i * 3) - 0.5) * 760 * eout(burst);
              const py = G - 620 + hsh(i * 9) * 420 - Math.sin(Math.min(1, burst) * Math.PI) * 160;
              return <circle key={"d" + i} cx={px} cy={py} r={13 + hsh(i) * 20} fill={i % 3 ? BEER2 : FOAM} stroke={INK} strokeWidth={4} opacity={0.95} />;
            })}
          </g>
        )}
        <IronRing x={210} y={G + 110} s={1.05} rot={10} />
        <Human x={runX} y={G + 108} s={0.94} facing={1} {...WORKER} mood="surprised" blink={blinkAt(f, 7)} look={[10, 0]}
          walk={f > 86 ? f / 2.6 : 0} armL={-60} armR={60} sweat={0.95} />
        {f >= 82 && f < 84 && <rect width={VW} height={VH} fill="#000" opacity={0.55} />}
        <Vig id="s6" />
      </g>
    );
  }),
  // 7 reaksi berantai: tong tetangga retak (beat "berantai" rel 99)
  shot(6, (f) => (
    <g>
      <BreweryWall f={f} />
      <Vat x={196} y={G + 16} w={370} h={800} crack={ramp(f, 66, 118)} />
      <Vat x={882} y={G + 16} w={370} h={800} crack={ramp(f, 88, 140)} />
      {/* tong tengah sudah pecah */}
      <path d={`M 400,${G + 30} Q 460,${G - 380} 540,${G - 470} L 600,${G + 30} Z`} fill="#7d4f28" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M 620,${G + 30} L 660,${G - 400} Q 720,${G - 320} 730,${G + 30} Z`} fill="#8a5a30" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <BeerPool f={f} y={G + 66} depth={300} />
      <Barrel x={540} y={G + 150} s={0.8} rot={78} float={Math.sin(f / 8) * 7} />
      <g transform={`translate(540 330) scale(${pop(f, 94)})`}>
        <rect x={-320} y={-76} width={640} height={152} rx={28} fill="#e84d4d" stroke="#fff" strokeWidth={16} />
        <rect x={-320} y={-76} width={640} height={152} rx={28} fill="#e84d4d" stroke={INK} strokeWidth={8} />
        <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={64} fill="#fff">REAKSI BERANTAI</text>
      </g>
      <Vig id="s7" />
    </g>
  )),
  // 8 ratusan ribu liter tumpah sekaligus (beat "tumpah" rel 81)
  shot(7, (f) => {
    const surge = eout(ramp(f, 40, 96));
    return (
      <g>
        <Sky id="s8" /><Sun x={930} y={400} /><Cloud x={300} y={210} s={0.85} />
        {/* dinding pabrik dengan pintu besar jebol */}
        <g>
          <rect x={-40} y={G - 980} width={620} height={980} fill="#8a4a3d" stroke={INK} strokeWidth={8} />
          <polygon points={`-70,${G - 980} 270,${G - 1160} 610,${G - 980}`} fill="#3d3248" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <rect x={430} y={G - 1240} width={76} height={420} fill="#7d4034" stroke={INK} strokeWidth={7} />
          <path d={`M 90,${G} L 90,${G - 560} Q 270,${G - 680} 450,${G - 560} L 450,${G} Z`} fill="#2e1a12" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
          <text x={270} y={G - 760} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={76} fill="#f7ead0">HORSE SHOE</text>
          {[150, 390].map((x) => <rect key={x} x={x - 52} y={G - 920} width={104} height={140} fill="#ffd94d" stroke={INK} strokeWidth={7} />)}
        </g>
        <House x={872} w={360} h={640} tone="#a85a44" />
        <rect x={0} y={G} width={VW} height={VH - G} fill="#6e5a58" />
        <BeerWave f={f} x={40} y={G + 110} w={1020} h={180 + surge * 520} />
        <Barrel x={760} y={G - 60 - surge * 120} s={0.78} rot={64} float={Math.sin(f / 7) * 9} />
        <Barrel x={520} y={G + 40} s={0.66} rot={-72} float={Math.cos(f / 8) * 8} />
        <g transform={`translate(540 320) scale(${pop(f, 74)})`}>
          <rect x={-370} y={-80} width={740} height={160} rx={28} fill="#f7ead0" stroke="#fff" strokeWidth={16} />
          <rect x={-370} y={-80} width={740} height={160} rx={28} fill="#f7ead0" stroke={INK} strokeWidth={8} />
          <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={60} fill="#3a2a18">ratusan ribu liter!</text>
        </g>
        <Dust f={f} /><Vig id="s8" />
      </g>
    );
  }),
  // 9 gelombang menghancurkan dinding, menerjang St Giles (beat rel 32)
  shot(8, (f) => {
    const adv = eio(ramp(f, 10, 120));
    return (
      <g>
        <Sky id="s9" /><Sun x={130} y={470} /><Cloud x={720} y={200} s={0.9} />
        <StreetRow brokenAt={f > 60 ? 0 : -1} />
        {/* puing dinding beterbangan dari kiri */}
        {f > 26 && Array.from({ length: 8 }, (_, i) => {
          const t = ramp(f, 26 + i * 4, 86 + i * 4);
          const px = 120 + eout(t) * (260 + hsh(i * 7) * 320);
          const py = G - 560 + hsh(i * 3) * 300 + t * t * 520;
          return <rect key={i} x={px - 34} y={py - 24} width={68} height={48} rx={8} fill={i % 2 ? "#a85a44" : "#8a4a3d"}
            stroke={INK} strokeWidth={6} transform={`rotate(${i * 53 + t * 220} ${px} ${py})`} opacity={1 - t * 0.25} />;
        })}
        <BeerWave f={f} x={-260 + adv * 330} y={G + 116} w={860} h={640} />
        <Lamp x={1006} y={G + 26} s={0.92} />
        <Human x={918} y={G + 96} s={0.92} facing={-1} {...MAN2} mood="surprised" blink={blinkAt(f, 8)} look={[-10, -4]} armL={-126} elbowL={-26} armR={70} sweat={0.9} />
        <Sign x={830} y={330} text="ST GILES" s={0.84} />
        <Dust f={f} n={32} /><Vig id="s9" />
      </g>
    );
  }),
  // 10 rumah petak + ruang bawah tanah terendam (cutaway interior)
  shot(9, (f) => {
    const level = eio(ramp(f, 16, 110));
    const waterY = lerp(G + 210, G - 190, level);
    return (
      <g>
        <rect width={VW} height={VH} fill="#6e4636" />
        <g stroke="#000" strokeWidth={5} opacity={0.15}>
          {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M0,${i * 88} L1080,${i * 88}`} />)}
        </g>
        {/* jendela + cahaya sore */}
        <rect x={700} y={210} width={250} height={330} fill="#ffd98a" stroke={INK} strokeWidth={9} />
        <path d="M825,210 L825,540 M700,375 L950,375" stroke={INK} strokeWidth={7} />
        <polygon points={`825,300 380,${G} 1020,${G}`} fill="#ffe9a8" opacity={0.1} />
        <rect x={90} y={300} width={300} height={210} rx={14} fill="#4a5a7d" stroke="#c9a44a" strokeWidth={14} />
        <circle cx={240} cy={385} r={52} fill="#f2c49b" stroke={INK} strokeWidth={6} />
        <path d="M168,510 Q240,428 312,510 Z" fill="#5a3d6e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {/* tangga ke ruang bawah tanah */}
        <g fill="#5b3a22" stroke={INK} strokeWidth={6}>
          {Array.from({ length: 6 }, (_, i) => <rect key={i} x={60 + i * 74} y={G - 60 + i * 52} width={96} height={34} />)}
        </g>
        <rect x={0} y={G} width={VW} height={VH - G} fill="#54403c" />
        <Table x={640} y={G + 30} w={430} />
        <Chair x={330} y={G + 44} rot={f > 70 ? 14 : 0} />
        <Barrel x={950} y={G + 40} s={0.72} />
        {/* air bir naik */}
        <path d={`M0,${waterY + Math.sin(f / 9) * 7} Q 270,${waterY - 30} 540,${waterY + Math.sin(f / 7 + 2) * 7} Q 810,${waterY + 26} 1080,${waterY - 10} L1080,${VH} L0,${VH} Z`}
          fill={BEER} opacity={0.94} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {Array.from({ length: 13 }, (_, i) => (
          <circle key={i} cx={70 + i * 80 + Math.sin(f / 8 + i * 2) * 9} cy={waterY + 4 + hsh(i * 5) * 26} r={16 + hsh(i) * 18} fill={FOAM} stroke={INK} strokeWidth={4} opacity={0.92} />
        ))}
        <Dust f={f} n={14} /><Vig id="s10" />
      </g>
    );
  }),
  // 11 warga memanjat meja (beat "memanjat" rel 17) — tanpa adegan kematian
  shot(10, (f) => {
    const climb = eio(ramp(f, 8, 58));
    const manY = lerp(G + 84, G - 150, climb);
    const manX = lerp(250, 430, climb);
    return (
      <g>
        <rect width={VW} height={VH} fill="#7d5040" />
        <g stroke="#000" strokeWidth={5} opacity={0.15}>
          {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M0,${i * 88} L1080,${i * 88}`} />)}
        </g>
        <rect x={730} y={190} width={240} height={320} fill="#ffd98a" stroke={INK} strokeWidth={9} />
        <path d="M850,190 L850,510 M730,350 L970,350" stroke={INK} strokeWidth={7} />
        <polygon points={`850,290 420,${G} 1040,${G}`} fill="#ffe9a8" opacity={0.1} />
        <rect x={0} y={G} width={VW} height={VH - G} fill="#54403c" />
        <Table x={600} y={G + 84} w={560} />
        <Chair x={268} y={G + 96} />
        {/* bir setinggi lutut meja */}
        <BeerPool f={f} y={G + 96} depth={420} />
        {/* perempuan sudah di atas meja, kaki napak di papan meja */}
        <Human x={716} y={G - 150} s={0.88} facing={-1} {...WOMAN} mood="worried" blink={blinkAt(f, 9)} look={[-10, 6]}
          armL={-122} elbowL={-34} armR={52} elbowR={-60} sweat={0.8} />
        {/* laki-laki memanjat: kaki napak kursi lalu meja */}
        <Human x={manX} y={manY} s={0.92} {...MAN2} mood="determined" blink={blinkAt(f, 10)} look={[10, -4]}
          armR={lerp(40, 92, climb)} elbowR={-30} armL={-56} elbowL={-40} sweat={0.85} />
        {/* kucing di kursi */}
        <g transform={`translate(268 ${G - 236 + Math.sin(f / 9) * 3})`}>
          <ellipse cx={0} cy={0} rx={62} ry={46} fill="#e88a3d" stroke="#fff" strokeWidth={14} />
          <ellipse cx={0} cy={0} rx={62} ry={46} fill="#e88a3d" stroke={INK} strokeWidth={6} />
          <circle cx={52} cy={-40} r={40} fill="#f29a4d" stroke={INK} strokeWidth={6} />
          <polygon points="26,-70 36,-104 56,-76" fill="#f29a4d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <polygon points="58,-76 78,-104 84,-66" fill="#f29a4d" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={42} cy={-44} r={7} fill={INK} /><circle cx={66} cy={-44} r={7} fill={INK} />
          <path d="M50,-26 q6,6 12,0" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d={`M-56,-6 q-52,-30 -40,-84`} stroke="#e88a3d" strokeWidth={20} fill="none" strokeLinecap="round" />
        </g>
        <Dust f={f} n={14} /><Vig id="s11" />
      </g>
    );
  }),
  // 12 delapan orang meninggal: lilin + warga menunduk, senja, hormat
  shot(11, (f) => (
    <g>
      <Sky id="s12" dusk /><Sun x={540} y={640} /><Cloud x={240} y={240} s={0.8} /><Cloud x={850} y={170} s={0.6} />
      <StreetRow dusk />
      <BeerPool f={f} y={G + 150} depth={320} />
      {/* 8 lilin di tangga rumah */}
      <rect x={330} y={G + 66} width={420} height={40} fill="#8a7a72" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 8 }, (_, i) => <Candle key={i} x={378 + i * 47} y={G + 66} f={f} seed={i * 1.7} />)}
      <Human x={244} y={G + 96} s={0.92} {...MAN2} mood="sad" blink={blinkAt(f, 11)} look={[4, 12]} armL={-30} armR={30} elbowL={-16} elbowR={-16} bob={10} />
      <Human x={842} y={G + 96} s={0.9} facing={-1} {...WOMAN} mood="sad" blink={blinkAt(f, 12)} look={[-4, 12]} armL={-34} armR={34} elbowL={-20} elbowR={-20} bob={10} />
      <g transform={`translate(540 380) scale(${pop(f, 26)})`}>
        <rect x={-240} y={-82} width={480} height={164} rx={28} fill="#2e2a3d" stroke="#fff" strokeWidth={16} />
        <rect x={-240} y={-82} width={480} height={164} rx={28} fill="#2e2a3d" stroke={INK} strokeWidth={8} />
        <text x={0} y={36} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={104} fill="#f7ead0">8 orang</text>
      </g>
      <Dust f={f} n={16} /><Vig id="s12" />
    </g>
  )),
  // 13 bir gratis mengalir, tapi tidak ada yang berpesta
  shot(12, (f) => (
    <g>
      <Sky id="s13" dusk /><Sun x={140} y={560} /><Cloud x={700} y={220} s={0.85} />
      <StreetRow dusk />
      <BeerPool f={f} y={G + 92} depth={380} />
      <Lamp x={96} y={G + 20} s={0.9} />
      {/* tong + mug utuh tak disentuh */}
      <Barrel x={540} y={G + 120} s={0.86} />
      {[-70, 0, 70].map((dx) => (
        <g key={dx} transform={`translate(${540 + dx} ${G - 96})`}>
          <rect x={-34} y={-64} width={68} height={70} rx={10} fill="#c9c9d4" stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={-64} rx={34} ry={12} fill={FOAM} stroke={INK} strokeWidth={5} />
          <path d="M34,-48 q36,6 0,40" stroke={INK} strokeWidth={9} fill="none" />
        </g>
      ))}
      <Human x={300} y={G + 100} s={0.94} {...MAN2} mood="sad" blink={blinkAt(f, 13)} look={[8, 12]} armL={-32} armR={32} elbowL={-14} elbowR={-14} bob={8} />
      <Human x={800} y={G + 100} s={0.92} facing={-1} {...WOMAN} mood="sad" blink={blinkAt(f, 14)} look={[-8, 12]} armL={-36} armR={36} elbowL={-18} elbowR={-18} bob={8} />
      <Dust f={f} n={18} /><Vig id="s13" />
    </g>
  )),
  // 14 pabrik nyaris bangkrut: bos cemas, tong kosong, koin sedikit
  shot(13, (f) => (
    <g>
      <BreweryWall f={f} />
      <Vat x={196} y={G + 14} w={380} h={820} missingRing={2} crack={0.7} dim />
      <Desk x={680} y={G + 76} w={580} />
      <Paper x={540} y={G - 336} s={0.7} rot={-10} />
      <Coins x={850} y={G - 226} n={2} />
      {/* grafik turun */}
      <g transform={`translate(680 430) scale(${pop(f, 34)})`}>
        <rect x={-280} y={-150} width={560} height={300} rx={26} fill="#fdf6e0" stroke="#fff" strokeWidth={16} />
        <rect x={-280} y={-150} width={560} height={300} rx={26} fill="#fdf6e0" stroke={INK} strokeWidth={8} />
        <path d="M-220,96 L-220,-96 M-220,96 L220,96" stroke="#9a8a72" strokeWidth={9} strokeLinecap="round" />
        <path d="M-190,-70 L-80,-16 L20,34 L150,88" stroke="#c0392b" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="150,88 104,84 138,44" fill="#c0392b" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      <Human x={690} y={G + 90} s={1.0} {...BOSS} mood="worried" blink={blinkAt(f, 15)} look={[-6, 10]}
        armL={-96} elbowL={-96} armR={96} elbowR={-96} sweat={0.95} bob={6} />
      <Vig id="s14" />
    </g>
  )),
  // 15 potongan pajak pemerintah menyelamatkan (beat "pajak" rel 91)
  shot(14, (f) => {
    const hand = eout(ramp(f, 70, 104));
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={120} y={G + 10} w={330} h={720} dim />
        <Desk x={560} y={G + 80} w={520} />
        <Coins x={760} y={G - 222} n={3 + Math.round(hand * 4)} />
        <Human x={330} y={G + 92} s={0.98} {...OFFICIAL} mood="neutral" blink={blinkAt(f, 16)} look={[10, 0]}
          armR={lerp(24, 96, hand)} elbowR={lerp(-30, -18, hand)} armL={-26} />
        <Paper x={lerp(430, 560, hand)} y={G - 380} s={0.78} rot={-6} stamp={f > 96} />
        <Human x={820} y={G + 92} s={0.98} facing={-1} {...BOSS} mood={f > 96 ? "happy" : "worried"} blink={blinkAt(f, 17)} look={[-10, 0]}
          armL={lerp(-30, -118, hand)} elbowL={-40} armR={36} elbowR={-64} sweat={1 - hand} />
        <g transform={`translate(560 340) scale(${pop(f, 86)})`}>
          <rect x={-330} y={-78} width={660} height={156} rx={28} fill="#7dd87d" stroke="#fff" strokeWidth={16} />
          <rect x={-330} y={-78} width={660} height={156} rx={28} fill="#7dd87d" stroke={INK} strokeWidth={8} />
          <text x={0} y={30} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={62} fill="#1d3a1d">potongan pajak ✓</text>
        </g>
        <Vig id="s15" />
      </g>
    );
  }),
  // 16 industri meninggalkan tong kayu: tong kayu pudar vs tangki baja
  shot(15, (f) => {
    const steel = eout(ramp(f, 56, 104));
    return (
      <g>
        <BreweryWall f={f} />
        <Vat x={252} y={G + 20} w={400} h={840} dim />
        <g transform={`translate(252 ${G - 520}) scale(${pop(f, 96)})`}>
          <circle r={62} fill="#e84d4d" stroke="#fff" strokeWidth={14} /><circle r={62} fill="#e84d4d" stroke={INK} strokeWidth={7} />
          <path d="M-32,-32 L32,32 M32,-32 L-32,32" stroke="#fff" strokeWidth={22} strokeLinecap="round" />
        </g>
        {/* tangki baja baru */}
        <g transform={`translate(790 ${G + 30})`} opacity={0.25 + steel * 0.75}>
          <ellipse cx={0} cy={10} rx={240} ry={28} fill="#000" opacity={0.25} />
          {[-130, 130].map((lx) => <rect key={lx} x={lx - 26} y={-150} width={52} height={150} fill="#565c66" stroke={INK} strokeWidth={6} />)}
          <path d={`M-220,-150 L-220,-880 Q-220,-1010 0,-1010 Q220,-1010 220,-880 L220,-150 Q0,-96 -220,-150 Z`}
            fill="#b9c4ce" stroke="#fff" strokeWidth={22} strokeLinejoin="round" />
          <path d={`M-220,-150 L-220,-880 Q-220,-1010 0,-1010 Q220,-1010 220,-880 L220,-150 Q0,-96 -220,-150 Z`}
            fill="#b9c4ce" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <path d="M-150,-900 Q-176,-520 -150,-220" stroke="#eef4f8" strokeWidth={44} fill="none" opacity={0.8} strokeLinecap="round" />
          {[-760, -520, -280].map((ry) => <path key={ry} d={`M-220,${ry} Q0,${ry + 40} 220,${ry}`} stroke="#7d8894" strokeWidth={13} fill="none" />)}
          <circle cx={90} cy={-640} r={54} fill="#8fd0ff" stroke={INK} strokeWidth={8} />
          <path d="M90,-640 L126,-676" stroke={INK} strokeWidth={10} strokeLinecap="round" />
          <rect x={-34} y={-210} width={68} height={90} rx={12} fill="#565c66" stroke={INK} strokeWidth={6} />
        </g>
        <Human x={540} y={G + 96} s={0.94} {...WORKER} mood="happy" blink={blinkAt(f, 18)} look={[10, -6]} armR={122} elbowR={-16} armL={-26} />
        <Vig id="s16" />
      </g>
    );
  }),
  // 17 pelajaran: ring besi di tanah, pegawai menatapnya, tanda bahaya
  shot(16, (f) => (
    <g>
      <Sky id="s17" dusk /><Sun x={880} y={620} /><Cloud x={300} y={220} s={0.85} />
      <StreetRow dusk />
      <BeerPool f={f} y={G + 168} depth={280} />
      <Lamp x={120} y={G + 24} s={0.92} />
      <IronRing x={560} y={G + 128} s={1.7} rot={6} />
      <Human x={300} y={G + 100} s={1.0} {...WORKER} mood="determined" blink={blinkAt(f, 19)} look={[10, 10]} armR={84} elbowR={-24} armL={-30} />
      <g transform={`translate(830 430) scale(${pop(f, 104)})`}>
        <polygon points="0,-150 140,96 -140,96" fill="#ffd94d" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
        <polygon points="0,-150 140,96 -140,96" fill="#ffd94d" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
        <text x={0} y={72} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={150} fill="#3a2a18">!</text>
      </g>
      <Dust f={f} n={18} /><Vig id="s17" />
    </g>
  )),
  // 18 penutup debat: pegawai vs bos vs pabrik (amandemen ricks clips)
  shot(17, (f) => (
    <g>
      <Sky id="s18" dusk /><Sun x={540} y={600} /><Cloud x={250} y={220} s={0.8} />
      <StreetRow dusk />
      <Vat x={540} y={G + 6} w={420} h={800} missingRing={2} dim />
      <IronRing x={540} y={G + 140} s={1.25} rot={5} />
      <Human x={262} y={G + 104} s={0.98} {...WORKER} mood="worried" blink={blinkAt(f, 20)} look={[10, 2]} armR={96} elbowR={-70} armL={-34} />
      <Paper x={368} y={G - 356} s={0.6} rot={12} />
      <Human x={828} y={G + 104} s={0.98} facing={-1} {...BOSS} mood="smug" blink={blinkAt(f, 21)} look={[-12, -6]} armL={-126} elbowL={-30} armR={34} elbowR={-66} />
      <g transform={`translate(540 330) scale(${pop(f, 18)})`}>
        <rect x={-360} y={-82} width={720} height={164} rx={28} fill="#ffd94d" stroke="#fff" strokeWidth={16} />
        <rect x={-360} y={-82} width={720} height={164} rx={28} fill="#ffd94d" stroke={INK} strokeWidth={8} />
        <text x={0} y={32} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={56} fill="#3a2a18">SIAPA PALING SALAH?</text>
      </g>
      {[238, 540, 852].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 620 : 560}) scale(${pop(f, 40 + i * 26)})`}>
          <circle r={46} fill="#fff" stroke="#fff" strokeWidth={12} /><circle r={46} fill="#fff" stroke={INK} strokeWidth={7} />
          <text x={0} y={26} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={68} fill="#c0392b">?</text>
        </g>
      ))}
      <Dust f={f} n={18} /><Vig id="s18" />
    </g>
  )),
];

// Cut lebih sering (±2-3 dtk, amandemen): shot panjang dipecah dua framing statis.
const splitShot = (s: ShotDef): ShotDef[] => {
  const at = Math.floor((s.to - s.from) / 2);
  return [
    { from: s.from, to: s.from + at, render: s.render },
    { from: s.from + at, to: s.to, render: (f, p) => (
      <g transform="translate(-97 -173) scale(1.18)">{s.render(f + at, p)}</g>
    ) },
  ];
};
const shots: ShotDef[] = baseShots.flatMap((s, i) => ([1, 2, 8, 16].includes(i) ? splitShot(s) : [s]));

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#e88a4d" }}>
      <Shots f={f} shots={shots} />
      <Captions f={f} words={WORDS} chunks={CHUNKS} />
    </AbsoluteFill>
  );
};
