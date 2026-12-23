import { useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from "react";

type Handlers = {
  onStart: () => void;
  /** The team is now over this position. 0 is the top place. */
  onPosition: (name: string, position: number) => void;
  /** `dropped` is false if the drag was interrupted and should be undone. */
  onEnd: (dropped: boolean) => void;
};

/** A finger resting on a row. It becomes a drag if it stays still, or a scroll if not. */
type Press = { pointerId: number; x: number; y: number; timer: number };

type Drag = {
  pointerId: number; // Ignore any other finger.
  name: string;
  row: HTMLElement;
  position: number;
  pointerY: number;
  grabbedAt: number; // How far down the row the finger is.
  // Where the positions are, measured from the top of the scrolling content.
  top: number;
  bottom: number;
  centers: number[];
  scrollTimer: number;
};

const HOLD_MS = 120; // 200 felt slow on a phone. Much less, and slow swipes lift teams.
const HOLD_WOBBLE = 8; // A still finger can move this many pixels.
const SCROLL_EDGE = 90; // Dragging this close to the top or bottom scrolls. Covers the pinned buttons.
const SCROLL_SPEED = 7;

/**
 * Drags rows marked with data-team up and down inside a scrolling area.
 * Spread the result of `dragRow(name)` onto each row. A mouse drags straight away, and
 * so does a finger on the .grip. A finger elsewhere must hold first, so swipes scroll.
 * It only reports positions: the queue rules decide what a move means.
 */
export function useDrag(area: RefObject<HTMLElement | null>, handlers: Handlers) {
  const pressed = useRef<Press | null>(null);
  const dragging = useRef<Drag | null>(null);
  const latest = useRef(handlers);

  function press(event: PointerEvent<HTMLElement>, name: string) {
    const target = event.target as Element;
    if (pressed.current || dragging.current || !event.isPrimary || event.button !== 0) return;
    if (target.closest("button")) return;

    const row = event.currentTarget;
    const { pointerId, clientX: x, clientY: y } = event;
    if (event.pointerType !== "touch" || target.closest(".grip")) {
      lift(row, name, pointerId, y);
      return;
    }
    const timer = window.setTimeout(() => {
      pressed.current = null;
      lift(row, name, pointerId, y);
    }, HOLD_MS);
    pressed.current = { pointerId, x, y, timer };
  }

  function cancelPress() {
    if (pressed.current) clearTimeout(pressed.current.timer);
    pressed.current = null;
  }

  function lift(row: HTMLElement, name: string, pointerId: number, pointerY: number) {
    const box = area.current;
    if (!box || !row.isConnected) return;
    // Keep receiving this finger's movements wherever it goes.
    row.setPointerCapture(pointerId);

    const rows = [...box.querySelectorAll<HTMLElement>("[data-team]")];
    rows.forEach((each) => each.getAnimations().forEach((slide) => slide.cancel()));
    const contentTop = box.getBoundingClientRect().top - box.scrollTop;
    const places = rows.map((each) => each.getBoundingClientRect());

    dragging.current = {
      pointerId,
      name,
      row,
      position: rows.indexOf(row),
      pointerY,
      grabbedAt: pointerY - row.getBoundingClientRect().top,
      top: places[0].top - contentTop,
      bottom: places[places.length - 1].bottom - contentTop,
      centers: places.map((place) => (place.top + place.bottom) / 2 - contentTop),
      scrollTimer: requestAnimationFrame(scrollNearEdge),
    };
    row.dataset.dragging = "";
    latest.current.onStart();
  }

  function move(event: PointerEvent<HTMLElement>) {
    const waiting = pressed.current;
    if (waiting?.pointerId === event.pointerId) {
      const moved = Math.hypot(event.clientX - waiting.x, event.clientY - waiting.y);
      if (moved > HOLD_WOBBLE) cancelPress();
      return;
    }
    if (dragging.current?.pointerId !== event.pointerId) return;
    dragging.current.pointerY = event.clientY;
    update();
  }

  function update() {
    const drag = dragging.current;
    const box = area.current;
    if (!drag || !box) return;
    followFinger();

    const y = drag.pointerY - box.getBoundingClientRect().top + box.scrollTop;
    const distances = drag.centers.map((center) => Math.abs(center - y));
    const position = distances.indexOf(Math.min(...distances));
    if (position === drag.position) return;
    drag.position = position;
    latest.current.onPosition(drag.name, position);
  }

  function followFinger() {
    const drag = dragging.current;
    const box = area.current;
    if (!drag || !box) return;
    drag.row.style.transform = "none";
    const contentTop = box.getBoundingClientRect().top - box.scrollTop;
    const place = drag.row.getBoundingClientRect();
    const wanted = drag.pointerY - drag.grabbedAt - contentTop;
    // Stay inside the list, or it would keep growing and scrolling.
    const y = Math.max(drag.top, Math.min(wanted, drag.bottom - place.height));
    drag.row.style.transform = `translateY(${y - (place.top - contentTop)}px)`;
  }

  function scrollNearEdge() {
    const drag = dragging.current;
    const box = area.current;
    if (!drag || !box) return;
    const { top, bottom } = box.getBoundingClientRect();
    const before = box.scrollTop;
    if (drag.pointerY < top + SCROLL_EDGE) box.scrollTop -= SCROLL_SPEED;
    if (drag.pointerY > bottom - SCROLL_EDGE) box.scrollTop += SCROLL_SPEED;
    if (box.scrollTop !== before) update();
    drag.scrollTimer = requestAnimationFrame(scrollNearEdge);
  }

  function end(event: PointerEvent<HTMLElement>, dropped: boolean) {
    if (pressed.current?.pointerId === event.pointerId) cancelPress();
    const drag = dragging.current;
    if (drag?.pointerId !== event.pointerId) return;
    dragging.current = null;
    cancelAnimationFrame(drag.scrollTimer);
    latest.current.onEnd(dropped);
    drag.row.style.transform = "";
    delete drag.row.dataset.dragging;
  }

  useLayoutEffect(() => {
    latest.current = handlers;
    // When the other rows make room, the dragged row's own place moves too.
    followFinger();
  });

  useEffect(() => {
    // Once a team is lifted, the same finger must not also scroll. The browser only
    // allows this from a listener that was added before the touch and is not passive.
    const box = area.current;
    const stopScroll = (event: TouchEvent) => {
      if (dragging.current && event.cancelable) event.preventDefault();
    };
    box?.addEventListener("touchmove", stopScroll, { passive: false });
    return () => {
      box?.removeEventListener("touchmove", stopScroll);
      cancelPress();
      if (dragging.current) cancelAnimationFrame(dragging.current.scrollTimer);
      dragging.current = null;
    };
  }, []);

  return function dragRow(name: string) {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => press(event, name),
      onPointerMove: move,
      onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, true),
      onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, false),
      onLostPointerCapture: (event: PointerEvent<HTMLElement>) => {
        // Lifting moves the finger from the part it touched to the whole row, which
        // reports a loss for that part. Only losing the row itself ends the drag.
        if (event.target === event.currentTarget) end(event, false);
      },
      // Android opens a menu on a long press.
      onContextMenu: (event: { preventDefault: () => void }) => {
        if (pressed.current || dragging.current) event.preventDefault();
      },
    };
  };
}
