"use client";

import { create } from "zustand";
import { Modal } from "./Overlay";
import { Button } from "./Button";

interface ConfirmState { open: boolean; title: string; text: string; ok: string; resolve?: (v: boolean) => void }
const useConfirm = create<ConfirmState>(() => ({ open: false, title: "", text: "", ok: "Confirmar" }));

export const confirmDialog = (title: string, text: string, ok = "Confirmar") =>
  new Promise<boolean>((resolve) => useConfirm.setState({ open: true, title, text, ok, resolve }));

export function ConfirmHost() {
  const s = useConfirm();
  const close = (v: boolean) => { s.resolve?.(v); useConfirm.setState({ open: false, resolve: undefined }); };
  return (
    <Modal open={s.open} onClose={() => close(false)} title={s.title} size="sm"
      footer={<><Button variant="ghost" size="sm" onClick={() => close(false)}>Cancelar</Button><Button size="sm" onClick={() => close(true)}>{s.ok}</Button></>}>
      <p className="text-muted">{s.text}</p>
    </Modal>
  );
}
