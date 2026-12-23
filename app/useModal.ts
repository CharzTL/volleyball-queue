import { useEffect, useRef } from "react";

/**
 * For a pop-up that is open for as long as it is on the page.
 * Put `dialog` on the <dialog>, and also pass it onClose, which covers Escape.
 */
export function useModal(onClose: () => void) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  // The browser's own close event arrives late, and by then someone may have opened
  // another pop-up. So buttons call this, which reports the close straight away.
  function close() {
    dialog.current?.close();
    onClose();
  }

  return { dialog, close };
}
