import { useEffect, useRef, useState } from 'react';

/**
 * Protects typed work in a modal. Every way of leaving (Escape, the × button,
 * Cancel) goes through `requestClose`, which asks first when the form is dirty.
 */
export function useDiscardGuard(open: boolean, dirty: boolean, onClose: () => void) {
  const [confirming, setConfirming] = useState(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const requestClose = () => {
    if (dirtyRef.current) setConfirming(true);
    else closeRef.current();
  };
  const requestRef = useRef(requestClose);
  requestRef.current = requestClose;

  useEffect(() => {
    if (!open) {
      setConfirming(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return {
    requestClose,
    confirming,
    keepEditing: () => setConfirming(false),
    discard: () => {
      setConfirming(false);
      closeRef.current();
    },
  };
}

/** The "discard?" question, drawn in the TVA dossier style. */
export function DiscardBar({
  label,
  onKeep,
  onDiscard,
}: {
  label: string;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#B8732A] bg-[#B8732A]/10 px-4 py-3"
    >
      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#8C541A]">
        {label} // UNSAVED ENTRIES WILL BE LOST
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          autoFocus
          onClick={onKeep}
          className="bureau-btn-secondary px-4 py-2 font-mono text-xs font-semibold uppercase"
        >
          Keep Editing
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-[#823628] bg-[#A64B3A] px-4 py-2 font-mono text-xs font-bold uppercase text-[#FBF5E9] hover:bg-[#8E3E2F]"
        >
          Discard
        </button>
      </div>
    </div>
  );
}
