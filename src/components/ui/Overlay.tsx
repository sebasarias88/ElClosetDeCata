"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

function useLockScroll(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
}

export function Drawer({ open, onClose, side = "right", title, children, footer, width = "w-[min(440px,100%)]" }: {
  open: boolean; onClose: () => void; side?: "right" | "left"; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: string;
}) {
  useLockScroll(open, onClose);
  return (
    <>
      <div onClick={onClose} className={`fixed inset-0 z-[60] bg-[rgba(20,14,10,.45)] transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <aside role="dialog" aria-modal="true" aria-hidden={!open}
        className={`fixed bottom-0 top-0 z-[70] flex ${width} flex-col bg-paper shadow-2xl transition-[transform,visibility] duration-[450ms] ease-[cubic-bezier(.2,.7,.2,1)] ${side === "right" ? "right-0" : "left-0"} ${open ? "visible translate-x-0" : `invisible ${side === "right" ? "translate-x-full" : "-translate-x-full"}`}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="font-serif text-[26px] font-medium">{title}</div>
          <button onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-soft" aria-label="Cerrar"><Icon name="close" /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5">{open && children}</div>
        {footer && open && <div className="safe-bottom border-t border-line px-5 pt-4">{footer}</div>}
      </aside>
    </>
  );
}

export function Modal({ open, onClose, title, children, footer, size = "md" }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg";
}) {
  useLockScroll(open, onClose);
  if (!open) return null;
  const w = size === "sm" ? "max-w-[440px]" : size === "lg" ? "max-w-[920px]" : "max-w-[720px]";
  return (
    <div className="fade fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(20,14,10,.5)] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={`pop flex max-h-[94dvh] w-full ${w} flex-col overflow-hidden rounded-t-[22px] bg-paper shadow-2xl sm:rounded-[20px]`}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <h3 className="text-[26px]">{title}</h3>
          <button onClick={onClose} className="grid size-11 flex-none place-items-center rounded-full hover:bg-soft" aria-label="Cerrar"><Icon name="close" /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="safe-bottom flex flex-wrap items-center justify-end gap-2.5 border-t border-line px-5 pt-4 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">{footer}</div>}
      </div>
    </div>
  );
}
