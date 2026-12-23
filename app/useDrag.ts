import { useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from "react";

type Handlers = {
  onStart: () => void;
  /** The team is now over this position. 0 is the top place. */
  onPosition: (name: string, position: number) => void;
  /** `dropped` is false if the drag was interrupted and should be undone. */
  onEnd: (dropped: boolean) => void;
};

type Drag = {
  pointerId: number; // Ignore any other finger.
  name: string;
  row: HTMLElement;
  position: number;
  pointerY: number;
  grabbedAt: number; // How far down the row the finger is.
  // Where the positions are, measured from the top of the list's content.
  top: number;
  bottom: number;
  centers: number[];
  scrollTimer: number;
};

const SCROLL_EDGE = 36; // Dragging this close to the end of a long list scrolls it.
const SCROLL_SPEED = 7;

/**
 * Drags rows marked with data-team up and down inside a scrolling list.
 * Spread the result of `grip(name)` onto the part of the row people drag by.
 * It only reports positions: the queue rules decide what a move means.
 */
export function useDrag(list: RefObject<HTMLElement | null>, handlers: Handlers) {
  const current = useRef<Drag | null>(null);

  function start(event: PointerEvent<HTMLElement>, name: string) {
    const box = list.current;
    const row = event.currentTarget.closest<HTMLElement>("[data-team]");
    if (!box || !row || current.current || !event.isPrimary || event.button !== 0) return;

    // Keep receiving this finger's movements wherever it goes.
    event.currentTarget.setPointerCapture(event.pointerId);

    const rows = [...box.querySelectorAll<HTMLElement>("[data-team]")];
    rows.forEach((each) => each.getAnimations().forEach((slide) => slide.cancel()));
    const contentTop = box.getBoundingClientRect().top - box.scrollTop;
    const places = rows.map((each) => each.getBoundingClientRect());

    current.current = {
      pointerId: event.pointerId,
      name,
      row,
      position: rows.indexOf(row),
      pointerY: event.clientY,
      grabbedAt: event.clientY - row.getBoundingClientRect().top,
      top: places[0].top - contentTop,
      bottom: places[places.length - 1].bottom - contentTop,
      centers: places.map((place) => (place.top + place.bottom) / 2 - contentTop),
      scrollTimer: requestAnimationFrame(scrollNearEdge),
    };
    row.dataset.dragging = "";
    handlers.onStart();
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (current.current?.pointerId !== event.pointerId) return;
    current.current.pointerY = event.clientY;
    update();
  }

  function update() {
    const drag = current.current;
    const box = list.current;
    if (!drag || !box) return;
    followFinger();

    const y = drag.pointerY - box.getBoundingClientRect().top + box.scrollTop;
    const distances = drag.centers.map((center) => Math.abs(center - y));
    const position = distances.indexOf(Math.min(...distances));
    if (position === drag.position) return;
    drag.position = position;
    handlers.onPosition(drag.name, position);
  }

  function followFinger() {
    const drag = current.current;
    const box = list.current;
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
    const drag = current.current;
    const box = list.current;
    if (!drag || !box) return;
    const { top, bottom } = box.getBoundingClientRect();
    const before = box.scrollTop;
    if (drag.pointerY < top + SCROLL_EDGE) box.scrollTop -= SCROLL_SPEED;
    if (drag.pointerY > bottom - SCROLL_EDGE) box.scrollTop += SCROLL_SPEED;
    if (box.scrollTop !== before) update();
    drag.scrollTimer = requestAnimationFrame(scrollNearEdge);
  }

  function end(event: PointerEvent<HTMLElement>, dropped: boolean) {
    const drag = current.current;
    if (drag?.pointerId !== event.pointerId) return;
    current.current = null;
    cancelAnimationFrame(drag.scrollTimer);
    handlers.onEnd(dropped);
    drag.row.style.transform = "";
    delete drag.row.dataset.dragging;
  }

  // When the other rows make room, the dragged row's own place moves too.
  useLayoutEffect(followFinger);

  useEffect(
    () => () => {
      if (current.current) cancelAnimationFrame(current.current.scrollTimer);
      current.current = null;
    },
    [],
  );

  return function grip(name: string) {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => start(event, name),
      onPointerMove: move,
      onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, true),
      onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, false),
      onLostPointerCapture: (event: PointerEvent<HTMLElement>) => end(event, false),
    };
  };
}
