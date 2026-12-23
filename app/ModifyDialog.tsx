import { useId, useLayoutEffect, useRef, useState } from "react";
import { moveTeam, setWins, type Court, type PlayingTeam } from "../queue/rules.ts";
import { useModal } from "./useModal.ts";
import { useSlide } from "./useSlide.ts";

type Props = {
  courtTitle: string;
  court: Court;
  onDone: (changed: Court) => void;
  onClose: () => void;
};

type Direction = "up" | "down";

export function ModifyDialog({ courtTitle, court, onDone, onClose }: Props) {
  // Everything here changes the draft. The real court changes only on Done.
  const [draft, setDraft] = useState(court);
  const [lastMove, setLastMove] = useState<{ name: string; direction: Direction } | null>(null);
  const { dialog, close } = useModal(onClose);
  const rememberPlaces = useSlide(dialog, draft);
  const titleId = useId();
  const arrows = useRef(new Map<string, HTMLButtonElement>());

  const { top, bottom, waiting } = draft;
  const playing = [top, bottom].filter((team) => team !== null);
  const names = [...playing.map((team) => team.name), ...waiting];

  // A team that moves on or off the court is redrawn, which would lose a keyboard
  // user's place. Put it back on the same arrow, or the other one at the end of the list.
  useLayoutEffect(() => {
    if (!lastMove) return;
    const { name, direction } = lastMove;
    const same = arrows.current.get(`${direction} ${name}`);
    const other = arrows.current.get(`${direction === "up" ? "down" : "up"} ${name}`);
    (same?.disabled ? other : same)?.focus();
  }, [lastMove]);

  function move(name: string, direction: Direction) {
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

  function row(name: string, team?: PlayingTeam) {
    return (
      <div className="edit-row team" key={name} data-team={name}>
        <span className="name">{name}</span>
        {team && (
          <div className="set-wins" role="group" aria-label={`Wins for ${name}`}>
            {([0, 1] as const).map((wins) => (
              <button
                key={wins}
                aria-pressed={team.wins === wins}
                onClick={() => setDraft(setWins(draft, name, wins))}
              >
                {wins}
              </button>
            ))}
          </div>
        )}
        {arrow(name, "up")}
        {arrow(name, "down")}
      </div>
    );
  }

  const position = lastMove ? names.indexOf(lastMove.name) + 1 : 0;

  return (
    <dialog className="modify" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
      <h3 id={titleId}>Modify {courtTitle}</h3>

      <div className="edit-list">
        <div className="floor">
          {top ? row(top.name, top) : <div className="empty-place" />}
          <div className="net" />
          {bottom ? row(bottom.name, bottom) : <div className="empty-place" />}
        </div>
        {waiting.length > 0 && (
          <>
            <p className="divider">{waiting.length} waiting</p>
            <div className="waiting">{waiting.map((name) => row(name))}</div>
          </>
        )}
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
    </dialog>
  );
}
