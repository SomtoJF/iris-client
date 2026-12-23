// The Autopilot avatar: Avatar Studio's Nerd (purple, square glasses, blush, gloss), drawn by the studio's own
// engine (avatar-engine.ts). It writes on its clipboard while Autopilot runs and falls asleep when it's paused.
// Mood changes use the studio's "bring" transition: the clipboard tucks away and the z's come out of the body.
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { computeFrame, defaultConfig, LAYOUTS, renderSVG, SHAPES } from "./avatar-engine";

const NERD = (() => {
  const c = defaultConfig("nerd");
  Object.assign(c, SHAPES.find((s: { id: string }) => s.id === "nerd")?.defaults ?? {});
  return { ...c, layout: "bare", box: { ...LAYOUTS.bare.box } };
})();

export type AvatarMood = "working" | "asleep" | "steady";

export function IrisAvatar({ mood, size = 72, className }: { mood: AvatarMood; size?: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const reduced = !!useReducedMotion();
  // The clock lives in a ref so a mood change keeps the time running and can blend from the old mood.
  const clock = useRef({ t: 0, mood, prev: null as AvatarMood | null, at: 0 });

  useEffect(() => {
    const c = clock.current;
    if (c.mood !== mood) { c.prev = c.mood; c.mood = mood; c.at = c.t; }
  }, [mood]);

  useEffect(() => {
    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const c = clock.current;
      c.t += Math.min(0.1, (now - last) / 1000);
      last = now;
      const fr = computeFrame(NERD, { t: c.t, mood: c.mood, prev: c.prev, since: c.t - c.at, reaction: null, pointer: null, reduced, seed: 1 });
      if (el.current) el.current.innerHTML = renderSVG(NERD, fr, { uid: "autopilot", size });
      // Under reduced motion one frame per mood is enough.
      if (!reduced || c.t - c.at < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [reduced, size, mood]);

  return <span ref={el} aria-hidden className={className} style={{ display: "block", width: size, height: size }} />;
}
