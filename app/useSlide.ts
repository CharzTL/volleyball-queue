import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Court } from "../queue/rules.ts";

export const SLIDE_MS = 400;

/**
 * Slides teams from their old places to their new ones when the court changes.
 * Call the returned function just before changing the court. Once the new court is
 * drawn, each team is moved back to where it was and slid to where it belongs.
 */
export function useSlide(container: RefObject<HTMLElement | null>, court: Court) {
  const oldPlaces = useRef<Map<string, DOMRect> | null>(null);

  const findTeams = () =>
    container.current?.querySelectorAll<HTMLElement>("[data-team]") ?? [];

  useLayoutEffect(() => {
    const before = oldPlaces.current;
    oldPlaces.current = null;
    if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timing = { duration: SLIDE_MS, easing: "cubic-bezier(0.3, 0, 0.1, 1)" };
    for (const team of findTeams()) {
      // This one is following a finger.
      if (team.dataset.dragging !== undefined) continue;
      // After quick taps a team may still be sliding. Stop that before measuring.
      team.getAnimations().forEach((slide) => slide.cancel());
      const from = before.get(team.dataset.team ?? "");
      if (!from) {
        team.animate([{ opacity: 0 }, { opacity: 1 }], timing);
        continue;
      }
      const to = team.getBoundingClientRect();
      const x = from.left - to.left;
      const y = from.top - to.top;
      if (x === 0 && y === 0) continue;
      team.animate(
        [
          { transform: `translate(${x}px, ${y}px)`, zIndex: 1 },
          { transform: "none", zIndex: 1 },
        ],
        timing,
      );
    }
  }, [court]);

  return function rememberPlaces() {
    oldPlaces.current = new Map(
      [...findTeams()].map((team) => [team.dataset.team ?? "", team.getBoundingClientRect()]),
    );
  };
}
