"use client";

import Link from "next/link";
import { useState } from "react";
import { onlyDigits, waLink } from "@/lib/format";
import { wholesaleMessage } from "@/lib/whatsapp";
import { useCart, useData, useHydrated } from "@/lib/store";
import { Button, withMinDelay } from "@/components/ui/Button";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { ProductCard } from "./ProductCard";

export function FavoritesView() {
  const hydrated = useHydrated();
  const favs = useCart((s) => s.favorites);
  const products = useData((s) => s.products).filter((p) => p.active && favs.includes(p.id));
  return (
    <div className="wrap py-10 sm:py-14">
      <span className="caps mb-3 block">Tu lista</span>
      <h1 className="h-display mb-10">Favoritos</h1>
      <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
        {!hydrated ? <SkeletonCards n={4} /> : products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {hydrated && !products.length && (
        <div className="grid justify-items-center gap-4 py-12 text-center">
          <Icon name="heart" size={40} className="text-bronze" />
          <h2 className="text-[30px]">Aún no tienes favoritos</h2>
          <p className="text-muted">Toca el corazón en las prendas que te gusten para guardarlas aquí.</p>
          <div className="flex gap-2"><Link href="/mujer" className="btn btn-sm">Ver mujer</Link><Link href="/hombre" className="btn btn-ghost btn-sm">Ver hombre</Link></div>
        </div>
      )}
    </div>
  );
}

export function WholesaleView() {
  const hydrated = useHydrated();
  const { settings, findOrCreateCustomer, addReminder, upsertCustomer } = useData();
  const [f, setF] = useState({ name: "", business: "", phone: "", doc: "", city: "", interest: "" });
  const [err, setErr] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = { name: f.name.trim().length < 3, phone: onlyDigits(f.phone).length < 10, city: !f.city.trim() };
    setErr(errs);
    if (Object.values(errs).some(Boolean)) return;
    setSending(true);
    await withMinDelay(() => {
      const c = findOrCreateCustomer({ name: f.business ? `${f.business} — ${f.name}` : f.name, phone: onlyDigits(f.phone), doc: onlyDigits(f.doc), city: f.city, address: "" }, "mayorista");
      upsertCustomer({ ...c, type: "mayorista", notes: [c.notes, f.interest && `Le interesa: ${f.interest}`].filter(Boolean).join(" · ") });
      addReminder({ kind: "mayorista", customerId: c.id, title: `Enviar catálogo mayorista a ${f.name}`, message: `Hola ${f.name.split(" ")[0]}, gracias por registrarte como mayorista en El Closet de Cata 🤍 Te comparto el catálogo con precios por mayor.`, dueDate: Date.now() });
    }, 900);
    setSending(false);
    setDone(true);
  };

  const input = (k: keyof typeof f, label: string, req = false, mode?: "tel" | "numeric") => (
    <div>
      <label className="label" htmlFor={`ws-${k}`}>{label} {req && <i>*</i>}</label>
      <input id={`ws-${k}`} className="input" inputMode={mode} value={f[k]} aria-invalid={!!err[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      {err[k] && <p className="mt-1.5 text-[13px] text-warn">Revisa este campo.</p>}
    </div>
  );

  return (
    <div className="wrap grid items-start gap-10 py-10 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="grid gap-6">
        <span className="caps">Venta por mayor</span>
        <h1 className="h-display">Vende El Closet de Cata en tu tienda</h1>
        <p className="text-[17px] text-muted">Precios especiales por mayor en vestidos, sets, denim, línea masculina y productos capilares. Ideal para boutiques, tiendas por catálogo y revendedoras.</p>
        <ul className="grid gap-3">
          {["Precios mayoristas desde 6 unidades surtidas", "Catálogo actualizado cada semana por WhatsApp", "Envíos nacionales asegurados", "Pago por transferencia o en tienda"].map((t) => (
            <li key={t} className="flex items-center gap-3"><span className="grid size-7 flex-none place-items-center rounded-full bg-soft text-bronze"><Icon name="check" size={16} /></span>{t}</li>
          ))}
        </ul>
        <p className="sample">Condiciones de ejemplo: se ajustan con las reales de la tienda.</p>
        <Img src="/images/products/body-1.webp" alt="Look de la colección" className="arch hidden aspect-[4/4.4] lg:block" />
      </div>
      <div className="card-panel p-6 sm:p-8">
        {done ? (
          <div className="grid justify-items-center gap-4 py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-ok/10 text-ok"><Icon name="check" size={30} strokeWidth={2} /></span>
            <h2 className="text-[32px]">¡Registro recibido!</h2>
            <p className="text-muted">Te escribiremos por WhatsApp con el catálogo y los precios por mayor. Si quieres adelantar, escríbenos ya.</p>
            <a className="btn btn-wa" href={waLink(settings.whatsapp, wholesaleMessage(f.name.trim(), f.business.trim()))} target="_blank" rel="noopener"><WhatsAppLogo size={16} />Escribir por WhatsApp</a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4">
            <h2 className="mb-1 text-[30px]">Regístrate como mayorista</h2>
            {input("name", "Tu nombre", true)}
            {input("business", "Nombre de tu tienda (opcional)")}
            <div className="grid gap-4 sm:grid-cols-2">{input("phone", "Celular (WhatsApp)", true, "tel")}{input("doc", "Cédula o NIT", false, "numeric")}</div>
            {input("city", "Ciudad", true)}
            <div><label className="label" htmlFor="ws-interest">¿Qué te interesa?</label><textarea id="ws-interest" className="input" placeholder="Ej: vestidos y sets, línea hombre…" value={f.interest} onChange={(e) => setF({ ...f, interest: e.target.value })} /></div>
            <Button type="submit" loading={sending || !hydrated} className="mt-2 w-full">Quiero el catálogo</Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PoliciesView() {
  const s = useData((st) => st.settings);
  const sections: [string, string, string[]][] = [
    ["envios", "Envíos", ["Despachamos a toda Colombia con transportadoras aseguradas. Los pedidos confirmados antes de las 3:00 p. m. salen el mismo día hábil.", `El costo del envío es de ${"$ " + s.shippingCost.toLocaleString("es-CO")} y es gratis en compras desde ${"$ " + s.freeShippingFrom.toLocaleString("es-CO")}. En ${s.city} puedes recoger en tienda sin costo.`, "Te compartimos el número de guía por WhatsApp para que sigas tu pedido."]],
    ["cambios", "Cambios y devoluciones", ["Aceptamos cambios por talla o referencia dentro de los 5 días calendario siguientes a la entrega, con la prenda sin uso, con etiquetas y en su empaque.", "Por higiene no se aceptan cambios en bodys, ropa interior ni productos capilares abiertos.", "Los costos de envío del cambio corren por cuenta del cliente, salvo que el producto llegue con defectos de fábrica."]],
    ["privacidad", "Tratamiento de datos personales", ["En cumplimiento de la Ley 1581 de 2012, El Closet de Cata usa tus datos (nombre, cédula, celular, correo y dirección) solo para gestionar tus pedidos, envíos, facturación y, si lo autorizas, enviarte novedades y promociones.", "Puedes conocer, actualizar, rectificar o pedir la eliminación de tus datos escribiéndonos por WhatsApp. No vendemos ni compartimos tu información con terceros, salvo con la transportadora para entregar tu pedido."]],
    ["cookies", "Cookies y almacenamiento", ["Usamos almacenamiento del navegador para recordar tu bolsa de compras y tus favoritos. No usamos cookies de publicidad de terceros."]],
  ];
  return (
    <div className="wrap max-w-3xl py-12 sm:py-16">
      <span className="caps mb-3 block">Información</span>
      <h1 className="h-display mb-6">Políticas de la tienda</h1>
      <nav className="no-scrollbar mb-10 flex gap-2 overflow-x-auto">{sections.map(([id, t]) => <a key={id} href={`#${id}`} className="chip">{t}</a>)}</nav>
      <div className="grid gap-12">
        {sections.map(([id, t, ps]) => (
          <section key={id} id={id} className="grid gap-3 scroll-mt-28"><h2 className="text-[34px]">{t}</h2>{ps.map((p, i) => <p key={i} className="text-muted">{p}</p>)}</section>
        ))}
      </div>
      <p className="sample mt-12">Textos de ejemplo: la versión final se ajusta con la información legal real del negocio.</p>
    </div>
  );
}
