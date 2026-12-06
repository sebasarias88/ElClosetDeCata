"use client";

import { useMemo, useState, type ReactNode } from "react";
import { categoryName } from "@/lib/catalog";
import { fmtDateShort, money, shortMoney } from "@/lib/format";
import { productImage } from "@/lib/selectors";
import { useData } from "@/lib/store";
import type { Customer, OrderItem, OrderStatus, Product } from "@/lib/types";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Select } from "@/components/ui/Select";

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[clamp(32px,3vw,44px)]">{title}</h1>{sub && <p className="mt-1 text-muted">{sub}</p>}</div>
      {actions && <div className="grid w-full grid-cols-1 gap-2.5 min-[420px]:flex min-[420px]:w-auto min-[420px]:flex-wrap [&>*]:w-full min-[420px]:[&>*]:w-auto">{actions}</div>}
    </div>
  );
}

export function DemoNote() {
  return <p className="rounded-xl bg-soft px-4 py-2.5 text-[13px] text-muted">Modo demo: los datos viven en este navegador. Al conectar Supabase, todo queda en la base de datos y se sincroniza entre dispositivos.</p>;
}

export function Kpi({ label, value, hint, icon, tone }: { label: string; value: string; hint?: ReactNode; icon?: IconName; tone?: "ok" | "warn" }) {
  return (
    <div className="card-panel grid gap-1 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-[13px] text-muted"><span>{label}</span>{icon && <Icon name={icon} size={18} className="text-bronze" />}</div>
      <b className={`whitespace-nowrap font-serif text-[clamp(20px,5.6vw,34px)] xl:text-[34px] font-medium leading-tight ${tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : ""}`}>{value}</b>
      {hint && <span className="text-[13px] text-muted">{hint}</span>}
    </div>
  );
}

export function Panel({ title, actions, children, className = "" }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-panel overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          {title && <h2 className="text-[24px]">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon = "sparkle", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
      <Icon name={icon} size={30} className="text-bronze" />
      <h3 className="text-[24px]">{title}</h3>
      {text && <p className="max-w-[44ch] text-[14px] text-muted">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  pendiente: { label: "Pendiente", cls: "bg-[#f3e3c9] text-[#7a5418]" },
  confirmado: { label: "Confirmado", cls: "bg-[#e3e5f3] text-[#3b4485]" },
  enviado: { label: "Enviado", cls: "bg-[#dcebf0] text-[#245868]" },
  entregado: { label: "Entregado", cls: "bg-[#ddeedf] text-[#2d6239]" },
  cancelado: { label: "Cancelado", cls: "bg-[#eee] text-[#777]" },
};
export const StatusPill = ({ s }: { s: OrderStatus }) => <span className={`pill ${STATUS[s].cls}`}>{STATUS[s].label}</span>;
export const PaidPill = ({ paid }: { paid: boolean }) => <span className={`pill ${paid ? "bg-[#ddeedf] text-[#2d6239]" : "bg-[#f6dccf] text-[#8a3f22]"}`}>{paid ? "Pagado" : "Por cobrar"}</span>;

export const CHANNELS = { web: "Tienda web", tienda: "Tienda física", whatsapp: "WhatsApp", instagram: "Instagram" } as const;

/** Bar chart in plain HTML/CSS (no chart library). Y labels sit in their own gutter so they never cover bars. */
export function Bars({ data, height = 200 }: { data: { label: string; value: number; sub?: string; tick?: string }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = Math.max(1, Math.ceil(data.length / 6));
  return (
    <div className="px-4 pb-4 pt-6 sm:px-5">
      <div className="relative pr-12" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2 right-0 text-[10px] leading-none text-muted">{shortMoney(max * f)}</span>
          </div>
        ))}
        <div className="relative flex h-full items-end gap-[2px] sm:gap-1.5">
          {data.map((d, i) => (
            <div key={i} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-t-[3px] bg-bronze-2 transition-colors group-hover:bg-bronze" style={{ height: `${Math.max(d.value ? 2 : 0, (d.value / max) * 100)}%` }} />
              <div className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-deep px-2.5 py-1.5 text-[12px] text-white group-hover:block ${i < data.length / 2 ? "left-0" : "right-0"}`}>
                <b className="font-normal">{money(d.value)}</b><br /><span className="text-white/70">{d.label}{d.sub ? ` · ${d.sub}` : ""}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="relative mr-12 mt-2 h-4">
        {data.map((d, i) => i % step === 0 && (
          <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] text-muted" style={{ left: `${((i + 0.5) / data.length) * 100}%` }}>{d.tick ?? d.label}</span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal share rows for breakdowns. */
export function ShareRows({ rows, format = money }: { rows: { label: string; value: number; extra?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <Empty title="Sin datos en este periodo" />;
  return (
    <div className="grid gap-3.5 p-4 sm:p-5">
      {rows.map((r) => (
        <div key={r.label} className="grid gap-1.5">
          <div className="flex justify-between gap-3 text-[14px]"><span className="truncate">{r.label}</span><span className="whitespace-nowrap">{format(r.value)}{r.extra && <span className="text-muted"> · {r.extra}</span>}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-bronze" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export const dayLabel = (t: number) => fmtDateShort(t);
export const dayTick = (t: number) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };

/* ---------- pickers ---------- */

export function CustomerSelect({ value, onChange, invalid }: { value: string; onChange: (id: string) => void; invalid?: boolean }) {
  const customers = useData((s) => s.customers);
  return (
    <Select searchable invalid={invalid} value={value} onChange={onChange} placeholder="Busca una clienta"
      options={customers.map((c: Customer) => ({ value: c.id, label: c.name, hint: `${c.phone} · ${c.city}${c.type === "mayorista" ? " · Mayorista" : ""}` }))} />
  );
}

/** Search products and add a specific color/size to a list of items. */
export function ItemPicker({ items, onChange, wholesale = false }: { items: OrderItem[]; onChange: (items: OrderItem[]) => void; wholesale?: boolean }) {
  const products = useData((s) => s.products);
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<Product | null>(null);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? products.filter((p) => `${p.name} ${categoryName(p.category)}`.toLowerCase().includes(t)).slice(0, 6) : [];
  }, [q, products]);

  const addVariant = (p: Product, variantId: string) => {
    const v = p.variants.find((x) => x.id === variantId)!;
    const ex = items.find((i) => i.variantId === variantId);
    if (ex) onChange(items.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(v.stock, i.qty + 1) } : i)));
    else onChange([...items, { productId: p.id, variantId, name: p.name, color: v.color, size: v.size, qty: 1, price: wholesale ? p.wholesalePrice : p.price, cost: p.cost, image: productImage(p, v.color) }]);
    setPick(null);
    setQ("");
  };
  const stockOf = (variantId: string) => products.flatMap((p) => p.variants).find((v) => v.id === variantId)?.stock ?? 0;

  return (
    <div className="grid gap-3">
      <div className="relative">
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-10" placeholder="Busca un producto para agregar" value={q} onChange={(e) => { setQ(e.target.value); setPick(null); }} />
        {results.length > 0 && !pick && (
          <div className="pop absolute inset-x-0 top-[calc(100%+6px)] z-40 grid gap-1 rounded-xl border border-line bg-paper p-1.5 shadow-xl">
            {results.map((p) => (
              <button type="button" key={p.id} onClick={() => setPick(p)} className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-soft">
                <Img src={productImage(p)} alt="" className="h-12 w-9 flex-none rounded-md" />
                <span className="min-w-0 flex-1"><span className="block truncate">{p.name}</span><span className="text-[12px] text-muted">{money(wholesale ? p.wholesalePrice : p.price)} · {p.variants.reduce((a, v) => a + v.stock, 0)} en stock</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
      {pick && (
        <div className="pop rounded-xl border border-line bg-bg p-3">
          <div className="mb-2 flex items-center justify-between"><b className="font-normal">{pick.name}: elige color y talla</b><button type="button" onClick={() => setPick(null)} className="text-[13px] text-muted underline">Cancelar</button></div>
          <div className="flex flex-wrap gap-2">
            {pick.variants.map((v) => (
              <button type="button" key={v.id} disabled={v.stock === 0} onClick={() => addVariant(pick, v.id)} className="chip disabled:opacity-40">
                {pick.colors.length > 1 && <i className="size-3.5 rounded-full border border-line" style={{ background: pick.colors.find((c) => c.name === v.color)?.hex }} />}
                {pick.colors.length > 1 ? `${v.color} · ` : ""}{v.size}<span className="text-[12px] opacity-60">({v.stock})</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {items.length > 0 && (
        <div className="divide-y divide-line rounded-xl border border-line">
          {items.map((i) => (
            <div key={i.variantId} className="grid grid-cols-[40px_1fr_auto] items-center gap-3 p-2.5 sm:grid-cols-[40px_1fr_auto_auto]">
              <Img src={i.image || "/images/brand/monogram.png"} alt="" className="h-12 w-10 rounded-md" />
              <div className="min-w-0"><p className="truncate text-[14px]">{i.name}</p><p className="text-[12px] text-muted">{i.color} · {i.size}</p></div>
              <div className="col-span-3 flex items-center gap-2 sm:col-span-1">
                <div className="inline-flex h-9 items-center rounded-full border border-line">
                  <button type="button" className="grid h-full w-8 place-items-center" onClick={() => onChange(items.map((x) => (x.variantId === i.variantId ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))} aria-label="Menos"><Icon name="minus" size={14} /></button>
                  <span className="min-w-5 text-center text-[14px]">{i.qty}</span>
                  <button type="button" className="grid h-full w-8 place-items-center disabled:opacity-30" disabled={i.qty >= stockOf(i.variantId)} onClick={() => onChange(items.map((x) => (x.variantId === i.variantId ? { ...x, qty: x.qty + 1 } : x)))} aria-label="Más"><Icon name="plus" size={14} /></button>
                </div>
                <input className="input min-h-9 w-[118px] py-1 text-right text-[14px]" inputMode="numeric" aria-label="Precio unitario" value={i.price ? i.price.toLocaleString("es-CO") : ""}
                  onChange={(e) => onChange(items.map((x) => (x.variantId === i.variantId ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))} />
                <button type="button" className="grid size-9 place-items-center rounded-full text-muted hover:bg-soft hover:text-warn sm:hidden" onClick={() => onChange(items.filter((x) => x.variantId !== i.variantId))} aria-label="Quitar"><Icon name="trash" size={16} /></button>
              </div>
              <button type="button" className="hidden size-9 place-items-center rounded-full text-muted hover:bg-soft hover:text-warn sm:grid" onClick={() => onChange(items.filter((x) => x.variantId !== i.variantId))} aria-label="Quitar"><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
