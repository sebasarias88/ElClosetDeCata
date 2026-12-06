"use client";

import { useState } from "react";
import { GENDERS, categoryName } from "@/lib/catalog";
import { fmtDateTime, money } from "@/lib/format";
import { productImage } from "@/lib/selectors";
import { useData } from "@/lib/store";
import type { Gender } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { Button, withMinDelay } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { Empty, Kpi, PageHead, Panel } from "./kit";

type Filter = "todos" | "bajo" | "agotado";

export function InventoryView() {
  const { products, stockMoves, settings, adjustStock } = useData();
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<Gender | "todos">("todos");
  const [filter, setFilter] = useState<Filter>("todos");
  const [adjust, setAdjust] = useState<{ variantId: string; label: string; stock: number } | null>(null);

  const rows = products.flatMap((p) => p.variants.map((v) => ({ p, v })))
    .filter(({ p, v }) => (gender === "todos" || p.gender === gender) && (filter === "todos" || (filter === "agotado" ? v.stock === 0 : v.stock > 0 && v.stock <= settings.lowStock)) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));
  const all = products.flatMap((p) => p.variants.map((v) => ({ p, v })));
  const units = all.reduce((a, r) => a + r.v.stock, 0);
  const atCost = all.reduce((a, r) => a + r.v.stock * r.p.cost, 0);
  const atPrice = all.reduce((a, r) => a + r.v.stock * r.p.price, 0);

  const quick = (variantId: string, delta: number) => { adjustStock(variantId, delta, delta > 0 ? "Ingreso rápido" : "Salida rápida"); };

  return (
    <>
      <PageHead title="Inventario" sub="Stock por talla y color. Los pedidos, ventas y apartados descuentan unidades automáticamente." />
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Unidades en stock" value={units.toLocaleString("es-CO")} icon="layers" />
        <Kpi label="Inventario al costo" value={money(atCost)} icon="wallet" />
        <Kpi label="Valor de venta" value={money(atPrice)} icon="tag" hint={`Ganancia potencial ${money(atPrice - atCost)}`} />
        <Kpi label="Tallas agotadas" value={String(all.filter((r) => r.v.stock === 0).length)} tone="warn" icon="box" hint={`${all.filter((r) => r.v.stock > 0 && r.v.stock <= settings.lowStock).length} con stock bajo`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Panel>
          <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_170px] sm:p-4">
            <div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-10" placeholder="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Select<Gender | "todos"> value={gender} onChange={setGender} options={[{ value: "todos", label: "Mujer y hombre" }, ...GENDERS.map((g) => ({ value: g.id, label: g.name }))]} />
            <div className="no-scrollbar flex gap-2 overflow-x-auto sm:col-span-2">
              {([["todos", "Todo"], ["bajo", `Stock bajo (≤ ${settings.lowStock})`], ["agotado", "Agotados"]] as const).map(([k, l]) => <button key={k} className="chip" data-on={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
            </div>
          </div>
          {rows.length === 0 ? <Empty icon="check" title="Nada por aquí" text="No hay variantes con este filtro." /> : (
            <table className="tbl tbl-stack">
              <thead><tr><th>Producto</th><th className="hide-sm">Variante</th><th className="num">Stock</th><th /></tr></thead>
              <tbody>
                {rows.map(({ p, v }) => (
                  <tr key={v.id}>
                    <td><div className="flex items-center gap-3"><Img src={productImage(p, v.color)} alt="" className="h-12 w-9 flex-none rounded-md" /><div className="min-w-0"><p className="truncate">{p.name}</p><p className="text-[12px] text-muted"><span className="sm:hidden">{v.color} · Talla {v.size} · </span>{categoryName(p.category)}</p></div></div></td>
                    <td className="hide-sm text-[14px]">{v.color} · <b className="font-normal">{v.size}</b></td>
                    <td className="num end self-center"><span className={`pill ${v.stock === 0 ? "bg-[#f6dccf] text-[#8a3f22]" : v.stock <= settings.lowStock ? "bg-[#f3e3c9] text-[#7a5418]" : "bg-soft"}`}>{v.stock} und</span></td>
                    <td className="full">
                      <div className="flex justify-end gap-1.5">
                        <button className="mini w-10" aria-label="Restar una unidad" disabled={v.stock === 0} onClick={() => quick(v.id, -1)}><Icon name="minus" size={16} /></button>
                        <button className="mini w-10" aria-label="Sumar una unidad" onClick={() => quick(v.id, 1)}><Icon name="plus" size={16} /></button>
                        <button className="mini" onClick={() => setAdjust({ variantId: v.id, label: `${p.name} · ${v.color} · ${v.size}`, stock: v.stock })}>Ajustar</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title="Movimientos recientes">
          {stockMoves.length === 0 ? <Empty icon="layers" title="Aún no hay movimientos" text="Aquí verás cada entrada y salida de mercancía." /> : (
            <ul className="max-h-[640px] divide-y divide-line overflow-y-auto">
              {stockMoves.slice(0, 60).map((m) => {
                const p = products.find((x) => x.id === m.productId);
                const v = p?.variants.find((x) => x.id === m.variantId);
                return (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-[14px] sm:px-5">
                    <span className={`grid size-8 flex-none place-items-center rounded-full ${m.delta > 0 ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}`}><Icon name={m.delta > 0 ? "arrowUp" : "arrowDown"} size={15} /></span>
                    <div className="min-w-0 flex-1"><p className="truncate">{p?.name ?? "Producto"} {v && <span className="text-muted">· {v.color} {v.size}</span>}</p><p className="text-[12px] text-muted">{m.reason} · {fmtDateTime(m.date)}</p></div>
                    <b className={`font-normal ${m.delta > 0 ? "text-ok" : "text-warn"}`}>{m.delta > 0 ? "+" : ""}{m.delta}</b>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
      {adjust && <AdjustModal {...adjust} onClose={() => setAdjust(null)} />}
    </>
  );
}

function AdjustModal({ variantId, label, stock, onClose }: { variantId: string; label: string; stock: number; onClose: () => void }) {
  const adjustStock = useData((s) => s.adjustStock);
  const [type, setType] = useState<"ingreso" | "salida" | "conteo">("ingreso");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const n = Number(qty) || 0;
  const delta = type === "ingreso" ? n : type === "salida" ? -Math.min(n, stock) : n - stock;
  const save = async () => {
    if (!delta) return onClose();
    setSaving(true);
    await withMinDelay(() => adjustStock(variantId, delta, reason.trim() || (type === "ingreso" ? "Llegó mercancía" : type === "salida" ? "Salida manual" : "Conteo físico")), 500);
    setSaving(false);
    toast(`Stock actualizado: ${stock + delta} unidades`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="Ajustar stock" size="sm" footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar</Button></>}>
      <div className="grid gap-4">
        <p className="text-[14px] text-muted">{label} · hoy hay <b className="font-normal text-ink">{stock}</b></p>
        <div className="grid grid-cols-3 gap-1.5">
          {([["ingreso", "Ingreso"], ["salida", "Salida"], ["conteo", "Conteo"]] as const).map(([k, l]) => <button key={k} className="chip justify-center" data-on={type === k} onClick={() => setType(k)}>{l}</button>)}
        </div>
        <div><label className="label" htmlFor="adj-q">{type === "conteo" ? "Unidades contadas" : "Unidades"}</label><input id="adj-q" className="input" inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} /></div>
        <div><label className="label" htmlFor="adj-r">Motivo (opcional)</label><input id="adj-r" className="input" placeholder="Ej: llegó pedido del proveedor" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        <p className="text-[14px]">Quedarán <b className="font-normal">{stock + delta}</b> unidades.</p>
      </div>
    </Modal>
  );
}
