import type { Chapter } from "@/lib/content/schema";

/** Camera keyframes for the connectivity story (no Three.js dependency). */
export interface Keyframe {
  target: [number, number];
  dist: number;
  polar: number;
  azimuth: number;
  route: number;
  labels: string[];
  zones: string[];
  /** route ids emphasised in this chapter (empty = all routes at normal weight) */
  routes: string[];
  focus: string;
  /** regional overview: every published location is a label candidate (chapter labels list contains "*") */
  overview: boolean;
}

/** Wide regional opening shot before Chapter 01. */
export const INTRO_KEY: Keyframe = { target: [67.5, 24.62], dist: 128, polar: 20, azimuth: 0, route: 0, labels: ["gharo", "karachi", "thatta"], zones: [], routes: [], focus: "", overview: false };

export function chapterKeyframes(chapters: Chapter[], mobile: boolean): Keyframe[] {
  return [
    // phones: frame north of Gharo so its marker sits below the intro headline, not under the text
    // (the terrain ends ~45 km north of Gharo, so a tighter shot is the only way to lower it on a tall screen)
    mobile ? { ...INTRO_KEY, target: [67.585, 24.97] as [number, number], dist: 74, polar: 14 } : INTRO_KEY,
    ...chapters.map((c) => ({
      target: [c.targetLng, c.targetLat] as [number, number],
      dist: mobile ? c.mobileDistance || c.distance * 1.35 : c.distance,
      polar: c.polar,
      azimuth: c.azimuth,
      route: c.route,
      labels: c.labels.filter((l) => l !== "*"),
      zones: c.zones,
      routes: c.routes ?? [],
      focus: c.focusLocationId,
      overview: c.labels.includes("*"),
    })),
  ];
}
