"use client";

import { useRef, useState } from "react";
import {
  addTeam,
  emptyCourt,
  recordWin,
  removeTeam,
  type Court,
  type PlayingTeam,
} from "../queue/rules.ts";
import { AddTeamDialog } from "./AddTeamDialog.tsx";
import { ModifyDialog } from "./ModifyDialog.tsx";
import { RemoveTeamDialog } from "./RemoveTeamDialog.tsx";
import { SLIDE_MS, useSlide } from "./useSlide.ts";

export function CourtView({ title }: { title: string }) {
  const [court, setCourt] = useState<Court>(emptyCourt);
  const [teamToRemove, setTeamToRemove] = useState<string | null>(null);
  const [isModifying, setIsModifying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const teams = useRef<HTMLDivElement>(null);
  const addDialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const rememberPlaces = useSlide(teams, court);

  function change(next: Court) {
    rememberPlaces();
    setCourt(next);
  }

  function win(name: string) {
    if (isPaused) return;
    change(recordWin(court, name));
    // An accidental second tap must not land on the next game.
    setIsPaused(true);
    setTimeout(() => setIsPaused(false), SLIDE_MS);
  }

  function openAddTeam() {
    addDialog.current?.showModal();
    // Phones open the keyboard only if we focus the field during the tap itself.
    nameInput.current?.focus();
  }

  const { top, bottom, waiting } = court;
  const canWin = top !== null && bottom !== null;

  function place(team: PlayingTeam | null, isFirstEmpty: boolean) {
    if (team) {
      return (
        <div className="playing team" key={team.name} data-team={team.name}>
          <RemoveButton name={team.name} onClick={() => setTeamToRemove(team.name)} />
          <span className="name">{team.name}</span>
          <span className={`wins wins-${team.wins}`}>
            {team.wins}
            <span className="for-screen-readers">{team.wins === 1 ? " win" : " wins"}</span>
          </span>
          <button
            className="win"
            aria-label={`+1 win for ${team.name}`}
            disabled={!canWin}
            aria-disabled={isPaused || undefined}
            onClick={() => win(team.name)}
          >
            +1 win
          </button>
        </div>
      );
    }
    if (!isFirstEmpty) return <div className="empty-place" />;
    return (
      <button className="empty-place" onClick={openAddTeam}>
        <PlusIcon />
        {top || bottom ? "Add a team" : "Add the first team"}
      </button>
    );
  }

  const isEmpty = top === null && bottom === null;

  return (
    <section className="court" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button className="add" aria-label={`Add team to ${title}`} onClick={openAddTeam}>
          <PlusIcon />
        </button>
      </header>

      <div ref={teams}>
        <div className="floor">
          {place(top, true)}
          <div className="net" />
          {place(bottom, top !== null)}
        </div>

        {waiting.length > 0 && (
          <>
            <p className="divider">{waiting.length} waiting</p>
            <ol className="waiting">
              {waiting.map((name) => (
                <li className="waiting-row team" key={name} data-team={name}>
                  <RemoveButton name={name} onClick={() => setTeamToRemove(name)} />
                  <span className="name">{name}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {!isEmpty && (
        <button
          className="open-modify"
          aria-label={`Modify ${title}`}
          onClick={() => setIsModifying(true)}
        >
          Modify
        </button>
      )}

      <AddTeamDialog
        courtTitle={title}
        court={court}
        dialogRef={addDialog}
        inputRef={nameInput}
        onCreate={(name) => change(addTeam(court, name))}
      />
      {teamToRemove !== null && (
        <RemoveTeamDialog
          key={teamToRemove}
          name={teamToRemove}
          onRemove={() => change(removeTeam(court, teamToRemove))}
          onClose={() => setTeamToRemove(null)}
        />
      )}
      {isModifying && (
        <ModifyDialog
          courtTitle={title}
          court={court}
          onDone={change}
          onClose={() => setIsModifying(false)}
        />
      )}
    </section>
  );
}

function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button className="remove" aria-label={`Remove ${name}`} onClick={onClick}>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <path d="M1.5 1.5l9 9m0-9l-9 9" />
      </svg>
    </button>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <path d="M7 1v12M1 7h12" />
    </svg>
  );
}
