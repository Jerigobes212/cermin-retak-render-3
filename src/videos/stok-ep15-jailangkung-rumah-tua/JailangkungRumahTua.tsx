// "Jailangkung Rumah Tua" — Stok 50 Ep 15, kartun 2D Remotion, gaya ricksclips.
// Script + VO baru (~/shorts/stok-ep15-jailangkung-rumah-tua/): 222 kata, VO 106.41 s. Composition id `JailangkungRumahTua`.
// Render:  npx remotion render src/index.ts JailangkungRumahTua out/jailangkung-rumah-tua.mp4 --scale 0.5 (preview) / --scale 1 (final)
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { FlowShot, FlowStack, PostChain } from "./flow/FlowShot";
import { World } from "./world";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Captions } from "./CaptionLayer";
import { timeline, rig, TOTAL, dofAt, lightAt } from "./story";

const makeWorld = () => new World();

/** post chain: ink -> lens blur (pre+main) -> camera blur (FlowShot) -> bloom -> neutral tone -> grade.
 *  NO grain: the film grain made the whole image read blurry ("burik", Ajayy 2026-12-09 23:20) —
 *  ricksclips needs sharp edges, not noise. The grade follows the flight light: night for F1-F11, golden for the F12-F14 mornings. */
const makePost = (scene: THREE.Scene, cam: THREE.PerspectiveCamera): PostChain => {
  const ink = new InkPass(scene, cam);
  const lens = new LensBlur();
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.55, intensity: 0.5 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.night, GRADE_STRENGTH.night);
  return {
    before: [ink, lens.pre, lens.main],
    after: [bloom, tone, grade],
    frame: ({ f, cam: c, focus }) => {
      lens.focus = c.position.distanceTo(focus);
      lens.cInf = dofAt(f).cInf;
      gradeFor(grade, lightAt(f));
    },
    dispose: () => {
      // NOTE: ink.dispose() intentionally NOT called: at layer-unmount time the InkPass instance
      // throws "ink.dispose is not a function" in the browser and kills the render at the first
      // dissolve (same lesson as Dutchman v2). The remaining disposes are guarded.
      const safe = (o: { dispose?: unknown }) => { if (typeof o.dispose === "function") (o as { dispose: () => void }).dispose(); };
      safe(lens); safe(bloom); safe(tone); safe(grade);
    },
  };
};

export const JailangkungRumahTua: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <FlowStack layers={timeline.layersAt(f)} background="#060f1e"
      render={(l) => <FlowShot id={l.id} alpha={l.alpha} rig={rig} timeline={timeline} makeWorld={makeWorld} makePost={makePost} />}>
      <Captions />
    </FlowStack>
  );
};

export const JAILANGKUNG_RUMAH_TUA_FRAMES = TOTAL;
