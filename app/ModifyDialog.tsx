import { useId, useLayoutEffect, useRef, useState } from "react";
import { moveTeam, setWins, type Court } from "../queue/rules.ts";
import { useDrag } from "./useDrag.ts";
import { useModal } from "./useModal.ts";
import { useSlide } from "./useSlide.ts";

type Props = {
  courtTitle: string;
  court: Court;
  onDone: (changed: Court) => void;
  onClose: () => void;
};

type Direction = "up" | "down";

function namesInOrder({ top, bottom, waiting }: Court): string[] {
  const playing = [top, bottom].filter((team) => team !== null);
  return [...playing.map((team) => team.name), ...waiting];
}

export function ModifyDialog({ courtTitle, court, onDone, onClose }: Props) {
  // Everything here changes the draft. The real court changes only on Done.
  const [draft, setDraft] = useState(court);
  const [lastMove, setLastMove] = useState<{ name: string; direction: Direction } | null>(null);
  const [dragOrder, setDragOrder] = useState<string[] | null>(null);
  const draftBeforeDrag = useRef(draft);
  const { dialog, close } = useModal(onClose);
  const list = useRef<HTMLDivElement>(null);
  const rememberPlaces = useSlide(list, draft);
  const titleId = useId();
  const arrows = useRef(new Map<string, HTMLButtonElement>());

  const { top, bottom, waiting } = draft;
  const names = namesInOrder(draft);

  const dragRow = useDrag(dialog, {
    onStart() {
      draftBeforeDrag.current = draft;
      setDragOrder(names);
    },
    // Always work from the court before the drag. Teams that are only passed over,
    // or that go off the court and come back, then keep their wins.
    onPosition(name, position) {
      rememberPlaces();
      setDraft(moveTeam(draftBeforeDrag.current, name, position));
    },
    onEnd(dropped) {
      rememberPlaces();
      setDraft((latest) => ({ ...(dropped ? latest : draftBeforeDrag.current) }));
      setDragOrder(null);
    },
  });

  // Moving a row can lose a keyboard user's place. Put it back on the same arrow, or
  // on the other one at the end of the list.
  useLayoutEffect(() => {
    if (!lastMove) return;
    const { name, direction } = lastMove;
    const same = arrows.current.get(`${direction} ${name}`);
    const other = arrows.current.get(`${direction === "up" ? "down" : "up"} ${name}`);
    (same?.disabled ? other : same)?.focus();
  }, [lastMove]);

  function move(name: string, direction: Direction) {
    if (dragOrder) return;
    rememberPlaces();
    setDraft(moveTeam(draft, name, names.indexOf(name) + (direction === "up" ? -1 : 1)));
    setLastMove({ name, direction });
  }

  function arrow(name: string, direction: Direction) {
    const key = `${direction} ${name}`;
    const end = direction === "up" ? names[0] : names[names.length - 1];
    return (
      <button
        className="arrow"
        aria-label={`Move ${name} ${direction}`}
        disabled={name === end}
        onClick={() => move(name, direction)}
        ref={(button) => {
          if (button) arrows.current.set(key, button);
          return () => {
            if (arrows.current.get(key) === button) arrows.current.delete(key);
          };
        }}
      >
        <svg viewBox="0 0 14 14" width="16" height="16" aria-hidden="true">
          <path d={direction === "up" ? "M2 9.5l5-5 5 5" : "M2 4.5l5 5 5-5"} />
        </svg>
      </button>
    );
  }

  function row(name: string) {
    const team = [top, bottom].find((playing) => playing?.name === name);
    const place = team && (team === top ? "on-court top-place" : "on-court bottom-place");
    return (
      <div
        className={`edit-row team ${place ?? ""}`}
        key={name}
        data-team={name}
        // The list is one grid. The court and the divider take its first four rows.
        style={team ? undefined : { gridRow: 5 + waiting.indexOf(name) }}
        {...(names.length > 1 && dragRow(name))}
      >
        {/* Hidden from screen readers, which have the arrows. */}
        <span className="grip" aria-hidden="true">
          <svg viewBox="0 0 10 16" width="10" height="16">
            <path d="M2 2h0M8 2h0M2 8h0M8 8h0M2 14h0M8 14h0" />
          </svg>
        </span>
        <span className="name">{name}</span>
        {arrow(name, "up")}
        {arrow(name, "down")}
        {team && (
          <div className="set-wins" role="group" aria-label={`Wins for ${name}`}>
            <span aria-hidden="true">Wins</span>
            {([0, 1] as const).map((wins) => (
              <button
                key={wins}
                aria-pressed={team.wins === wins}
                onClick={() => !dragOrder && setDraft(setWins(draft, name, wins))}
              >
                {wins}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const position = lastMove ? names.indexOf(lastMove.name) + 1 : 0;

  return (
    <dialog className="modify" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
      <div className="modify-box">
        <h3 id={titleId}>Modify {courtTitle}</h3>

        <div className="edit-list" ref={list}>
          <div className="floor" />
          <div className="net" />
          {!top && <div className="empty-place top-place" />}
          {!bottom && <div className="empty-place bottom-place" />}
          {waiting.length > 0 && <p className="divider">{waiting.length} waiting</p>}
          {/* During a drag the rows only change place on screen. Moving them in the page
              itself could make a phone lose track of the finger. */}
          {(dragOrder ?? names).map(row)}
        </div>

        <p className="for-screen-readers" role="status">
          {lastMove &&
            `${lastMove.name} is ${position <= 2 ? "playing" : `number ${position - 2} waiting`}`}
        </p>

        <div className="choices">
          <button onClick={close}>Cancel</button>
          <button
            className="primary"
            onClick={() => {
              onDone(draft);
              close();
            }}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
