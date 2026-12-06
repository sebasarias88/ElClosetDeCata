"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money, waLink } from "@/lib/format";
import { cartMessage } from "@/lib/whatsapp";
import { useCart, useData, useHydrated } from "@/lib/store";
import { Drawer } from "@/components/ui/Overlay";
import { Img } from "@/components/ui/Img";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Button, withMinDelay } from "@/components/ui/Button";

export function useCartLines() {
  const lines = useCart((s) => s.lines);
  const products = useData((s) => s.products);
  return lines
    .map((l) => {
      const p = products.find((x) => x.id === l.productId);
      const v = p?.variants.find((x) => x.id === l.variantId);
      if (!p || !v) return null;
      const img = p.colors.find((c) => c.name === v.color)?.images[0];
      return { ...l, p, v, img: img?.sm || img?.src || "/images/brand/monogram.png", lineTotal: p.price * l.qty, overStock: l.qty > v.stock };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
}

export function CartDrawer() {
  const hydrated = useHydrated();
  const { open, setOpen, setQty, remove } = useCart();
  const settings = useData((s) => s.settings);
  const lines = useCartLines();
  const router = useRouter();
  const [going, setGoing] = useState(false);
  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
  const missing = Math.max(0, settings.freeShippingFrom - subtotal);
  const count = lines.reduce((a, l) => a + l.qty, 0);

  const checkout = async () => {
    setGoing(true);
    await withMinDelay(() => router.push("/checkout"), 450);
    setOpen(false);
    setGoing(false);
  };

  return (
    <Drawer open={open && hydrated} onClose={() => setOpen(false)} title={`Tu bolsa${count ? ` (${count})` : ""}`}
      footer={lines.length ? (
        <div className="grid gap-3">
          <div className="flex items-baseline justify-between"><span>Subtotal</span><b className="font-serif text-[28px] font-medium">{money(subtotal)}</b></div>
          <p className="text-[13px] text-muted">{missing > 0 ? <>Te faltan <b className="font-normal text-ink">{money(missing)}</b> para envío gratis.</> : "¡Tienes envío gratis!"} Pagas con Sistecrédito, tarjeta, transferencia o efectivo.</p>
          <Button onClick={checkout} loading={going} disabled={lines.some((l) => l.overStock)} className="w-full">Finalizar compra</Button>
          <a href={waLink(settings.whatsapp, cartMessage(lines.map((l) => ({ name: l.p.name, color: l.v.color, size: l.v.size, qty: l.qty, price: l.p.price })), subtotal))}
            target="_blank" rel="noopener" className="btn btn-ghost w-full"><WhatsAppLogo size={18} className="text-wa-dark" />Pedir por WhatsApp</a>
          <button onClick={() => setOpen(false)} className="min-h-10 pb-1 text-center text-[14px] text-muted underline underline-offset-4">Seguir comprando</button>
        </div>
      ) : undefined}>
      {lines.length === 0 ? (
        <div className="grid justify-items-center gap-4 py-16 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/monogram.png" alt="" className="w-16 opacity-70" />
          <h3 className="text-[28px]">Tu bolsa está vacía</h3>
          <p className="text-muted">Descubre la nueva colección y arma tu look.</p>
          <div className="flex gap-2">
            <Link href="/mujer" onClick={() => setOpen(false)} className="btn btn-sm">Mujer</Link>
            <Link href="/hombre" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">Hombre</Link>
          </div>
        </div>
      ) : (
        <div>
          {settings.freeShippingFrom > 0 && (
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-bronze transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / settings.freeShippingFrom) * 100)}%` }} /></div>
          )}
          {lines.map((l) => (
            <div key={l.key} className="grid grid-cols-[76px_1fr_auto] gap-3.5 border-b border-line py-4">
              <Link href={`/producto/${l.p.slug}`} onClick={() => setOpen(false)}><Img src={l.img} alt={l.p.name} className="aspect-[3/4] rounded-[10px]" /></Link>
              <div>
                <Link href={`/producto/${l.p.slug}`} onClick={() => setOpen(false)} className="font-serif text-[19px] font-medium leading-tight">{l.p.name}</Link>
                <p className="text-[13px] text-muted">{l.v.color} · Talla {l.v.size}</p>
                <p className="text-[14px]">{money(l.p.price)}</p>
                <div className="mt-2 inline-flex h-9 items-center rounded-full border border-line">
                  <button className="grid h-full w-9 place-items-center" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Quitar uno"><Icon name="minus" size={16} /></button>
                  <span className="min-w-6 text-center text-[14px]">{l.qty}</span>
                  <button className="grid h-full w-9 place-items-center disabled:opacity-30" disabled={l.qty >= l.v.stock} onClick={() => setQty(l.key, l.qty + 1)} aria-label="Agregar uno"><Icon name="plus" size={16} /></button>
                </div>
                {l.overStock && <p className="mt-1 text-[13px] text-warn">Solo quedan {l.v.stock} disponibles.</p>}
              </div>
              <div className="flex flex-col items-end justify-between">
                <span className="whitespace-nowrap text-[14px]">{money(l.lineTotal)}</span>
                <button onClick={() => remove(l.key)} className="text-[13px] text-muted underline underline-offset-4">Quitar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
