"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-indigo-100 bg-white p-0 shadow-xl backdrop:bg-indigo-950/40 open:flex open:flex-col"
    >
      {open ? (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-indigo-100 px-5 py-4">
            <h2 className="text-base font-semibold text-indigo-950">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="flex size-8 items-center justify-center rounded-lg text-indigo-500 hover:bg-indigo-50"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="max-h-[70dvh] overflow-y-auto px-5 py-4">
            {children}
          </div>
        </>
      ) : null}
    </dialog>
  );
}
