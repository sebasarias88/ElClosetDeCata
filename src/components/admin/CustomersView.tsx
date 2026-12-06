"use client";

import { useState } from "react";
import { DAY, firstName, fmtDateShort, money, onlyDigits, uid, waLink } from "@/lib/format";
import { customerStats, layawayBalance, nextBirthday } from "@/lib/selectors";
import { useData, useNow } from "@/lib/store";
import type { Customer, CustomerType } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { Empty, Kpi, PageHead, PaidPill, Panel, StatusPill } from "./kit";
import { ReminderModal } from "./RemindersView";

type Sort = "spent" | "recent" | "name" | "inactive";

export function CustomersView() {
  const { customers, orders } = useData();
  const [q, setQ] = useState("");
  const [type, setType] = useState<CustomerType | "todos">("todos");
  const [sort, setSort] = useState<Sort>("spent");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Customer | "new" | null>(null);
  const now = useNow();

  const rows = customers
    .map((c) => ({ c, s: customerStats(c, orders) }))
    .filter(({ c }) => (type === "todos" || c.type === type) && (!q || `${c.name} ${c.phone} ${c.city} ${c.doc}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort === "spent" ? b.s.spent - a.s.spent : sort === "recent" ? b.s.last - a.s.last : sort === "inactive" ? (a.s.last || 0) - (b.s.last || 0) : a.c.name.localeCompare(b.c.name));
  const birthdays = customers.filter((c) => { const t = nextBirthday(c.birthday, now); return t != null && t - now < 30 * DAY; }).length;

  return (
    <>
      <PageHead title="Clientes" sub="Detal y mayoristas, con historial de compras, cumpleaños y saldo." actions={<button className="btn btn-sm" onClick={() => setEditing("new")}><Icon name="plus" size={16} />Nueva clienta</button>} />
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Clientes" value={String(customers.length)} icon="users" />
        <Kpi label="Mayoristas" value={String(customers.filter((c) => c.type === "mayorista").length)} icon="box" />
        <Kpi label="Cumpleaños (30 días)" value={String(birthdays)} icon="cake" />
        <Kpi label="Recompra" value={`${Math.round((customers.filter((c) => customerStats(c, orders).orders > 1).length / Math.max(1, customers.length)) * 100)}%`} icon="heart" hint="clientes con 2+ compras" />
      </div>
      <Panel>
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_170px_200px] sm:p-4">
          <div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-10" placeholder="Buscar por nombre, celular, ciudad o cédula" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select<CustomerType | "todos"> value={type} onChange={setType} options={[{ value: "todos", label: "Todos" }, { value: "detal", label: "Detal" }, { value: "mayorista", label: "Mayoristas" }]} />
          <Select<Sort> value={sort} onChange={setSort} options={[{ value: "spent", label: "Más compras ($)" }, { value: "recent", label: "Compra más reciente" }, { value: "inactive", label: "Más tiempo sin comprar" }, { value: "name", label: "Nombre A–Z" }]} />
        </div>
        {rows.length === 0 ? <Empty icon="users" title="Sin resultados" /> : (
          <table className="tbl tbl-stack">
            <thead><tr><th>Clienta</th><th className="hide-sm">Ciudad</th><th className="num">Pedidos</th><th className="num">Total comprado</th><th className="hide-sm">Última compra</th></tr></thead>
            <tbody>
              {rows.map(({ c, s }) => (
                <tr key={c.id} className="cursor-pointer" onClick={() => setOpen(c.id)}>
                  <td className="full"><div className="flex items-center gap-3"><span className="grid size-10 flex-none place-items-center rounded-full bg-soft font-serif text-[18px] text-bronze">{c.name[0]}</span><div className="min-w-0"><p className="truncate">{c.name}</p><p className="text-[12px] text-muted">{c.phone}{c.type === "mayorista" && <span className="ml-1.5 rounded-full bg-deep px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">Mayorista</span>}</p></div></div></td>
                  <td className="hide-sm text-muted">{c.city}</td>
                  <td className="num text-[14px] text-muted sm:text-[15px] sm:text-ink">{s.orders}<span className="sm:hidden"> {s.orders === 1 ? "pedido" : "pedidos"}</span></td>
                  <td className="num end">{money(s.spent)}</td>
                  <td className="hide-sm text-[14px] text-muted">{s.last ? fmtDateShort(s.last) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <CustomerDrawer id={open} onClose={() => setOpen(null)} onEdit={(c) => setEditing(c)} />
      {editing && <CustomerModal customer={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function CustomerDrawer({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (c: Customer) => void }) {
  const { customers, orders, layaways, deleteCustomer } = useData();
  const [reminder, setReminder] = useState(false);
  const c = customers.find((x) => x.id === id);
  const mine = c ? orders.filter((o) => o.customerId === c.id) : [];
  const s = c ? customerStats(c, orders) : null;
  const lays = c ? layaways.filter((l) => l.customerId === c.id && l.status === "activo") : [];
  const bday = c ? nextBirthday(c.birthday) : null;
  return (
    <Drawer open={!!c} onClose={onClose} title="Clienta" width="w-[min(520px,100%)]">
      {c && s && (
        <div className="grid gap-5 py-5">
          <div className="grid gap-1 text-[14px]">
            <p className="font-serif text-[24px] leading-tight">{c.name}</p>
            <p className="text-muted">{c.type === "mayorista" ? "Mayorista" : "Detal"} · CC/NIT {c.doc || "—"}</p>
            <p className="text-muted">{c.phone}{c.email ? ` · ${c.email}` : ""}</p>
            <p className="text-muted">{[c.address, c.city].filter(Boolean).join(", ")}</p>
            {bday && <p className="flex items-center gap-1.5 text-bronze"><Icon name="cake" size={16} />Cumpleaños {fmtDateShort(bday)}</p>}
            {c.notes && <p className="mt-2 rounded-xl bg-soft px-3 py-2">{c.notes}</p>}
          </div>
          <div className="grid gap-2 min-[420px]:grid-cols-3">
            {[["Pedidos", String(s.orders)], ["Comprado", money(s.spent)], ["Ticket prom.", money(s.orders ? s.spent / s.orders : 0)]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5 min-[420px]:block min-[420px]:p-3 min-[420px]:text-center">
                <p className="text-[12px] text-muted">{k}</p><p className="whitespace-nowrap font-serif text-[18px]">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="btn btn-sm" href={waLink(c.phone, `Hola ${firstName(c.name)} 🤍 `)} target="_blank" rel="noopener"><WhatsAppLogo size={14} />WhatsApp</a>
            <button className="btn btn-ghost btn-sm" onClick={() => setReminder(true)}><Icon name="bell" size={16} />Recordatorio</button>
            <button className="btn btn-ghost btn-sm" onClick={() => onEdit(c)}><Icon name="edit" size={16} />Editar</button>
          </div>
          {lays.length > 0 && (
            <div className="rounded-xl border border-bronze-2 bg-soft/50 p-4 text-[14px]"><b className="font-normal">Apartados activos:</b> {lays.map((l) => `#${l.number} (saldo ${money(layawayBalance(l))})`).join(", ")}</div>
          )}
          <div>
            <p className="label">Historial de pedidos</p>
            {mine.length === 0 ? <p className="text-[14px] text-muted">Aún no tiene pedidos.</p> : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {mine.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 p-3 text-[14px]">
                    <div className="min-w-0 flex-1"><p>#{o.number} · {fmtDateShort(o.createdAt)}</p><p className="truncate text-[12px] text-muted">{o.items.map((i) => i.name).join(", ")}</p></div>
                    <div className="grid justify-items-end gap-1"><span>{money(o.total)}</span><span className="flex gap-1"><StatusPill s={o.status} /><PaidPill paid={o.paymentStatus === "pagado"} /></span></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className="mini mini-danger min-h-11 justify-self-start" onClick={async () => { if (await confirmDialog("Eliminar clienta", `¿Eliminar a ${c.name}? Sus pedidos se conservan.`, "Eliminar")) { deleteCustomer(c.id); onClose(); toast("Clienta eliminada"); } }}><Icon name="trash" size={16} />Eliminar clienta</button>
          <ReminderModal open={reminder} onClose={() => setReminder(false)} customerId={c.id} />
        </div>
      )}
    </Drawer>
  );
}

export function CustomerModal({ customer, onClose }: { customer: Customer | null; onClose: () => void }) {
  const upsert = useData((s) => s.upsertCustomer);
  const [c, setC] = useState<Customer>(() => customer ?? { id: uid("c"), name: "", phone: "", doc: "", city: "", address: "", type: "detal", createdAt: Date.now() });
  const [err, setErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bm, bd] = (c.birthday ?? "").split("-").slice(-2);
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const save = async () => {
    if (!c.name.trim() || onlyDigits(c.phone).length < 10) { setErr(true); return; }
    setSaving(true);
    await withMinDelay(() => upsert({ ...c, name: c.name.trim(), phone: onlyDigits(c.phone) }), 500);
    setSaving(false);
    toast(customer ? "Clienta actualizada" : "Clienta creada");
    onClose();
  };
  const f = (k: "name" | "phone" | "doc" | "email" | "city" | "address", label: string, mode?: "tel" | "numeric" | "email") => (
    <div><label className="label" htmlFor={`cm-${k}`}>{label}</label><input id={`cm-${k}`} className="input" inputMode={mode} value={c[k] ?? ""} aria-invalid={err && (k === "name" ? !c.name.trim() : k === "phone" ? onlyDigits(c.phone).length < 10 : false)} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></div>
  );
  return (
    <Modal open onClose={onClose} title={customer ? "Editar clienta" : "Nueva clienta"} footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{f("name", "Nombre *")}</div>
        {f("phone", "Celular *", "tel")}{f("doc", "Cédula o NIT", "numeric")}
        {f("city", "Ciudad")}{f("address", "Dirección")}
        <div className="sm:col-span-2">{f("email", "Correo", "email")}</div>
        <div><span className="label">Tipo</span><Select<CustomerType> value={c.type} onChange={(t) => setC({ ...c, type: t })} options={[{ value: "detal", label: "Detal" }, { value: "mayorista", label: "Mayorista" }]} /></div>
        <div>
          <span className="label">Cumpleaños</span>
          <div className="grid grid-cols-[1fr_88px] gap-2">
            <Select value={bm ?? ""} placeholder="Mes" onChange={(m) => setC({ ...c, birthday: `${m}-${bd || "01"}` })} options={months.map((m, i) => ({ value: String(i + 1).padStart(2, "0"), label: m }))} />
            <input className="input text-center" inputMode="numeric" placeholder="Día" value={bd ? String(Number(bd)) : ""} onChange={(e) => { const d = Math.min(31, Number(onlyDigits(e.target.value)) || 0); setC({ ...c, birthday: d ? `${bm || "01"}-${String(d).padStart(2, "0")}` : undefined }); }} />
          </div>
        </div>
        <div className="sm:col-span-2"><label className="label" htmlFor="cm-notes">Notas</label><textarea id="cm-notes" className="input" placeholder="Tallas, gustos, forma de pago preferida…" value={c.notes ?? ""} onChange={(e) => setC({ ...c, notes: e.target.value })} /></div>
        {err && <p className="text-[14px] text-warn sm:col-span-2">Escribe el nombre y un celular de 10 dígitos.</p>}
      </div>
    </Modal>
  );
}
