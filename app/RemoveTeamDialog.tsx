import { useId } from "react";
import { useModal } from "./useModal.ts";

type Props = { name: string; onRemove: () => void; onClose: () => void };

export function RemoveTeamDialog({ name, onRemove, onClose }: Props) {
  const { dialog, close } = useModal(onClose);
  const titleId = useId();

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose}>
      <h3 id={titleId}>Remove {name}?</h3>
      <div className="choices">
        <button onClick={close}>Cancel</button>
        <button
          className="danger"
          onClick={() => {
            onRemove();
            close();
          }}
        >
          Remove
        </button>
      </div>
    </dialog>
  );
}
