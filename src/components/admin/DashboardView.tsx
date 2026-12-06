"use client";

import Link from "next/link";
import { useState } from "react";
import { fmtDateShort, money, pct, waLink } from "@/lib/format";
import { buildReminders, dailySeries, finance, groupSales, layawayBalance, periodRange, productImage, REMINDER_LABEL } from "@/lib/selectors";
import { useData, useNow } from "@/lib/store";
import { Img } from "@/components/ui/Img";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Bars, dayTick, DemoNote, Kpi, PageHead, Panel, StatusPill, Empty } from "./kit";
import { NewSaleModal } from "./OrdersView";

export function DashboardView() {
  const d = useData();
  const [sale, setSale] = useState(false);
  const now = useNow();
  // Rolling 30 days (fairer than "this month" early in the month) vs. the 30 days before.
  const month = finance(d.orders, d.expenses, d.layaways, periodRange("30d", now));
  const prevStart = periodRange("30d", now)[0];
  const prev = finance(d.orders, d.expenses, d.layaways, [prevStart - 30 * 86_400_000, prevStart - 1]);
  const today = finance(d.orders, d.expenses, d.layaways, periodRange("hoy", now));
  const series = dailySeries(d.orders, 30, now);
  const pending = d.orders.filter((o) => o.status === "pendiente");
  const unpaid = d.orders.filter((o) => o.status !== "cancelado" && o.paymentStatus === "pendiente").reduce((a, o) => a + o.total, 0);
  const layBal = d.layaways.filter((l) => l.status === "activo").reduce((a, l) => a + layawayBalance(l), 0);
  const top = groupSales(month.sold, (_, i) => i.productId).slice(0, 5);
  const low = d.products.flatMap((p) => p.variants.filter((v) => v.stock <= d.settings.lowStock).map((v) => ({ p, v }))).sort((a, b) => a.v.stock - b.v.stock);
  const reminders = buildReminders(d, now).filter((r) => !r.done && r.dueDate < now + 86_400_000).slice(0, 5);
  const growth = prev.revenue ? ((month.revenue - prev.revenue) / prev.revenue) * 100 : 0;

  return (
    <>
      <PageHead title="Hola, Cata 🤍" sub={new Date(now).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}
        actions={<><button className="btn btn-sm" onClick={() => setSale(true)}><Icon name="plus" size={16} />Registrar venta</button><Link href="/admin/productos?nuevo=1" className="btn btn-ghost btn-sm">Nuevo producto</Link></>} />
      <DemoNote />

      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Ventas · 30 días" icon="chart" value={money(month.revenue)} hint={<>{prev.revenue ? <span className={growth >= 0 ? "text-ok" : "text-warn"}>{growth >= 0 ? "▲" : "▼"} {pct(Math.abs(growth))}</span> : null} vs. 30 días anteriores</>} />
        <Kpi label="Ganancia neta · 30 días" icon="wallet" value={money(month.net)} tone={month.net < 0 ? "warn" : "ok"} hint={`Margen ${pct(month.margin)} · gastos ${money(month.expenses)}`} />
        <Kpi label="Ventas de hoy" icon="receipt" value={money(today.revenue)} hint={`${today.count} ${today.count === 1 ? "venta" : "ventas"} · ticket prom. ${money(month.avgTicket)}`} />
        <Kpi label="Por cobrar" icon="clock" value={money(unpaid + layBal)} tone={unpaid + layBal > 0 ? "warn" : undefined} hint={`Pedidos ${money(unpaid)} · apartados ${money(layBal)}`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Ventas últimos 30 días" actions={<Link href="/admin/finanzas" className="mini">Ver finanzas</Link>}>
          <Bars data={series.map((s) => ({ label: fmtDateShort(s.day), value: s.revenue, sub: `${s.count} ventas`, tick: dayTick(s.day) }))} />
        </Panel>
        <Panel title="Recordatorios de hoy" actions={<Link href="/admin/recordatorios" className="mini">Ver todos</Link>}>
          {reminders.length === 0 ? <Empty icon="check" title="Todo al día" text="No hay clientes por contactar hoy." /> : (
            <ul className="divide-y divide-line">
              {reminders.map((r) => (
                <li key={r.key} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="grid size-9 flex-none place-items-center rounded-full bg-soft text-bronze"><Icon name={r.kind === "cumpleanos" ? "cake" : r.kind === "saldo-apartado" ? "wallet" : r.kind === "pago-pendiente" ? "cash" : "bell"} size={17} /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[14px]">{r.title}</p><p className="truncate text-[12px] text-muted">{REMINDER_LABEL[r.kind]} · {r.detail}</p></div>
                  {r.phone && <a href={waLink(r.phone, r.message)} target="_blank" rel="noopener" className="grid size-9 flex-none place-items-center rounded-full bg-[#1f6b45] text-white" aria-label="Enviar WhatsApp"><WhatsAppLogo size={15} /></a>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={`Pedidos por atender (${pending.length})`} actions={<Link href="/admin/pedidos" className="mini">Ver pedidos</Link>} className="xl:col-span-2">
          {pending.length === 0 ? <Empty icon="check" title="Sin pedidos pendientes" text="Los pedidos nuevos de la tienda web aparecen aquí." /> : (
            <ul className="divide-y divide-line">
              {pending.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pedidos?id=${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-soft/50 sm:px-5">
                    <span className="w-14 flex-none text-[14px] text-muted">#{o.number}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[15px]">{o.customer.name}</p><p className="truncate text-[12px] text-muted">{o.items.length} {o.items.length === 1 ? "prenda" : "prendas"} · {o.paymentMethod} · {o.customer.city}</p></div>
                    <StatusPill s={o.status} />
                    <span className="hidden w-28 text-right text-[15px] sm:block">{money(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Más vendidos · 30 días">
          {top.length === 0 ? <Empty title="Sin ventas en 30 días" /> : (
            <ul className="divide-y divide-line">
              {top.map((t, i) => {
                const p = d.products.find((x) => x.id === t.key);
                return (
                  <li key={t.key} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                    <span className="w-4 text-[13px] text-muted">{i + 1}</span>
                    {p && <Img src={productImage(p)} alt="" className="h-11 w-8 flex-none rounded-md" />}
                    <div className="min-w-0 flex-1"><p className="truncate text-[14px]">{p?.name ?? "Producto eliminado"}</p><p className="text-[12px] text-muted">{t.units} unidades</p></div>
                    <span className="whitespace-nowrap text-[14px]">{money(t.revenue)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={`Stock bajo (${low.length})`} actions={<Link href="/admin/inventario" className="mini">Ir a inventario</Link>}>
        {low.length === 0 ? <Empty icon="check" title="Inventario sano" /> : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto p-4 sm:p-5">
            {low.slice(0, 14).map(({ p, v }) => (
              <div key={v.id} className="flex w-[220px] flex-none items-center gap-3 rounded-xl border border-line p-2.5">
                <Img src={productImage(p, v.color)} alt="" className="h-14 w-10 flex-none rounded-md" />
                <div className="min-w-0"><p className="truncate text-[14px]">{p.name}</p><p className="text-[12px] text-muted">{v.color} · {v.size}</p><p className={`text-[13px] ${v.stock === 0 ? "text-warn" : "text-bronze"}`}>{v.stock === 0 ? "Agotado" : `Quedan ${v.stock}`}</p></div>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <NewSaleModal open={sale} onClose={() => setSale(false)} />
    </>
  );
}
