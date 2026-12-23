import { useEffect, useId, useRef } from "react";

type Props = { name: string; onRemove: () => void; onClose: () => void };

export function RemoveTeamDialog({ name, onRemove, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  // The browser's own close event arrives late, and by then someone may have tapped
  // another x. So the buttons report the close themselves; onClose covers Escape.
  function close() {
    dialog.current?.close();
    onClose();
  }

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
