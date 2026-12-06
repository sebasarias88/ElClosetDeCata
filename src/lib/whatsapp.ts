import { money } from "./format";
import type { Order } from "./types";

/**
 * All WhatsApp messages of the store live here so the wording is consistent.
 * WhatsApp formatting: *bold*, _italic_. Links are opened with https://wa.me/<number>?text=<message>.
 */

const HELLO = "¡Hola, El Closet de Cata! 🤍";

/** Absolute URL of a page of the store (only meaningful in the browser). */
export const siteUrl = (path: string) => (typeof window === "undefined" ? path : window.location.origin + path);

export const generalMessage = () => `${HELLO}\nVengo de la página web y quiero más información.`;

export const sectionMessage = (section: string) => `${HELLO}\nEstoy viendo la sección *${section}* en la página web. ¿Me ayudas a elegir?`;

export const wholesaleMessage = (name?: string, business?: string) =>
  `${HELLO}\n${name ? `Soy *${name}*${business ? ` de *${business}*` : ""} y ` : ""}quiero información para comprar *al por mayor*. ¿Me compartes el catálogo con precios?`;

export const storeVisitMessage = () => `${HELLO}\nQuiero información sobre la tienda física: dirección y horario.`;

export function productMessage(p: { name: string; price: number; slug: string }, opts: { color?: string; size?: string; qty?: number; soldOut?: boolean } = {}) {
  const details = [opts.color && `Color: ${opts.color}`, opts.size && `Talla: ${opts.size}`, opts.qty && opts.qty > 1 && `Cantidad: ${opts.qty}`].filter(Boolean).join(" · ");
  return [
    HELLO,
    opts.soldOut ? `Me interesa el *${p.name}*, que aparece agotado. ¿Me avisas cuando vuelva?` : `Me interesa el *${p.name}* (${money(p.price * (opts.qty || 1))}).`,
    details,
    siteUrl(`/producto/${p.slug}`),
    opts.soldOut ? "" : opts.size ? "¿Está disponible?" : "¿Qué tallas tienes disponibles?",
  ].filter(Boolean).join("\n");
}

export function cartMessage(lines: { name: string; color: string; size: string; qty: number; price: number }[], subtotal: number) {
  return [
    HELLO,
    "Quiero pedir estas prendas que vi en la página web:",
    "",
    ...lines.map((l, i) => `${i + 1}. *${l.name}*\n    ${l.color} · Talla ${l.size} · Cant. ${l.qty} · ${money(l.price * l.qty)}`),
    "",
    `*Subtotal: ${money(subtotal)}*`,
    "¿Me confirmas disponibilidad y el valor del envío?",
  ].join("\n");
}

export function orderMessage(o: Order) {
  const c = o.customer;
  // null = optional line that is skipped; "" = intentional blank line
  const lines: (string | null)[] = [
    HELLO,
    `Quiero confirmar mi pedido *#${o.number}* hecho en la página web.`,
    "",
    "🛍️ *Productos*",
    ...o.items.map((i, k) => `${k + 1}. *${i.name}*\n    ${i.color} · Talla ${i.size} · Cant. ${i.qty} · ${money(i.price * i.qty)}`),
    "",
    `Subtotal: ${money(o.subtotal)}`,
    o.discount ? `Descuento${o.coupon ? ` (${o.coupon})` : ""}: −${money(o.discount)}` : null,
    `Envío: ${o.shipping ? money(o.shipping) : "Gratis"}`,
    `*Total a pagar: ${money(o.total)}*`,
    "",
    `💳 Pago: ${o.paymentMethod}`,
    `🚚 Entrega: ${o.delivery === "envio" ? "Envío a domicilio" : "Recojo en la tienda"}`,
    "",
    "👤 *Mis datos*",
    `Nombre: ${c.name}`,
    c.doc ? `Cédula: ${c.doc}` : null,
    `Celular: ${c.phone}`,
    c.email ? `Correo: ${c.email}` : null,
    o.delivery === "envio" ? `Ciudad: ${c.city}` : null,
    o.delivery === "envio" ? `Dirección: ${c.address}` : null,
    o.notes ? `Notas: ${o.notes}` : null,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}
