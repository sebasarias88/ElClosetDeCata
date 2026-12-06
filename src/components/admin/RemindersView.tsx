"use client";

import { useState } from "react";
import { DAY, fmtDateShort, fromInputDate, startOfDay, toInputDate, waLink } from "@/lib/format";
import { buildReminders, REMINDER_LABEL, type ReminderItem } from "@/lib/selectors";
import { useData, useNow } from "@/lib/store";
import type { ReminderKind } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { Icon, type IconName, WhatsAppLogo } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Overlay";
import { toast } from "@/components/ui/Toast";
import { CustomerSelect, Empty, PageHead, Panel } from "./kit";

const ICONS: Record<ReminderKind, IconName> = { cumpleanos: "cake", "saldo-apartado": "wallet", "pago-pendiente": "cash", "envio-pendiente": "truck", inactiva: "heart", mayorista: "box", manual: "bell" };

export function RemindersView() {
  const d = useData();
  const [creating, setCreating] = useState(false);
  const [kind, setKind] = useState<ReminderKind | "todos">("todos");
  const now = useNow();
  const all = buildReminders(d, now).filter((r) => kind === "todos" || r.kind === kind);
  const open = all.filter((r) => !r.done);
  const endToday = startOfDay(now) + DAY;
  const groups: [string, ReminderItem[]][] = [
    ["Vencidos y para hoy", open.filter((r) => r.dueDate < endToday)],
    ["Próximos días", open.filter((r) => r.dueDate >= endToday)],
    ["Hechos", all.filter((r) => r.done)],
  ];
  const kinds = [...new Set(buildReminders(d, now).map((r) => r.kind))];

  return (
    <>
      <PageHead title="Recordatorios" sub="Se generan solos: cumpleaños, saldos de apartados, pagos pendientes, envíos y clientes que no vuelven. Un toque y le escribes por WhatsApp."
        actions={<button className="btn btn-sm" onClick={() => setCreating(true)}><Icon name="plus" size={16} />Nuevo recordatorio</button>} />
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        <button className="chip" data-on={kind === "todos"} onClick={() => setKind("todos")}>Todos</button>
        {kinds.map((k) => <button key={k} className="chip" data-on={kind === k} onClick={() => setKind(k)}><Icon name={ICONS[k]} size={16} />{REMINDER_LABEL[k]}</button>)}
      </div>
      {groups.map(([title, items]) => (items.length > 0 || title !== "Hechos") && (
        <Panel key={title} title={`${title} (${items.length})`}>
          {items.length === 0 ? <Empty icon="check" title="Nada pendiente" /> : (
            <ul className="divide-y divide-line">
              {items.map((r) => <ReminderRow key={r.key} r={r} />)}
            </ul>
          )}
        </Panel>
      ))}
      <ReminderModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function ReminderRow({ r }: { r: ReminderItem }) {
  const [show, setShow] = useState(false);
  const today = useNow();
  const late = !r.done && r.dueDate < startOfDay(today);
  return (
    <li className={`grid gap-3 px-4 py-4 sm:px-5 ${r.done ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-full bg-soft text-bronze"><Icon name={ICONS[r.kind]} size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className={`text-[15px] leading-snug ${r.done ? "line-through" : ""}`}>{r.title}</p>
          <p className="mt-0.5 text-[12px] text-muted">{REMINDER_LABEL[r.kind]} · {r.detail} · <span className={late ? "text-warn" : ""}>{fmtDateShort(r.dueDate)}</span>{r.auto && " · automático"}</p>
        </div>
        <div className="hidden flex-none gap-1.5 sm:flex">
          <ReminderActions r={r} show={show} setShow={setShow} />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 sm:hidden min-[380px]:pl-[52px]"><ReminderActions r={r} show={show} setShow={setShow} /></div>
      {show && <p className="fade whitespace-pre-line rounded-xl bg-soft px-3.5 py-2.5 text-[14px] sm:ml-[52px]">{r.message}</p>}
    </li>
  );
}

function ReminderActions({ r, show, setShow }: { r: ReminderItem; show: boolean; setShow: (v: boolean) => void }) {
  const { dismissAuto, toggleReminder, deleteReminder } = useData();
    return (
      <>
        <button className="mini" onClick={() => setShow(!show)}>{show ? "Ocultar" : "Mensaje"}</button>
        {r.phone && !r.done && <a className="mini !border-wa-dark !bg-wa-dark text-white" href={waLink(r.phone, r.message)} target="_blank" rel="noopener" aria-label="Enviar por WhatsApp"><WhatsAppLogo size={15} />Enviar</a>}
        <button className="mini" aria-label={r.done ? "Marcar pendiente" : "Marcar hecho"} onClick={() => { if (r.manualId) toggleReminder(r.manualId); else dismissAuto(r.key); toast(r.done ? "Marcado como pendiente" : "¡Listo! Marcado como hecho"); }}><Icon name="check" size={16} /><span className="sm:hidden">Hecho</span></button>
        {r.manualId && <button className="mini mini-danger" aria-label="Eliminar" onClick={() => { deleteReminder(r.manualId!); toast("Recordatorio eliminado"); }}><Icon name="trash" size={16} /></button>}
      </>
    );
}

export function ReminderModal({ open, onClose, customerId: initial }: { open: boolean; onClose: () => void; customerId?: string }) {
  const addReminder = useData((s) => s.addReminder);
  const [customerId, setCustomerId] = useState(initial ?? "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [date, setDate] = useState(() => toInputDate(Date.now() + DAY));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(false);
  const save = async () => {
    if (!title.trim()) { setErr(true); return; }
    setSaving(true);
    await withMinDelay(() => addReminder({ kind: "manual", customerId: customerId || undefined, title: title.trim(), message: message.trim() || title.trim(), dueDate: fromInputDate(date) + 9 * 3_600_000 }), 500);
    setSaving(false);
    toast("Recordatorio creado");
    setTitle(""); setMessage("");
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Nuevo recordatorio" footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar</Button></>}>
      <div className="grid gap-4">
        <div><label className="label" htmlFor="rm-t">¿Qué hay que hacer? <i>*</i></label><input id="rm-t" className="input" placeholder="Ej: Avisarle que llegó su talla" value={title} aria-invalid={err && !title.trim()} onChange={(e) => setTitle(e.target.value)} /></div>
        {!initial && <div><span className="label">Clienta (opcional)</span><CustomerSelect value={customerId} onChange={setCustomerId} /></div>}
        <div><label className="label" htmlFor="rm-d">Fecha</label><input id="rm-d" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label className="label" htmlFor="rm-m">Mensaje de WhatsApp (opcional)</label><textarea id="rm-m" className="input" placeholder="Hola, ya llegó…" value={message} onChange={(e) => setMessage(e.target.value)} /></div>
      </div>
    </Modal>
  );
}
