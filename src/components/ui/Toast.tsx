"use client";

import { create } from "zustand";
import { useEffect } from "react";

interface ToastState { msg: string; id: number; show: (msg: string) => void }
export const useToast = create<ToastState>((set) => ({ msg: "", id: 0, show: (msg) => set({ msg, id: Date.now() }) }));
export const toast = (msg: string) => useToast.getState().show(msg);

export function Toaster() {
  const { msg, id } = useToast();
  const visible = !!msg;
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => useToast.setState({ msg: "" }), 2800);
    return () => clearTimeout(t);
  }, [msg, id]);
  return (
    <div role="status" aria-live="polite"
      className={`fixed left-1/2 top-4 z-[120] w-max max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-deep px-5 py-3 text-center text-sm text-[#f1e9df] shadow-xl transition-all duration-300 ${visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-4 opacity-0"}`}>
      {msg}
    </div>
  );
}
