"use client";

import { useState } from "react";
import { PAYMENT_METHODS } from "@/lib/catalog";
import { DAY, daysBetween, firstName, fmtDate, fmtDateShort, fromInputDate, money, onlyDigits, toInputDate, waLink } from "@/lib/format";
import { layawayBalance, layawayPaid } from "@/lib/selectors";
import { useData, useNow } from "@/lib/store";
import type { Layaway, LayawayStatus, OrderItem, PaymentMethod } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { CustomerSelect, Empty, ItemPicker, Kpi, PageHead, Panel } from "./kit";

export function LayawaysView() {
  const { layaways, customers, cancelLayaway } = useData();
  const [tab, setTab] = useState<LayawayStatus>("activo");
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<Layaway | null>(null);
  const active = layaways.filter((l) => l.status === "activo");
  const now = useNow();
  const list = layaways.filter((l) => l.status === tab).sort((a, b) => (tab === "activo" ? a.dueDate - b.dueDate : b.createdAt - a.createdAt));

  return (
    <>
      <PageHead title="Apartados y abonos" sub="Prendas separadas que la clienta paga por partes. El stock queda reservado hasta completar o cancelar."
        actions={<button className="btn btn-sm" onClick={() => setCreating(true)}><Icon name="plus" size={16} />Nuevo apartado</button>} />
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Apartados activos" value={String(active.length)} icon="wallet" />
        <Kpi label="Saldo por cobrar" value={money(active.reduce((a, l) => a + layawayBalance(l), 0))} tone="warn" icon="clock" />
        <Kpi label="Abonado" value={money(active.reduce((a, l) => a + layawayPaid(l), 0))} icon="cash" />
        <Kpi label="Vencidos" value={String(active.filter((l) => l.dueDate < now).length)} tone={active.some((l) => l.dueDate < now) ? "warn" : undefined} icon="bell" />
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {([["activo", "Activos"], ["completado", "Completados"], ["cancelado", "Cancelados"]] as const).map(([k, l]) => <button key={k} className="chip" data-on={tab === k} onClick={() => setTab(k)}>{l} <span className="opacity-60">{layaways.filter((x) => x.status === k).length}</span></button>)}
      </div>
      {list.length === 0 ? <Panel><Empty icon="wallet" title="No hay apartados aquí" text="Crea un apartado cuando una clienta separe prendas con un abono." /></Panel> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((l) => {
            const c = customers.find((x) => x.id === l.customerId);
            const paid = layawayPaid(l);
            const bal = layawayBalance(l);
            const days = daysBetween(now, l.dueDate);
            const overdue = l.status === "activo" && days < 0;
            return (
              <article key={l.id} className="card-panel grid content-start gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="text-[13px] text-muted">Apartado #{l.number}</p><p className="truncate font-serif text-[22px] leading-tight">{c?.name ?? "Clienta"}</p></div>
                  {l.status === "activo" ? <span className={`pill ${overdue ? "bg-[#f6dccf] text-[#8a3f22]" : days <= 3 ? "bg-[#f3e3c9] text-[#7a5418]" : "bg-soft"}`}>{overdue ? `Vencido hace ${-days} d` : days === 0 ? "Vence hoy" : `Vence ${fmtDateShort(l.dueDate)}`}</span>
                    : <span className={`pill ${l.status === "completado" ? "bg-[#ddeedf] text-[#2d6239]" : "bg-[#eee] text-[#777]"}`}>{l.status === "completado" ? "Completado" : "Cancelado"}</span>}
                </div>
                <div className="flex -space-x-2">{l.items.map((i) => <Img key={i.variantId} src={i.image || "/images/brand/monogram.png"} alt={i.name} className="h-14 w-11 rounded-lg border-2 border-paper" />)}</div>
                <p className="text-[13px] text-muted">{l.items.map((i) => `${i.name} (${i.color}, ${i.size})`).join(" · ")}</p>
                <div>
                  <div className="mb-1.5 flex justify-between text-[14px]"><span>{money(paid)} de {money(l.total)}</span><span className="text-muted">{Math.round((paid / l.total) * 100)}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-bronze" style={{ width: `${Math.min(100, (paid / l.total) * 100)}%` }} /></div>
                  {l.status === "activo" && <p className="mt-1.5 text-[14px]">Saldo: <b className="font-normal">{money(bal)}</b></p>}
                </div>
                <details className="text-[13px]">
                  <summary className="cursor-pointer text-muted">{l.payments.length} {l.payments.length === 1 ? "abono" : "abonos"}</summary>
                  <ul className="mt-2 grid gap-1">{l.payments.map((p) => <li key={p.id} className="flex justify-between"><span>{fmtDate(p.date)} · {p.method}</span><span>{money(p.amount)}</span></li>)}</ul>
                </details>
                {l.status === "activo" && (
                  <div className="flex flex-wrap gap-2">
                    <button className="btn btn-sm flex-1" onClick={() => setPaying(l)}>Registrar abono</button>
                    {c && <a className="mini min-h-10" href={waLink(c.phone, `Hola ${firstName(c.name)} 🤍 Tu apartado #${l.number} en El Closet de Cata tiene un saldo de ${money(bal)}${overdue ? " y ya venció" : ` y vence el ${new Date(l.dueDate).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`}. ¿Cuándo pasas a completarlo?`)} target="_blank" rel="noopener" aria-label="Recordar por WhatsApp"><WhatsAppLogo size={14} className="text-[#1f6b45]" />Recordar</a>}
                    <button className="mini mini-danger min-h-10" aria-label="Cancelar apartado" onClick={async () => { if (await confirmDialog("Cancelar apartado", `Las prendas del apartado #${l.number} vuelven al inventario. Los abonos (${money(paid)}) quedan registrados para que acuerdes la devolución con la clienta.`, "Cancelar apartado")) { cancelLayaway(l.id); toast("Apartado cancelado y stock devuelto"); } }}><Icon name="close" size={16} /></button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {creating && <NewLayawayModal onClose={() => setCreating(false)} />}
      {paying && <PaymentModal l={paying} onClose={() => setPaying(null)} />}
    </>
  );
}

function NewLayawayModal({ onClose }: { onClose: () => void }) {
  const createLayaway = useData((s) => s.createLayaway);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [first, setFirst] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("Efectivo");
  const [due, setDue] = useState(() => toInputDate(Date.now() + 30 * DAY));
  const today = useNow();
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const total = items.reduce((a, i) => a + i.price * i.qty, 0);
  const save = async () => {
    if (!customerId) return setErr("Elige la clienta.");
    if (!items.length) return setErr("Agrega al menos una prenda.");
    const amount = Number(first) || 0;
    if (amount >= total) return setErr("El abono inicial cubre todo: mejor registra una venta.");
    setSaving(true);
    const l = await withMinDelay(() => createLayaway(customerId, items, amount, method, fromInputDate(due)), 700);
    setSaving(false);
    toast(`Apartado #${l.number} creado`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="Nuevo apartado" size="lg" footer={<><span className="mr-auto w-full self-center font-serif sm:w-auto text-[24px]">{money(total)}</span><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Crear apartado</Button></>}>
      <div className="grid gap-5">
        <div><span className="label">Clienta</span><CustomerSelect value={customerId} onChange={setCustomerId} /></div>
        <div><span className="label">Prendas a separar</span><ItemPicker items={items} onChange={setItems} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label" htmlFor="ly-first">Abono inicial</label><input id="ly-first" className="input" inputMode="numeric" placeholder="0" value={first ? Number(first).toLocaleString("es-CO") : ""} onChange={(e) => setFirst(onlyDigits(e.target.value))} /></div>
          <div><span className="label">Medio de pago</span><Select<PaymentMethod> value={method} onChange={setMethod} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} /></div>
          <div><label className="label" htmlFor="ly-due">Fecha límite</label><input id="ly-due" type="date" className="input" value={due} min={toInputDate(today)} onChange={(e) => setDue(e.target.value)} /></div>
        </div>
        {total > 0 && <p className="text-[14px] text-muted">Saldo después del abono: <b className="font-normal text-ink">{money(Math.max(0, total - (Number(first) || 0)))}</b></p>}
        {err && <p className="text-[14px] text-warn">{err}</p>}
      </div>
    </Modal>
  );
}

function PaymentModal({ l, onClose }: { l: Layaway; onClose: () => void }) {
  const addLayawayPayment = useData((s) => s.addLayawayPayment);
  const bal = layawayBalance(l);
  const [amount, setAmount] = useState(String(bal));
  const [method, setMethod] = useState<PaymentMethod>("Efectivo");
  const [saving, setSaving] = useState(false);
  const n = Math.min(bal, Number(amount) || 0);
  const save = async () => {
    if (!n) return;
    setSaving(true);
    const r = await withMinDelay(() => addLayawayPayment(l.id, n, method), 600);
    setSaving(false);
    toast(r.completed ? `¡Apartado #${l.number} pagado! Se registró como venta.` : `Abono de ${money(n)} registrado`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={`Abono · apartado #${l.number}`} size="sm" footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Registrar</Button></>}>
      <div className="grid gap-4">
        <p className="text-[14px] text-muted">Saldo actual: <b className="font-normal text-ink">{money(bal)}</b></p>
        <div><label className="label" htmlFor="pm-a">Valor del abono</label><input id="pm-a" className="input" inputMode="numeric" autoFocus value={amount ? Number(amount).toLocaleString("es-CO") : ""} onChange={(e) => setAmount(onlyDigits(e.target.value))} /></div>
        <div><span className="label">Medio de pago</span><Select<PaymentMethod> value={method} onChange={setMethod} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} /></div>
        <p className="text-[14px]">{n >= bal ? "Con este abono el apartado queda pagado y se registra como venta." : `Quedará un saldo de ${money(bal - n)}.`}</p>
      </div>
    </Modal>
  );
}
