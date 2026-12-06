"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PAYMENT_METHODS } from "@/lib/catalog";
import { firstName, fmtDateTime, money, onlyDigits, prettyPhone, waLink } from "@/lib/format";
import { orderMessage } from "@/lib/whatsapp";
import { checkCoupon } from "@/lib/selectors";
import { useCart, useData, useHydrated } from "@/lib/store";
import type { DeliveryType, PaymentMethod } from "@/lib/types";
import { Button, withMinDelay } from "@/components/ui/Button";
import { Icon, type IconName, WhatsAppLogo } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { useCartLines } from "./CartDrawer";

const PAY_INFO: Record<PaymentMethod, { icon: IconName; text: string }> = {
  Efectivo: { icon: "cash", text: "Pagas al recoger en tienda o contra entrega en Armenia." },
  Transferencia: { icon: "bank", text: "Te enviamos los datos de la cuenta por WhatsApp." },
  "Sistecrédito": { icon: "heart", text: "Compra a cuotas con tu cédula. Te enviamos el enlace de aprobación." },
  "Tarjeta de crédito": { icon: "card", text: "Pago con datáfono en tienda o link de pago seguro." },
};

export function CheckoutView() {
  const hydrated = useHydrated();
  const router = useRouter();
  const lines = useCartLines();
  const clear = useCart((s) => s.clear);
  const { settings, coupons, createOrder } = useData();
  const [f, setF] = useState({ name: "", doc: "", phone: "", email: "", city: "", address: "", notes: "" });
  const [delivery, setDelivery] = useState<DeliveryType>("envio");
  const [pay, setPay] = useState<PaymentMethod | "">("");
  const [accept, setAccept] = useState(false);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [couponErr, setCouponErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  if (!hydrated) return <div className="wrap grid gap-6 py-12 lg:grid-cols-[1.3fr_1fr]"><div className="sk h-[560px] rounded-2xl" /><div className="sk h-[380px] rounded-2xl" /></div>;
  if (!lines.length) {
    return (
      <div className="wrap grid justify-items-center gap-4 py-24 text-center">
        <h1 className="text-[40px]">Tu bolsa está vacía</h1>
        <p className="text-muted">Agrega tus prendas favoritas para finalizar la compra.</p>
        <Link href="/tienda" className="btn">Ir a la tienda</Link>
      </div>
    );
  }

  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
  const discount = applied ? Math.min(applied.discount, subtotal) : 0;
  const shipping = delivery === "recoger" || subtotal - discount >= settings.freeShippingFrom ? 0 : settings.shippingCost;
  const total = subtotal - discount + shipping;

  const applyCoupon = async () => {
    if (!code.trim()) return;
    setChecking(true);
    const r = await withMinDelay(() => checkCoupon(coupons, code, subtotal), 600);
    setChecking(false);
    if (r.ok) { setApplied({ code: r.coupon.code, discount: r.discount }); setCouponErr(""); }
    else { setApplied(null); setCouponErr(r.error); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, boolean> = {
      name: f.name.trim().length < 3,
      doc: !/^\d{6,11}$/.test(onlyDigits(f.doc)),
      phone: onlyDigits(f.phone).length < 10,
      city: delivery === "envio" && !f.city.trim(),
      address: delivery === "envio" && !f.address.trim(),
      pay: !pay,
      accept: !accept,
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      // wait for the error state to render, then bring the first invalid field into view
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement) el.focus({ preventScroll: true });
      }, 60);
      return;
    }
    setSending(true);
    const order = await withMinDelay(
      () =>
        createOrder({
          customer: { name: f.name.trim(), doc: onlyDigits(f.doc), phone: onlyDigits(f.phone), email: f.email.trim() || undefined, city: delivery === "envio" ? f.city.trim() : settings.city, address: delivery === "envio" ? f.address.trim() : "Recoge en tienda" },
          items: lines.map((l) => ({ productId: l.p.id, variantId: l.v.id, name: l.p.name, color: l.v.color, size: l.v.size, qty: l.qty, price: l.p.price, cost: l.p.cost, image: l.img })),
          discount,
          shipping,
          coupon: applied?.code,
          paymentMethod: pay as PaymentMethod,
          paid: false,
          channel: "web",
          delivery,
          notes: f.notes.trim() || undefined,
        }),
      900,
    );
    clear();
    router.push(`/pedido/${order.id}`);
  };

  const field = (k: keyof typeof f, label: string, opts: { req?: boolean; type?: string; mode?: "numeric" | "tel" | "email"; auto?: string; hint?: string } = {}) => (
    <div>
      <label htmlFor={`co-${k}`} className="label">{label} {opts.req && <i>*</i>}</label>
      <input id={`co-${k}`} className="input" type={opts.type ?? "text"} inputMode={opts.mode} autoComplete={opts.auto} value={f[k]} aria-invalid={!!errors[k]}
        onChange={(e) => { setF({ ...f, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: false }); }} />
      {errors[k] && <p className="mt-1.5 text-[13px] text-warn">{opts.hint ?? "Revisa este campo."}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="wrap grid items-start gap-8 py-8 sm:py-12 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      <div className="grid gap-8">
        <div><nav className="mb-2 text-[13px] text-muted"><Link href="/">Inicio</Link> / Finalizar compra</nav><h1 className="h-display">Finalizar compra</h1></div>

        <details className="group card-panel lg:hidden">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 text-[15px]"><Icon name="bag" size={18} className="text-bronze" />{lines.reduce((a, l) => a + l.qty, 0)} {lines.reduce((a, l) => a + l.qty, 0) === 1 ? "prenda" : "prendas"} · <span className="text-muted group-open:hidden">ver resumen</span><span className="hidden text-muted group-open:inline">ocultar</span></span>
            <b className="whitespace-nowrap font-serif text-[22px] font-medium">{money(total)}</b>
          </summary>
          <div className="grid gap-3 border-t border-line p-4">
            {lines.map((l) => (
              <div key={l.key} className="grid grid-cols-[44px_1fr_auto] items-center gap-3">
                <Img src={l.img} alt="" className="aspect-[3/4] rounded-md" />
                <div className="min-w-0"><p className="truncate text-[15px]">{l.p.name}</p><p className="text-[12px] text-muted">{l.v.color} · Talla {l.v.size} · x{l.qty}</p></div>
                <span className="whitespace-nowrap text-[14px]">{money(l.lineTotal)}</span>
              </div>
            ))}
          </div>
        </details>

        <fieldset className="grid gap-4">
          <legend className="mb-4 font-serif text-[28px]">1. Tus datos</legend>
          {field("name", "Nombre completo", { req: true, auto: "name", hint: "Escribe tu nombre completo." })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("doc", "Cédula", { req: true, mode: "numeric", hint: "Escribe una cédula válida (solo números)." })}
            {field("phone", "Celular (WhatsApp)", { req: true, mode: "tel", auto: "tel", hint: "Escribe un celular de 10 dígitos." })}
          </div>
          {field("email", "Correo (opcional)", { type: "email", mode: "email", auto: "email" })}
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-4 font-serif text-[28px]">2. Entrega</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {([["envio", "truck", "Envío a domicilio", subtotal - discount >= settings.freeShippingFrom ? "Gratis" : money(settings.shippingCost)], ["recoger", "store", "Recoger en tienda", "Gratis"]] as [DeliveryType, IconName, string, string][]).map(([v, ic, t, d]) => (
              <button type="button" key={v} onClick={() => setDelivery(v)} aria-pressed={delivery === v}
                className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${delivery === v ? "border-ink bg-paper shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-line hover:border-ink"}`}>
                <Icon name={ic} size={26} className="flex-none text-bronze" />
                <span className="flex-1"><b className="block font-normal">{t}</b><span className="text-[13px] text-muted">{d}</span></span>
                <span className={`grid size-5 flex-none place-items-center rounded-full border ${delivery === v ? "border-ink bg-ink" : "border-line"}`}>{delivery === v && <span className="size-2 rounded-full bg-bg" />}</span>
              </button>
            ))}
          </div>
          {delivery === "envio" ? (
            <div className="grid gap-4 sm:grid-cols-[1fr_1.6fr]">
              {field("city", "Ciudad", { req: true, auto: "address-level2", hint: "Escribe tu ciudad." })}
              {field("address", "Dirección", { req: true, auto: "street-address", hint: "Escribe la dirección de entrega." })}
            </div>
          ) : (
            <p className="rounded-xl bg-soft px-4 py-3 text-[14px]">Recoges en {settings.address}, {settings.city}. {settings.hours}.</p>
          )}
          <div>
            <label htmlFor="co-notes" className="label">Notas para tu pedido (opcional)</label>
            <textarea id="co-notes" className="input" placeholder="Ej: entregar en portería, es un regalo…" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </div>
        </fieldset>

        <fieldset className="grid gap-3" data-invalid={errors.pay}>
          <legend className="mb-4 font-serif text-[28px]">3. Medio de pago</legend>
          {PAYMENT_METHODS.map((m) => (
            <button type="button" key={m} onClick={() => { setPay(m); setErrors({ ...errors, pay: false }); }} aria-pressed={pay === m}
              className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${pay === m ? "border-ink bg-paper shadow-[inset_0_0_0_1px_var(--color-ink)]" : errors.pay ? "border-warn" : "border-line hover:border-ink"}`}>
              <Icon name={PAY_INFO[m].icon} size={24} className="flex-none text-bronze" />
              <span className="flex-1"><b className="block font-normal">{m}</b><span className="text-[13px] text-muted">{PAY_INFO[m].text}</span></span>
              <span className={`grid size-5 flex-none place-items-center rounded-full border ${pay === m ? "border-ink bg-ink" : "border-line"}`}>{pay === m && <span className="size-2 rounded-full bg-bg" />}</span>
            </button>
          ))}
          {errors.pay && <p className="text-[13px] text-warn">Elige cómo quieres pagar.</p>}
        </fieldset>
      </div>

      {/* summary */}
      <aside className="card-panel grid gap-5 p-5 sm:p-7 lg:sticky lg:top-24">
        <h2 className="text-[28px]">Resumen</h2>
        <div className="grid max-h-[320px] gap-4 overflow-y-auto pr-1 pt-2">
          {lines.map((l) => (
            <div key={l.key} className="grid grid-cols-[56px_1fr_auto] items-center gap-3">
              <div className="relative"><Img src={l.img} alt="" className="aspect-[3/4] rounded-lg" /><span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-ink text-[11px] text-bg">{l.qty}</span></div>
              <div className="min-w-0"><p className="truncate font-serif text-[17px] leading-tight">{l.p.name}</p><p className="text-[13px] text-muted">{l.v.color} · Talla {l.v.size}</p></div>
              <span className="whitespace-nowrap text-[14px]">{money(l.lineTotal)}</span>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="co-coupon" className="label">Cupón de descuento</label>
          <div className="flex gap-2">
            <input id="co-coupon" className="input uppercase" placeholder="Ej: BIENVENIDA10" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }} />
            <Button type="button" variant="ghost" size="sm" className="min-h-12" loading={checking} onClick={applyCoupon}>Aplicar</Button>
          </div>
          {couponErr && <p className="mt-1.5 text-[13px] text-warn">{couponErr}</p>}
          {applied && <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ok"><Icon name="check" size={16} />Cupón {applied.code} aplicado <button type="button" className="ml-auto text-muted underline" onClick={() => { setApplied(null); setCode(""); }}>Quitar</button></p>}
        </div>
        <dl className="grid gap-2 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-ok"><dt>Descuento</dt><dd>−{money(discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd>{shipping ? money(shipping) : "Gratis"}</dd></div>
          <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3"><dt>Total</dt><dd className="font-serif text-[30px] font-medium">{money(total)}</dd></div>
        </dl>
        <label className={`flex cursor-pointer items-start gap-3 text-[14px] ${errors.accept ? "text-warn" : "text-muted"}`} data-invalid={errors.accept}>
          <button type="button" role="checkbox" aria-checked={accept} onClick={() => { setAccept(!accept); setErrors({ ...errors, accept: false }); }}
            className={`mt-0.5 grid size-5 flex-none place-items-center rounded-md border ${accept ? "border-ink bg-ink text-bg" : errors.accept ? "border-warn" : "border-line"}`}>{accept && <Icon name="check" size={14} strokeWidth={2.4} />}</button>
          <span>Acepto el <Link href="/politicas#privacidad" className="underline" target="_blank">tratamiento de mis datos</Link> y las <Link href="/politicas#cambios" className="underline" target="_blank">políticas de cambios</Link>.</span>
        </label>
        <Button type="submit" loading={sending} className="w-full">Confirmar pedido <span className="whitespace-nowrap">· {money(total)}</span></Button>
        <p className="text-center text-[13px] text-muted">Al confirmar te mostramos tu pedido y lo envías por WhatsApp para coordinar pago y envío.</p>
      </aside>
    </form>
  );
}

/* ---------------- confirmation ---------------- */

export function OrderConfirmView() {
  const { id } = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const order = useData((s) => s.orders.find((o) => o.id === id));
  const wa = useData((s) => s.settings.whatsapp);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!hydrated) return <div className="wrap py-10"><div className="sk mx-auto h-[560px] max-w-2xl rounded-3xl" /></div>;
  if (!order) return <div className="wrap grid justify-items-center gap-4 py-24 text-center"><h1 className="text-[40px]">No encontramos este pedido</h1><Link href="/" className="btn">Volver al inicio</Link></div>;
  const msg = orderMessage(order);
  const copy = async () => {
    try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  };
  return (
    <div className="wrap py-6 sm:py-14">
      <div className="card-panel mx-auto grid max-w-2xl gap-6 rounded-3xl p-5 sm:p-10">
        <div className="grid justify-items-center gap-2.5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-ok/10 text-ok"><Icon name="check" size={30} strokeWidth={2} /></span>
          <span className="caps">Pedido #{order.number} registrado</span>
          <h1 className="text-[clamp(32px,6vw,48px)]">¡Gracias, {firstName(order.customer.name)}!</h1>
        </div>

        <div className="grid gap-4 rounded-2xl border border-wa-dark/25 bg-[#eef8f1] p-4 sm:p-5">
          <div className="flex gap-3">
            <span className="grid size-8 flex-none place-items-center rounded-full bg-wa-dark text-[14px] font-medium text-white">1</span>
            <p className="text-[15px]"><b className="font-medium">Último paso:</b> envíanos tu pedido por WhatsApp. Te confirmamos disponibilidad, el pago con <b className="font-medium">{order.paymentMethod}</b> y {order.delivery === "envio" ? "el envío" : "cuándo recogerlo"}.</p>
          </div>
          <a className="btn btn-wa w-full !min-h-14 text-[14px]" href={waLink(wa, msg)} target="_blank" rel="noopener" onClick={() => setOpened(true)}>
            <WhatsAppLogo size={22} />Enviar pedido<span className="hidden min-[400px]:inline"> por WhatsApp</span>
          </a>
          {opened && <p className="fade text-center text-[13px] text-muted">¿No se abrió WhatsApp? Copia el mensaje y envíalo al {prettyPhone(wa)}.</p>}
          <details className="group rounded-xl bg-paper">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-[14px] [&::-webkit-details-marker]:hidden">Ver el mensaje<Icon name="chevron" size={16} className="transition-transform group-open:rotate-180" /></summary>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words border-t border-line px-4 py-3 font-sans text-[13px] leading-relaxed text-muted">{msg}</pre>
            <div className="border-t border-line p-2"><button onClick={copy} className="mini w-full min-h-10">{copied ? <><Icon name="check" size={16} />Copiado</> : <><Icon name="copy" size={16} />Copiar mensaje</>}</button></div>
          </details>
        </div>

        <div className="grid gap-3">
          {order.items.map((i) => (
            <div key={i.variantId} className="grid grid-cols-[52px_1fr_auto] items-center gap-3">
              <Img src={i.image || "/images/brand/monogram.png"} alt="" className="aspect-[3/4] rounded-lg" />
              <div className="min-w-0"><p className="truncate font-serif text-[17px] leading-tight">{i.name}</p><p className="text-[13px] text-muted">{i.color} · Talla {i.size} · x{i.qty}</p></div>
              <span className="whitespace-nowrap text-[14px]">{money(i.price * i.qty)}</span>
            </div>
          ))}
        </div>
        <dl className="grid gap-1.5 border-t border-line pt-4 text-[15px]">
          <div className="flex justify-between gap-3"><dt className="text-muted">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between gap-3 text-ok"><dt>Descuento {order.coupon}</dt><dd>−{money(order.discount)}</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-muted">Envío</dt><dd>{order.shipping ? money(order.shipping) : "Gratis"}</dd></div>
          <div className="flex items-baseline justify-between gap-3"><dt>Total</dt><dd className="font-serif text-[28px] font-medium">{money(order.total)}</dd></div>
        </dl>
        <p className="text-center text-[13px] text-muted">{fmtDateTime(order.createdAt)} · {order.delivery === "envio" ? `Envío a ${order.customer.address}, ${order.customer.city}` : "Recoges en la tienda"}</p>
        <Link href="/tienda" className="btn btn-ghost">Seguir comprando</Link>
      </div>
    </div>
  );
}
