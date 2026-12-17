"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import k from "../kerrie.module.css";
import { CloseIcon } from "./icons";

/**
 * A sheet of paper taped to the screen. Built on <dialog> + showModal() so
 * focus trapping, Escape and the inert background come from the browser.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={k.dialog}
      style={wide ? { width: "min(720px, calc(100vw - 24px))" } : undefined}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className={k.dialogPaper}>
          <h2 id={titleId} className={k.dialogTitle}>
            {title}
          </h2>
          <button type="button" className={`${k.iconBtn} ${k.btnGhost} ${k.dialogClose}`} onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Small promise-free confirm built on the same paper dialog. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div style={{ marginBottom: 18 }}>{body}</div>
      <div className={k.dialogActions}>
        <button type="button" className={k.btn} onClick={onClose}>
          Keep it
        </button>
        <button
          type="button"
          className={`${k.btn} ${k.btnDanger}`}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
