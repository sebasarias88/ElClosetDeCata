"use client";

import { useState } from "react";
import { fmtDate, fromInputDate, money, onlyDigits, prettyPhone, toInputDate, toWaNumber, uid } from "@/lib/format";
import { useData, useNow } from "@/lib/store";
import type { Coupon, Settings } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { Toggle } from "@/components/ui/Toggle";
import { Empty, PageHead, Panel } from "./kit";

/* ---------------- coupons ---------------- */

export function CouponsView() {
  const { coupons, upsertCoupon, deleteCoupon, orders } = useData();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const now = useNow();
  return (
    <>
      <PageHead title="Cupones" sub="Códigos de descuento que las clientas usan al finalizar la compra." actions={<button className="btn btn-sm" onClick={() => setEditing("new")}><Icon name="plus" size={16} />Nuevo cupón</button>} />
      <Panel>
        {coupons.length === 0 ? <Empty icon="tag" title="Aún no hay cupones" /> : (
          <table className="tbl tbl-stack">
            <thead><tr><th>Código</th><th>Descuento</th><th className="hide-sm">Condiciones</th><th className="num">Usos</th><th className="num hide-sm">Descontado</th><th>Activo</th><th /></tr></thead>
            <tbody>
              {coupons.map((c) => {
                const expired = !!c.expiresAt && c.expiresAt < now;
                const given = orders.filter((o) => o.coupon === c.code && o.status !== "cancelado").reduce((a, o) => a + o.discount, 0);
                return (
                  <tr key={c.id}>
                    <td><b className="rounded-lg bg-soft px-2.5 py-1 font-normal tracking-wider">{c.code}</b>{expired && <span className="ml-2 text-[12px] text-warn">Vencido</span>}</td>
                    <td className="end sm:text-left">{c.type === "percent" ? `${c.value}%` : money(c.value)}</td>
                    <td className="hide-sm text-[13px] text-muted">{c.minPurchase ? `Desde ${money(c.minPurchase)}` : "Sin mínimo"}{c.expiresAt ? ` · hasta ${fmtDate(c.expiresAt)}` : ""}</td>
                    <td className="num text-[14px] text-muted sm:text-[15px] sm:text-ink">{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ""}<span className="sm:hidden"> usos</span></td>
                    <td className="num hide-sm">{money(given)}</td>
                    <td className="end sm:text-left"><label className="inline-flex items-center gap-2 text-[13px] text-muted"><span className="sm:hidden">Activo</span><Toggle on={c.active} label="Cupón activo" onChange={(v) => { upsertCoupon({ ...c, active: v }); toast(v ? "Cupón activado" : "Cupón pausado"); }} /></label></td>
                    <td className="full"><div className="flex justify-end gap-1.5"><button className="mini" onClick={() => setEditing(c)}><Icon name="edit" size={16} />Editar</button><button className="mini mini-danger" aria-label="Eliminar cupón" onClick={async () => { if (await confirmDialog("Eliminar cupón", `¿Eliminar el cupón ${c.code}?`, "Eliminar")) { deleteCoupon(c.id); toast("Cupón eliminado"); } }}><Icon name="trash" size={16} /></button></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
      {editing && <CouponModal coupon={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function CouponModal({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const { upsertCoupon, coupons } = useData();
  const [c, setC] = useState<Coupon>(() => coupon ?? { id: uid("cp"), code: "", type: "percent", value: 10, minPurchase: 0, uses: 0, active: true });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const code = c.code.trim().toUpperCase().replace(/\s+/g, "");
    if (!code || !c.value) return setErr("Escribe el código y el valor del descuento.");
    if (coupons.some((x) => x.code === code && x.id !== c.id)) return setErr("Ya existe un cupón con ese código.");
    if (c.type === "percent" && c.value > 90) return setErr("El porcentaje máximo es 90%.");
    setSaving(true);
    await withMinDelay(() => upsertCoupon({ ...c, code }), 500);
    setSaving(false);
    toast(coupon ? "Cupón actualizado" : `Cupón ${code} creado`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={coupon ? "Editar cupón" : "Nuevo cupón"} footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="cp-c">Código</label><input id="cp-c" className="input uppercase tracking-wider" placeholder="Ej: NAVIDAD20" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase() })} /></div>
        <div><span className="label">Tipo</span><Select<Coupon["type"]> value={c.type} onChange={(t) => setC({ ...c, type: t })} options={[{ value: "percent", label: "Porcentaje (%)" }, { value: "fixed", label: "Valor fijo ($)" }]} /></div>
        <div><label className="label" htmlFor="cp-v">{c.type === "percent" ? "Porcentaje" : "Valor"}</label><input id="cp-v" className="input" inputMode="numeric" value={c.value ? (c.type === "fixed" ? c.value.toLocaleString("es-CO") : c.value) : ""} onChange={(e) => setC({ ...c, value: Number(onlyDigits(e.target.value)) || 0 })} /></div>
        <div><label className="label" htmlFor="cp-m">Compra mínima</label><input id="cp-m" className="input" inputMode="numeric" placeholder="0" value={c.minPurchase ? c.minPurchase.toLocaleString("es-CO") : ""} onChange={(e) => setC({ ...c, minPurchase: Number(onlyDigits(e.target.value)) || 0 })} /></div>
        <div><label className="label" htmlFor="cp-u">Límite de usos</label><input id="cp-u" className="input" inputMode="numeric" placeholder="Sin límite" value={c.maxUses ?? ""} onChange={(e) => setC({ ...c, maxUses: Number(onlyDigits(e.target.value)) || undefined })} /></div>
        <div><label className="label" htmlFor="cp-e">Vence (opcional)</label><input id="cp-e" type="date" className="input" value={c.expiresAt ? toInputDate(c.expiresAt) : ""} onChange={(e) => setC({ ...c, expiresAt: e.target.value ? fromInputDate(e.target.value) + 86_399_000 : undefined })} /></div>
        <label className="flex items-center justify-between gap-3 self-end rounded-xl border border-line p-3.5 text-[14px]">Activo<Toggle on={c.active} label="Activo" onChange={(v) => setC({ ...c, active: v })} /></label>
        {err && <p className="text-[14px] text-warn sm:col-span-2">{err}</p>}
      </div>
    </Modal>
  );
}

/* ---------------- settings ---------------- */

export function SettingsView() {
  const s = useData();
  const [f, setF] = useState<Settings>(s.settings);
  const [announce, setAnnounce] = useState(s.settings.announce.join("\n"));
  const [saving, setSaving] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await withMinDelay(() => s.updateSettings({ ...f, whatsapp: toWaNumber(f.whatsapp), instagram: f.instagram.replace("@", "").trim(), announce: announce.split("\n").map((x) => x.trim()).filter(Boolean) }), 600);
    setSaving(false);
    toast("Ajustes guardados: ya se ven en la tienda");
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ products: s.products, customers: s.customers, orders: s.orders, layaways: s.layaways, expenses: s.expenses, coupons: s.coupons, reminders: s.reminders, settings: s.settings }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `closet-de-cata-respaldo-${toInputDate(Date.now())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const text = (k: keyof Settings, label: string, mode?: "tel" | "numeric") => (
    <div><label className="label" htmlFor={`st-${k}`}>{label}</label><input id={`st-${k}`} className="input" inputMode={mode} value={String(f[k] ?? "")} onChange={(e) => setF({ ...f, [k]: mode === "numeric" ? Number(onlyDigits(e.target.value)) || 0 : e.target.value })} /></div>
  );
  return (
    <>
      <PageHead title="Ajustes de la tienda" sub="Lo que cambies aquí se refleja en la tienda al instante." />
      <form onSubmit={save} noValidate className="grid gap-4 xl:grid-cols-2">
        <Panel title="Contacto y tienda física">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            {text("whatsapp", "WhatsApp de pedidos", "tel")}{text("instagram", "Usuario de Instagram")}
            {text("address", "Dirección")}{text("city", "Ciudad")}
            <div className="sm:col-span-2">{text("hours", "Horario")}</div>
            <p className="text-[13px] text-muted sm:col-span-2">Los pedidos llegan al {prettyPhone(f.whatsapp)}.</p>
          </div>
        </Panel>
        <Panel title="Envíos e inventario">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            {text("shippingCost", "Costo de envío", "numeric")}{text("freeShippingFrom", "Envío gratis desde", "numeric")}
            {text("lowStock", "Alerta de stock bajo (unidades)", "numeric")}
            <p className="self-end text-[13px] text-muted">Envío {money(f.shippingCost)}, gratis desde {money(f.freeShippingFrom)}.</p>
          </div>
        </Panel>
        <Panel title="Barra de anuncios" className="xl:col-span-2">
          <div className="grid gap-2 p-4 sm:p-5">
            <label className="label" htmlFor="st-ann">Un mensaje por línea (se muestran en la franja negra de arriba)</label>
            <textarea id="st-ann" className="input min-h-[120px]" value={announce} onChange={(e) => setAnnounce(e.target.value)} />
          </div>
        </Panel>
        <div className="flex flex-wrap gap-3 xl:col-span-2"><Button type="submit" loading={saving}>Guardar ajustes</Button></div>
      </form>
      <Panel title="Datos del demo">
        <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <button className="btn btn-ghost btn-sm" onClick={exportData}><Icon name="download" size={16} />Descargar respaldo</button>
          <button className="btn btn-ghost btn-sm" onClick={async () => { if (await confirmDialog("Restablecer demo", "Se borran los cambios y vuelven los productos, pedidos y clientes de ejemplo.", "Restablecer")) { s.resetDemo(); toast("Demo restablecido"); setTimeout(() => location.reload(), 400); } }}><Icon name="close" size={16} />Restablecer demo</button>
          <p className="text-[13px] text-muted">Respaldo en JSON listo para importar a la base de datos cuando conectemos Supabase.</p>
        </div>
      </Panel>
    </>
  );
}
