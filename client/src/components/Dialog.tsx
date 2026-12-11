import { ReactNode, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared modal shell.
 * - Escape, the × button or a click outside asks to close.
 * - When `dirty` is true, closing asks first so typed work is never lost silently.
 * - Tab stays inside the dialog; focus returns to the opener on close.
 */
export function Dialog({
  title,
  description,
  onClose,
  children,
  footer,
  width = 'max-w-2xl',
  dirty = false,
  discardLabel = 'Discard your changes?',
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Pass a function to get the guarded close, so a Cancel button asks before discarding too. */
  footer?: ReactNode | ((requestClose: () => void) => ReactNode);
  width?: string;
  dirty?: boolean;
  discardLabel?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [confirming, setConfirming] = useState(false);

  // Parents pass new callbacks each render; read the latest through refs so the
  // mount effect runs once and never steals focus while someone types.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const requestClose = () => {
    if (dirtyRef.current) setConfirming(true);
    else closeRef.current();
  };
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('form input, form select, form textarea')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && ref.current) {
        const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.offsetParent !== null
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);

  // Move focus to the safe choice when the discard question appears.
  useEffect(() => {
    if (confirming) ref.current?.querySelector<HTMLElement>('[data-keep-editing]')?.focus();
  }, [confirming]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`animate-enter flex max-h-[94vh] w-full ${width} flex-col overflow-hidden rounded-t-xl bg-white shadow-pop sm:rounded-xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 id="dialog-title" className="text-[16px] font-semibold">
              {title}
            </h2>
            {description && <p className="mt-1 text-[13px] text-fg-muted">{description}</p>}
          </div>
          <button type="button" onClick={requestClose} className="-mr-2 rounded-lg p-2 text-fg-muted hover:bg-paper hover:text-fg" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {confirming ? (
          <div role="alertdialog" aria-label={discardLabel} className="flex flex-wrap items-center justify-between gap-3 border-t border-warn/30 bg-warn-soft px-6 py-3">
            <p className="text-[14px] font-medium text-fg">{discardLabel} What you entered will be lost.</p>
            <div className="flex gap-2">
              <button type="button" data-keep-editing onClick={() => setConfirming(false)} className="btn-secondary">
                Keep editing
              </button>
              <button type="button" onClick={() => closeRef.current()} className="btn-danger">
                Discard
              </button>
            </div>
          </div>
        ) : (
          footer && (
            <div className="flex justify-end gap-2 border-t border-line bg-paper/60 px-6 py-3">
              {typeof footer === 'function' ? footer(requestClose) : footer}
            </div>
          )
        )}
      </div>
    </div>
  );
}

/** A titled group of fields inside a form. */
export function FieldGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line px-6 py-5 first:border-t-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-3">
        <p className="text-[14px] font-semibold">{title}</p>
        {hint && <p className="text-[13px] text-fg-muted">{hint}</p>}
      </div>
      {children}
    </fieldset>
  );
}
