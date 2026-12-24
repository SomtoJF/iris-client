import { useEffect, useId, useRef } from "react";
import { computeFrame, defaultConfig, LAYOUTS, renderSVG, SHAPES } from "../../../redesign/src/v2/avatar-engine";

type Mood = "working" | "asleep";

const SIZE = 72;
const NERD = {
  ...defaultConfig("nerd"),
  ...SHAPES.find(({ id }) => id === "nerd")?.defaults,
  layout: "bare",
  box: { ...LAYOUTS.bare.box },
};

export default function IrisAvatar({ enabled }: { enabled: boolean }) {
  const uid = useId();
  const element = useRef<HTMLSpanElement>(null);
  const mood: Mood = enabled ? "working" : "asleep";
  const clock = useRef({ time: 0, mood, previous: null as Mood | null, changedAt: 0 });

  useEffect(() => {
    const avatar = element.current;
    if (!avatar) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state = clock.current;
    if (state.mood !== mood) {
      state.previous = state.mood;
      state.mood = mood;
      state.changedAt = state.time;
    }

    let animation = 0;
    let last = performance.now();

    const draw = (now: number) => {
      state.time += Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;

      if (motion.matches) state.previous = null;
      const frame = computeFrame(NERD, {
        t: state.time,
        mood,
        prev: state.previous,
        since: state.time - state.changedAt,
        reaction: null,
        pointer: null,
        reduced: motion.matches,
        seed: 1,
      });
      // SVG comes from the local avatar engine using fixed artwork and a React-generated ID.
      avatar.innerHTML = renderSVG(NERD, frame, { uid, size: SIZE });
      if (!motion.matches) animation = requestAnimationFrame(draw);
    };

    function restart() {
      cancelAnimationFrame(animation);
      last = performance.now();
      draw(last);
    }

    restart();
    motion.addEventListener("change", restart);
    return () => {
      motion.removeEventListener("change", restart);
      cancelAnimationFrame(animation);
    };
  }, [mood, uid]);

  return <span ref={element} aria-hidden className="pointer-events-none block size-[72px] shrink-0" />;
}
