import { useId, useState, type FormEvent, type RefObject } from "react";
import { findNameProblem, type Court } from "../queue/rules.ts";

type Props = {
  courtTitle: string;
  court: Court;
  dialogRef: RefObject<HTMLDialogElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  onCreate: (name: string) => void;
};

export function AddTeamDialog({ courtTitle, court, dialogRef, inputRef, onCreate }: Props) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const id = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = findNameProblem(court, name);
    setProblem(found);
    if (found) {
      inputRef.current?.focus();
      return;
    }
    onCreate(name);
    close();
  }

  // Do not reset in the browser's close event. It arrives late, and would erase what
  // someone has started typing if they reopen the pop-up quickly.
  function close() {
    dialogRef.current?.close();
    reset();
  }

  function reset() {
    setName("");
    setProblem(null);
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={`${id}-title`} onCancel={reset}>
      <form onSubmit={submit}>
        <h3 id={`${id}-title`}>Add team to {courtTitle}</h3>
        <label htmlFor={`${id}-name`}>Team name</label>
        <input
          id={`${id}-name`}
          ref={inputRef}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setProblem(null);
          }}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          aria-invalid={problem !== null}
          aria-describedby={`${id}-problem`}
        />
        <p className="problem" id={`${id}-problem`} role="alert">
          {problem}
        </p>
        <div className="choices">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Create
          </button>
        </div>
      </form>
    </dialog>
  );
}
