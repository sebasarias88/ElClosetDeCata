"use client";

import { useState } from "react";
import { categoryName } from "@/lib/catalog";
import { DAY, fmtDate, fmtDateShort, fromInputDate, money, onlyDigits, pct, startOfDay, toInputDate } from "@/lib/format";
import { finance, groupSales, PERIODS, periodRange, type PeriodId } from "@/lib/selectors";
import { useData, useNow } from "@/lib/store";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { Bars, CHANNELS, dayTick, Empty, Kpi, PageHead, Panel, ShareRows } from "./kit";

export function FinanceView() {
  const { orders, expenses, layaways, products, deleteExpense } = useData();
  const [period, setPeriod] = useState<PeriodId>("30d");
  const [adding, setAdding] = useState(false);
  const now = useNow();
  const range = periodRange(period, now);
  const f = finance(orders, expenses, layaways, range);

  // daily (or monthly for the year) revenue vs profit
  const days = Math.max(1, Math.round((startOfDay(range[1]) - startOfDay(range[0])) / DAY) + 1);
  const byMonth = days > 62;
  const buckets: { label: string; value: number; sub: string; tick?: string }[] = [];
  if (byMonth) {
    const y = new Date(range[0]).getFullYear();
    for (let m = 0; m <= new Date(range[1]).getMonth(); m++) {
      const r: [number, number] = [new Date(y, m, 1).getTime(), new Date(y, m + 1, 1).getTime() - 1];
      const fm = finance(orders, expenses, layaways, r);
      buckets.push({ label: new Date(y, m, 1).toLocaleDateString("es-CO", { month: "short" }), value: fm.revenue, sub: `utilidad ${money(fm.net)}` });
    }
  } else {
    for (let i = 0; i < days; i++) {
      const d0 = startOfDay(range[0]) + i * DAY;
      const fd = f.sold.filter((o) => o.createdAt >= d0 && o.createdAt < d0 + DAY);
      buckets.push({ label: fmtDateShort(d0), value: fd.reduce((a, o) => a + o.total, 0), sub: `${fd.length} ventas`, tick: dayTick(d0) });
    }
  }

  const byCat = groupSales(f.sold, (_, i) => categoryName(products.find((p) => p.id === i.productId)?.category ?? "otros"));
  const byGender = groupSales(f.sold, (_, i) => { const g = products.find((p) => p.id === i.productId)?.gender; return g === "hombre" ? "Hombre" : g === "unisex" ? "Capilar y corporal" : "Mujer"; });
  const byPay = [...f.sold.reduce((m, o) => m.set(o.paymentMethod, (m.get(o.paymentMethod) ?? 0) + o.total), new Map<string, number>())].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const byChannel = [...f.sold.reduce((m, o) => m.set(CHANNELS[o.channel], (m.get(CHANNELS[o.channel]) ?? 0) + o.total), new Map<string, number>())].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const exp = expenses.filter((e) => e.date >= range[0] && e.date <= range[1]);
  const expByCat = [...exp.reduce((m, e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount), new Map<string, number>())].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  return (
    <>
      <PageHead title="Ganancias y gastos" sub="Ventas pagadas menos costo de la mercancía y gastos del negocio."
        actions={<><Select<PeriodId> className="w-52" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p.id, label: p.name }))} /><button className="btn btn-sm" onClick={() => setAdding(true)}><Icon name="plus" size={16} />Registrar gasto</button></>} />

      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Ventas" icon="chart" value={money(f.revenue)} hint={`${f.count} ventas · ${f.units} prendas`} />
        <Kpi label="Costo de mercancía" icon="box" value={money(f.cogs)} hint={`Ganancia bruta ${money(f.gross)}`} />
        <Kpi label="Gastos" icon="receipt" value={money(f.expenses)} hint={`${exp.length} registros`} />
        <Kpi label="Utilidad neta" icon="wallet" value={money(f.net)} tone={f.net < 0 ? "warn" : "ok"} hint={`Margen neto ${pct(f.margin)}`} />
      </div>

      <Panel title={byMonth ? "Ventas por mes" : "Ventas por día"}>
        {f.revenue === 0 ? <Empty icon="chart" title="Sin ventas pagadas en este periodo" /> : <Bars data={buckets} height={220} />}
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
          {[["Ticket promedio", money(f.avgTicket)], ["Descuentos dados", money(f.discounts)], ["Envíos cobrados", money(f.shipping)], ["Abonos de apartados", money(f.deposits)]].map(([k, v]) => <div key={k} className="bg-paper px-4 py-3"><p className="text-[12px] text-muted">{k}</p><p className="whitespace-nowrap">{v}</p></div>)}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ventas por categoría"><ShareRows rows={byCat.map((r) => ({ label: r.key, value: r.revenue, extra: `${r.units} und` }))} /></Panel>
        <Panel title="Mujer, hombre y cuidado"><ShareRows rows={byGender.map((r) => ({ label: r.key, value: r.revenue, extra: `${r.units} und` }))} /></Panel>
        <Panel title="Medios de pago"><ShareRows rows={byPay} /></Panel>
        <Panel title="Canales de venta"><ShareRows rows={byChannel} /></Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Gastos por tipo"><ShareRows rows={expByCat} /></Panel>
        <Panel title="Gastos registrados" actions={<button className="mini" onClick={() => setAdding(true)}><Icon name="plus" size={16} />Agregar</button>}>
          {exp.length === 0 ? <Empty icon="receipt" title="Sin gastos en este periodo" /> : (
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
              {exp.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1"><p className="truncate">{e.description}</p><p className="text-[12px] text-muted">{e.category} · {fmtDate(e.date)}</p></div>
                  <span className="whitespace-nowrap">{money(e.amount)}</span>
                  <button className="grid size-9 place-items-center rounded-full text-muted hover:bg-soft hover:text-warn" aria-label="Eliminar gasto" onClick={async () => { if (await confirmDialog("Eliminar gasto", `¿Eliminar "${e.description}" por ${money(e.amount)}?`, "Eliminar")) { deleteExpense(e.id); toast("Gasto eliminado"); } }}><Icon name="trash" size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {adding && <ExpenseModal onClose={() => setAdding(false)} />}
    </>
  );
}

function ExpenseModal({ onClose }: { onClose: () => void }) {
  const addExpense = useData((s) => s.addExpense);
  const [category, setCategory] = useState<ExpenseCategory>("Servicios");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => toInputDate(Date.now()));
  const [err, setErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!description.trim() || !Number(amount)) { setErr(true); return; }
    setSaving(true);
    await withMinDelay(() => addExpense({ category, description: description.trim(), amount: Number(amount), date: fromInputDate(date) + 12 * 3_600_000 }), 500);
    setSaving(false);
    toast("Gasto registrado");
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="Registrar gasto" size="sm" footer={<><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar</Button></>}>
      <div className="grid gap-4">
        <div><span className="label">Tipo de gasto</span><Select<ExpenseCategory> value={category} onChange={setCategory} options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))} /></div>
        <div><label className="label" htmlFor="ex-d">Descripción</label><input id="ex-d" className="input" placeholder="Ej: Pauta de Instagram" value={description} aria-invalid={err && !description.trim()} onChange={(e) => setDescription(e.target.value)} /></div>
        <div className="grid gap-3 min-[380px]:grid-cols-2">
          <div><label className="label" htmlFor="ex-a">Valor</label><input id="ex-a" className="input" inputMode="numeric" value={amount ? Number(amount).toLocaleString("es-CO") : ""} aria-invalid={err && !Number(amount)} onChange={(e) => setAmount(onlyDigits(e.target.value))} /></div>
          <div><label className="label" htmlFor="ex-f">Fecha</label><input id="ex-f" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        </div>
      </div>
    </Modal>
  );
}
