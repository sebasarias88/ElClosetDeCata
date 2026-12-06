"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PAYMENT_METHODS } from "@/lib/catalog";
import { firstName, fmtDateTime, money, onlyDigits, waLink } from "@/lib/format";
import { useData } from "@/lib/store";
import type { Channel, DeliveryType, Order, OrderItem, OrderStatus, PaymentMethod } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { confirmDialog } from "@/components/ui/Confirm";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { Select } from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { Toggle } from "@/components/ui/Toggle";
import { CHANNELS, CustomerSelect, Empty, ItemPicker, PageHead, PaidPill, Panel, STATUS, StatusPill } from "./kit";

const FLOW: OrderStatus[] = ["pendiente", "confirmado", "enviado", "entregado"];

export function OrdersView() {
  const orders = useData((s) => s.orders);
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<OrderStatus | "todos" | "por-cobrar">("todos");
  const [channel, setChannel] = useState<Channel | "todos">("todos");
  const [q, setQ] = useState("");
  const [sale, setSale] = useState(false);
  const openId = params.get("id");
  const setOpenId = (id: string | null) => router.replace(id ? `/admin/pedidos?id=${id}` : "/admin/pedidos", { scroll: false });

  const counts = useMemo(() => {
    const c: Record<string, number> = { todos: orders.length, "por-cobrar": orders.filter((o) => o.status !== "cancelado" && o.paymentStatus === "pendiente").length };
    FLOW.concat("cancelado").forEach((s) => (c[s] = orders.filter((o) => o.status === s).length));
    return c;
  }, [orders]);

  const list = orders.filter((o) => {
    if (tab === "por-cobrar" ? !(o.status !== "cancelado" && o.paymentStatus === "pendiente") : tab !== "todos" && o.status !== tab) return false;
    if (channel !== "todos" && o.channel !== channel) return false;
    const t = q.trim().toLowerCase();
    return !t || `${o.number} ${o.customer.name} ${o.customer.phone} ${o.customer.city}`.toLowerCase().includes(t);
  });

  return (
    <>
      <PageHead title="Pedidos" sub="Pedidos de la tienda web, WhatsApp, Instagram y ventas en tienda física."
        actions={<button className="btn btn-sm" onClick={() => setSale(true)}><Icon name="plus" size={16} />Registrar venta</button>} />
      <Panel>
        <div className="grid gap-3 border-b border-line p-3 sm:p-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {([["todos", "Todos"], ["pendiente", "Pendientes"], ["confirmado", "Confirmados"], ["enviado", "Enviados"], ["entregado", "Entregados"], ["por-cobrar", "Por cobrar"], ["cancelado", "Cancelados"]] as const).map(([k, l]) => (
              <button key={k} className="chip" data-on={tab === k} onClick={() => setTab(k)}>{l} <span className="opacity-60">{counts[k]}</span></button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
            <div className="relative"><Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-10" placeholder="Buscar por número, clienta, celular o ciudad" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Select<Channel | "todos"> value={channel} onChange={setChannel} options={[{ value: "todos", label: "Todos los canales" }, ...Object.entries(CHANNELS).map(([value, label]) => ({ value: value as Channel, label }))]} />
          </div>
        </div>
        {list.length === 0 ? <Empty icon="orders" title="No hay pedidos con estos filtros" /> : (
          <table className="tbl tbl-stack">
            <thead><tr><th>Pedido</th><th>Clienta</th><th className="hide-sm">Canal</th><th>Estado</th><th>Pago</th><th className="num">Total</th></tr></thead>
            <tbody>
              {list.slice(0, 120).map((o) => (
                <tr key={o.id} className="cursor-pointer" onClick={() => setOpenId(o.id)}>
                  <td><b className="font-normal">#{o.number}</b><span className="block text-[12px] text-muted">{fmtDateTime(o.createdAt)}</span></td>
                  <td className="end sm:text-left"><span className="block max-w-[220px] truncate">{o.customer.name}</span><span className="block text-[12px] text-muted">{o.customer.city}{o.wholesale ? " · Mayorista" : ""}</span></td>
                  <td className="hide-sm text-[14px] text-muted">{CHANNELS[o.channel]}</td>
                  <td><StatusPill s={o.status} /></td>
                  <td className="end sm:text-left"><PaidPill paid={o.paymentStatus === "pagado"} /></td>
                  <td className="num full sm:table-cell">{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <OrderDrawer id={openId} onClose={() => setOpenId(null)} />
      <NewSaleModal open={sale} onClose={() => setSale(false)} />
    </>
  );
}

const templates = (o: Order) => [
  { label: "Confirmar pedido", text: `Hola ${firstName(o.customer.name)} 🤍 Confirmamos tu pedido #${o.number} por ${money(o.total)}. ${o.paymentStatus === "pagado" ? "Ya recibimos tu pago, ¡gracias!" : `Para despacharlo, el pago es por ${o.paymentMethod}.`}` },
  { label: "Enviar guía", text: `Hola ${firstName(o.customer.name)}, tu pedido #${o.number} ya va en camino 📦${o.trackingCode ? ` Tu guía es ${o.trackingCode}.` : ""} ¡Gracias por comprar en El Closet de Cata!` },
  { label: "Recordar pago", text: `Hola ${firstName(o.customer.name)}, tu pedido #${o.number} está separado. Nos falta confirmar el pago de ${money(o.total)} por ${o.paymentMethod}. ¿Te ayudamos? 🤍` },
  { label: "Agradecer y pedir reseña", text: `Hola ${firstName(o.customer.name)}, ¿cómo te quedó tu pedido? 🤍 Nos encantaría ver tu look: etiquétanos en Instagram @elclosetdecata01.` },
];

function OrderDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const o = useData((s) => s.orders.find((x) => x.id === id));
  const { updateOrder, cancelOrder } = useData();
  const [saving, setSaving] = useState<string | null>(null);
  const [tracking, setTracking] = useState<{ id: string | null; value: string }>({ id: null, value: "" });
  const trackingValue = tracking.id === o?.id ? tracking.value : o?.trackingCode ?? "";

  const run = async (key: string, fn: () => void, msg: string) => {
    setSaving(key);
    await withMinDelay(fn, 450);
    setSaving(null);
    toast(msg);
  };

  return (
    <Drawer open={!!o} onClose={onClose} title={o ? `Pedido #${o.number}` : ""} width="w-[min(520px,100%)]">
      {o && (
        <div className="grid gap-6 py-5">
          <div className="flex flex-wrap items-center gap-2"><StatusPill s={o.status} /><PaidPill paid={o.paymentStatus === "pagado"} /><span className="pill bg-soft">{CHANNELS[o.channel]}</span>{o.wholesale && <span className="pill bg-soft">Mayorista</span>}</div>

          {o.status !== "cancelado" && (
            <div>
              <p className="label">Estado del pedido</p>
              <div className="grid grid-cols-4 gap-1.5">
                {FLOW.map((s, i) => {
                  const reached = FLOW.indexOf(o.status) >= i;
                  return (
                    <button key={s} onClick={() => run("st-" + s, () => updateOrder(o.id, { status: s }), `Pedido #${o.number}: ${STATUS[s].label.toLowerCase()}`)} data-loading={saving === "st-" + s}
                      className={`mini relative min-h-12 flex-col gap-0 px-1 text-[12px] ${reached ? "border-ink bg-ink text-bg hover:border-ink" : ""}`}>
                      {STATUS[s].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
            <div><p>Pago recibido</p><p className="text-[13px] text-muted">{o.paymentMethod}</p></div>
            <Toggle on={o.paymentStatus === "pagado"} label="Pago recibido" onChange={(v) => { updateOrder(o.id, { paymentStatus: v ? "pagado" : "pendiente" }); toast(v ? "Pago registrado" : "Marcado como por cobrar"); }} />
          </div>

          {o.delivery === "envio" && o.status !== "cancelado" && (
            <div>
              <label className="label" htmlFor="trk">Número de guía</label>
              <div className="flex gap-2">
                <input id="trk" className="input" placeholder="Ej: Servientrega 123456" value={trackingValue} onChange={(e) => setTracking({ id: o.id, value: e.target.value })} />
                <Button variant="ghost" size="sm" className="min-h-12" loading={saving === "trk"} onClick={() => run("trk", () => updateOrder(o.id, { trackingCode: trackingValue.trim(), status: o.status === "pendiente" || o.status === "confirmado" ? "enviado" : o.status }), "Guía guardada")}>Guardar</Button>
              </div>
            </div>
          )}

          <div className="grid gap-1.5 rounded-xl bg-soft/60 p-4 text-[14px]">
            <p className="font-serif text-[20px]">{o.customer.name}</p>
            <p className="text-muted">CC {o.customer.doc || "—"} · {o.customer.phone}</p>
            <p className="text-muted">{o.delivery === "envio" ? `Envío a ${o.customer.address}, ${o.customer.city}` : "Recoge en tienda"}</p>
            {o.notes && <p>Nota: {o.notes}</p>}
            <p className="text-[12px] text-muted">{fmtDateTime(o.createdAt)}</p>
          </div>

          <div>
            <p className="label">WhatsApp a la clienta</p>
            <div className="flex flex-wrap gap-2">
              {templates(o).map((t) => (
                <a key={t.label} href={waLink(o.customer.phone, t.text)} target="_blank" rel="noopener" className="chip"><WhatsAppLogo size={14} className="text-[#1f6b45]" />{t.label}</a>
              ))}
            </div>
          </div>

          <div className="divide-y divide-line rounded-xl border border-line">
            {o.items.map((i) => (
              <div key={i.variantId} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 p-3">
                <Img src={i.image || "/images/brand/monogram.png"} alt="" className="h-14 w-11 rounded-md" />
                <div className="min-w-0"><p className="truncate">{i.name}</p><p className="text-[12px] text-muted">{i.color} · {i.size} · x{i.qty} · costo {money(i.cost * i.qty)}</p></div>
                <span className="whitespace-nowrap">{money(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <dl className="grid gap-1.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Descuento {o.coupon ?? ""}</dt><dd>−{money(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd>{o.shipping ? money(o.shipping) : "Gratis"}</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-2"><dt>Total</dt><dd className="font-serif text-[28px] font-medium">{money(o.total)}</dd></div>
            <div className="flex justify-between text-[14px]"><dt className="text-muted">Ganancia bruta</dt><dd className="text-ok">{money(o.total - o.shipping - o.items.reduce((a, i) => a + i.cost * i.qty, 0))}</dd></div>
          </dl>
          {o.status !== "cancelado" && (
            <button className="mini mini-danger min-h-11 justify-self-start" onClick={async () => { if (await confirmDialog("Cancelar pedido", `El pedido #${o.number} se cancela y las prendas vuelven al inventario.`, "Cancelar pedido")) { cancelOrder(o.id); toast("Pedido cancelado y stock devuelto"); } }}>
              <Icon name="close" size={16} />Cancelar pedido
            </button>
          )}
        </div>
      )}
    </Drawer>
  );
}

/* ---------------- manual sale (POS) ---------------- */

export function NewSaleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { customers, createOrder, settings } = useData();
  const [customerId, setCustomerId] = useState("");
  const [quick, setQuick] = useState({ name: "", phone: "" });
  const [newCustomer, setNewCustomer] = useState(false);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [pay, setPay] = useState<PaymentMethod>("Efectivo");
  const [channel, setChannel] = useState<Channel>("tienda");
  const [delivery, setDelivery] = useState<DeliveryType>("recoger");
  const [paid, setPaid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const customer = customers.find((c) => c.id === customerId);
  const wholesale = customer?.type === "mayorista";
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const shipping = delivery === "envio" && subtotal < settings.freeShippingFrom ? settings.shippingCost : 0;
  const total = Math.max(0, subtotal - discount + shipping);
  const reset = () => { setCustomerId(""); setQuick({ name: "", phone: "" }); setItems([]); setDiscount(0); setPay("Efectivo"); setChannel("tienda"); setDelivery("recoger"); setPaid(true); setErr(""); setNewCustomer(false); };

  const save = async () => {
    if (!items.length) return setErr("Agrega al menos un producto.");
    if (!customer && !(newCustomer && quick.name.trim() && onlyDigits(quick.phone).length >= 10)) return setErr("Elige una clienta o crea una con nombre y celular.");
    setSaving(true);
    const o = await withMinDelay(() => createOrder({
      customerId: customer?.id,
      customer: customer ? { name: customer.name, phone: customer.phone, doc: customer.doc, city: customer.city, address: customer.address } : { name: quick.name.trim(), phone: onlyDigits(quick.phone), doc: "", city: settings.city, address: "" },
      items, discount, shipping, paymentMethod: pay, paid, channel, delivery, wholesale,
    }), 700);
    setSaving(false);
    toast(`Venta #${o.number} registrada por ${money(o.total)}`);
    reset();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Registrar venta" size="lg"
      footer={<><span className="mr-auto w-full self-center font-serif sm:w-auto text-[26px]">{money(total)}</span><Button variant="ghost" size="sm" onClick={onClose}>Cancelar</Button><Button size="sm" loading={saving} onClick={save}>Guardar venta</Button></>}>
      <div className="grid gap-5">
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="label mb-0">Clienta</span><button type="button" className="text-[13px] text-bronze underline" onClick={() => { setNewCustomer(!newCustomer); setCustomerId(""); }}>{newCustomer ? "Elegir existente" : "+ Clienta nueva"}</button></div>
          {newCustomer ? (
            <div className="grid gap-3 sm:grid-cols-2"><input className="input" placeholder="Nombre" value={quick.name} onChange={(e) => setQuick({ ...quick, name: e.target.value })} /><input className="input" placeholder="Celular" inputMode="tel" value={quick.phone} onChange={(e) => setQuick({ ...quick, phone: e.target.value })} /></div>
          ) : <CustomerSelect value={customerId} onChange={(id) => { setCustomerId(id); }} />}
          {wholesale && <p className="mt-1.5 text-[13px] text-bronze">Clienta mayorista: se usan precios por mayor.</p>}
        </div>
        <div><span className="label">Productos</span><ItemPicker items={items} onChange={setItems} wholesale={wholesale} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><span className="label">Canal</span><Select<Channel> value={channel} onChange={(v) => { setChannel(v); if (v === "tienda") setDelivery("recoger"); }} options={Object.entries(CHANNELS).map(([value, label]) => ({ value: value as Channel, label }))} /></div>
          <div><span className="label">Entrega</span><Select<DeliveryType> value={delivery} onChange={setDelivery} options={[{ value: "recoger", label: "Entregado / recoge en tienda" }, { value: "envio", label: "Envío a domicilio" }]} /></div>
          <div><span className="label">Medio de pago</span><Select<PaymentMethod> value={pay} onChange={setPay} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} /></div>
          <div><label className="label" htmlFor="ns-disc">Descuento ($)</label><input id="ns-disc" className="input" inputMode="numeric" value={discount || ""} placeholder="0" onChange={(e) => setDiscount(Number(onlyDigits(e.target.value)) || 0)} /></div>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-4"><div><p>Pago recibido</p><p className="text-[13px] text-muted">Desactívalo si queda por cobrar.</p></div><Toggle on={paid} onChange={setPaid} label="Pago recibido" /></div>
        <dl className="grid gap-1 text-[14px]">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between"><dt className="text-muted">Descuento</dt><dd>−{money(discount)}</dd></div>}
          {shipping > 0 && <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd>{money(shipping)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Ganancia estimada</dt><dd className="text-ok">{money(subtotal - discount - items.reduce((a, i) => a + i.cost * i.qty, 0))}</dd></div>
        </dl>
        {err && <p className="text-[14px] text-warn">{err}</p>}
      </div>
    </Modal>
  );
}
