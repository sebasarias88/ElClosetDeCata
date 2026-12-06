"use client";

import Link from "next/link";
import { useRef } from "react";
import { CATEGORIES, PAYMENT_METHODS } from "@/lib/catalog";
import { prettyPhone, waLink } from "@/lib/format";
import { storeVisitMessage } from "@/lib/whatsapp";
import { useData, useHydrated } from "@/lib/store";
import { Img } from "@/components/ui/Img";
import { Icon, type IconName, WhatsAppLogo } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { ProductCard } from "./ProductCard";

const payIcon: Record<string, IconName> = { Efectivo: "cash", Transferencia: "bank", "Sistecrédito": "heart", "Tarjeta de crédito": "card" };

export function HomeView() {
  const hydrated = useHydrated();
  const products = useData((s) => s.products).filter((p) => p.active);
  const s = useData((st) => st.settings);
  const rail = useRef<HTMLDivElement>(null);
  const womenFeatured = products.filter((p) => p.featured && p.gender === "mujer").slice(0, 8);
  const menFeatured = products.filter((p) => p.gender === "hombre").sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);
  const newest = [...products].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.createdAt - a.createdAt).slice(0, 4);
  const womenCats = CATEGORIES.filter((c) => c.genders.includes("mujer") && c.image && products.some((p) => p.category === c.id && p.gender === "mujer"));
  const count = (cat: string) => products.filter((p) => p.category === cat && p.gender === "mujer").length;

  return (
    <>
      {/* HERO */}
      <section className="wrap grid items-center gap-8 pb-14 pt-6 sm:pt-10 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:gap-16 lg:pb-20 lg:pt-14">
        <div className="relative order-first grid grid-cols-[1fr_.62fr] items-end gap-3 sm:gap-4 md:order-last">
          <Img src="/images/products/aurora-mint-2.webp" alt="Modelo con el Vestido Aurora menta en la tienda El Closet de Cata" priority className="arch aspect-[3/4.4]" />
          <div className="mb-[12%] grid gap-3">
            <Img src="/images/products/noir-1-sm.webp" alt="Vestido Noir Brillo negro" priority className="arch aspect-[3/4.2]" />
          </div>
          <div className="absolute -bottom-3 left-2 grid size-[92px] place-items-center rounded-full bg-paper shadow-[0_18px_40px_rgba(35,25,20,.14)] sm:size-28 lg:-left-7 lg:bottom-[10%]">
            <svg viewBox="0 0 112 112" className="absolute inset-0 size-full animate-[spin_22s_linear_infinite] motion-reduce:animate-none" aria-hidden="true">
              <defs><path id="seal" d="M56,56 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" /></defs>
              <text className="fill-bronze font-sans text-[9.5px] uppercase tracking-[0.32em]"><textPath href="#seal">El closet de cata · tu clóset moderno ·</textPath></text>
            </svg>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/monogram.png" alt="" className="w-10 sm:w-12" />
          </div>
        </div>
        <div className="grid max-w-[560px] gap-6">
          <span className="caps">Nueva colección · Diciembre</span>
          <h1 className="h-display">Perfección y exclusividad para tu clóset moderno</h1>
          <p className="max-w-[44ch] text-[17px] text-muted sm:text-[18px]">Vestidos, sets, denim y básicos para ella y para él, elegidos uno a uno. Compra en línea o visítanos en nuestra tienda física.</p>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Link href="/mujer" className="btn px-3 sm:px-[26px]">Comprar mujer</Link>
            <Link href="/hombre" className="btn btn-ghost px-3 sm:px-[26px]">Comprar hombre</Link>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-3 border-t border-line pt-5 text-[13px] leading-snug text-muted sm:flex sm:gap-x-8">
            <div><b className="block font-serif text-[26px] font-medium text-ink">{hydrated ? products.length : "—"}</b>referencias</div>
            <div><b className="block font-serif text-[26px] font-medium text-ink">100%</b>envíos nacionales</div>
            <div><b className="block font-serif text-[26px] font-medium text-ink">4</b>medios de pago</div>
          </div>
        </div>
      </section>

      {/* PERKS */}
      <section className="border-y border-line bg-paper">
        <div className="wrap grid grid-cols-2 px-0 lg:grid-cols-4">
          {([
            ["truck", "Envíos nacionales", "Seguros a toda Colombia"],
            ["card", "Paga a tu manera", "Sistecrédito, tarjeta y más"],
            ["box", "Venta por mayor", "Precios para revendedoras"],
            ["store", "Tienda física", "Pruébatelo antes"],
          ] as [IconName, string, string][]).map(([ic, t, d], i) => (
            <div key={t} className={`flex flex-col gap-2 border-line px-4 py-5 sm:flex-row sm:items-center sm:gap-3.5 sm:px-5 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} lg:border-r lg:last:border-r-0`}>
              <Icon name={ic} size={28} strokeWidth={1.2} className="flex-none text-bronze" />
              <div><b className="block text-[14px] font-medium">{t}</b><span className="text-[13px] text-muted">{d}</span></div>
            </div>
          ))}
        </div>
      </section>

      {/* MUJER / HOMBRE */}
      <section className="wrap band grid gap-4 sm:grid-cols-2">
        {[
          { href: "/mujer", title: "Mujer", text: "Vestidos, sets, denim y botas", img: "/images/products/aurora-white-2.webp" },
          { href: "/hombre", title: "Hombre", text: "Camisas, chinos, denim y chaquetas", img: "/images/products/men-hero.webp" },
        ].map((g, i) => (
          <Reveal key={g.href} delay={i * 120}>
            <Link href={g.href} className="group relative block overflow-hidden rounded-[22px]">
              <Img src={g.img} alt={`Colección ${g.title}`} className="aspect-[4/5] sm:aspect-[4/4.6]" hoverZoom />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white sm:p-8">
                <div><p className="text-[12px] uppercase tracking-[0.26em] text-white/80">Colección</p><h2 className="text-[44px] sm:text-[56px]">{g.title}</h2><p className="text-white/85">{g.text}</p></div>
                <span className="grid size-12 flex-none place-items-center rounded-full bg-white text-ink transition-transform group-hover:translate-x-1"><Icon name="right" /></span>
              </div>
            </Link>
          </Reveal>
        ))}
      </section>

      {/* CATEGORIES */}
      <section className="wrap pb-16 sm:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><span className="caps mb-3 block">Categorías mujer</span><h2 className="h-section">Encuentra tu estilo</h2></div>
          <div className="hidden gap-2 sm:flex">
            {(["left", "right"] as const).map((d) => (
              <button key={d} aria-label={d === "left" ? "Anterior" : "Siguiente"} onClick={() => rail.current?.scrollBy({ left: (d === "left" ? -1 : 1) * rail.current.clientWidth * 0.8, behavior: "smooth" })}
                className="grid size-12 place-items-center rounded-full border border-line bg-paper hover:border-ink"><Icon name={d} /></button>
            ))}
          </div>
        </div>
        <div ref={rail} className="no-scrollbar -mx-[max(5vw,16px)] grid snap-x snap-mandatory scroll-px-[max(5vw,16px)] auto-cols-[clamp(150px,40vw,260px)] grid-flow-col gap-3 overflow-x-auto px-[max(5vw,16px)] pb-2 sm:gap-5">
          {womenCats.map((c) => (
            <Link key={c.id} href={`/mujer/${c.id}`} className="group grid snap-start gap-3">
              <Img src={c.image!} alt={c.name} className="arch aspect-[3/4.1]" hoverZoom />
              <h3 className="grid gap-0.5 text-[21px] sm:flex sm:items-baseline sm:justify-between sm:gap-2 sm:text-[26px]">{c.name}<small className="whitespace-nowrap font-sans text-[13px] font-light text-muted">{hydrated ? `${count(c.id)} ${count(c.id) === 1 ? "pieza" : "piezas"}` : ""}</small></h3>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED WOMEN */}
      <section className="wrap pb-16 sm:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><span className="caps mb-3 block">Lo más deseado</span><h2 className="h-section">Favoritas de ellas</h2></div>
          <Link href="/mujer" className="btn btn-ghost btn-sm">Ver todo mujer</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {hydrated ? womenFeatured.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 2} />) : <SkeletonCards n={8} />}
        </div>
      </section>

      {/* TOTAL BLACK */}
      <section className="band bg-deep text-[#f1e9df]">
        <div className="wrap grid items-center gap-5 sm:gap-8 md:grid-cols-3">
          <Reveal className="order-first md:order-none md:col-start-2 md:row-start-1">
            <div className="grid gap-5 px-1 md:px-4">
              <span className="caps text-[#c9a887]">Total black</span>
              <h2 className="h-section">El negro nunca falla. Lo hacemos brillar.</h2>
              <p className="text-[#c8bcb0]">Tejidos con destello, drapeados y herrajes dorados para tus noches especiales. Total look disponible en tienda física y en línea.</p>
              <Link href="/producto/vestido-noir-brillo" className="btn btn-light justify-self-start">Descubrir el Noir</Link>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 md:contents">
            <Img src="/images/products/noir-1-sm.webp" alt="Vestido Noir Brillo, vista frontal" className="arch aspect-[3/4.3] md:col-start-1 md:row-start-1" />
            <Img src="/images/products/noir-2-sm.webp" alt="Vestido Noir Brillo, vista de espalda" className="arch aspect-[3/4.3] md:col-start-3 md:row-start-1" />
          </div>
        </div>
      </section>

      {/* MEN */}
      <section className="wrap band">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><span className="caps mb-3 block">Para él</span><h2 className="h-section">Línea masculina</h2><p className="mt-3 max-w-[52ch] text-muted">Camisas de lino, chinos, denim y chaquetas con la misma horma perfecta que nos caracteriza.</p></div>
          <Link href="/hombre" className="btn btn-ghost btn-sm">Ver todo hombre</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {hydrated ? menFeatured.map((p) => <ProductCard key={p.id} p={p} />) : <SkeletonCards n={4} />}
        </div>
        <p className="sample mt-6">Fotos de hombre provisionales: se reemplazan por las fotos reales de la tienda.</p>
      </section>

      {/* NEW IN */}
      <section className="wrap pb-16 sm:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><span className="caps mb-3 block">Recién llegado</span><h2 className="h-section">Novedades</h2></div>
          <Link href="/tienda" className="btn btn-ghost btn-sm">Ver novedades</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {hydrated ? newest.map((p) => <ProductCard key={p.id} p={p} />) : <SkeletonCards n={4} />}
        </div>
        <p className="sample mt-6">Precios y descripciones de ejemplo para el demo.</p>
      </section>

      {/* VISIT */}
      <section id="tienda-fisica" className="band border-t border-line">
        <div className="wrap grid items-center gap-10 md:grid-cols-[.9fr_1.1fr] md:gap-20">
          <Img src="/images/products/aurora-mint-1.webp" alt="Entrada de la tienda física de El Closet de Cata" className="arch aspect-[4/5]" />
          <Reveal className="grid gap-6">
            <span className="caps">Tienda física</span>
            <h2 className="h-section">Ven a probártelo, te asesoramos</h2>
            <p className="text-muted">Encuentra toda la colección, tallas y colores en nuestra tienda. Te ayudamos a armar el look completo.</p>
            <dl className="border-t border-line">
              {[["Dirección", `${s.address}, ${s.city}`], ["Horario", s.hours], ["WhatsApp", prettyPhone(s.whatsapp)], ["Instagram", `@${s.instagram}`]].map(([k, v]) => (
                <div key={k} className="grid gap-0.5 border-b border-line py-4 sm:grid-cols-[130px_1fr] sm:gap-4"><dt className="text-[14px] text-muted">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <div className="grid gap-3 sm:flex sm:flex-wrap">
              <a href={waLink(s.whatsapp, storeVisitMessage())} target="_blank" rel="noopener" className="btn btn-wa"><WhatsAppLogo size={18} />Escribir por WhatsApp</a>
              <a href={`https://www.instagram.com/${s.instagram}/`} target="_blank" rel="noopener" className="btn btn-ghost"><Icon name="instagram" size={18} />Ver Instagram</a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* WHOLESALE + PAYMENTS */}
      <section className="band border-y border-line bg-paper">
        <div className="wrap grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div className="grid gap-5">
            <span className="caps">Venta por mayor</span>
            <h2 className="h-section">¿Tienes tienda o vendes por catálogo?</h2>
            <p className="text-muted">Manejamos precios especiales por mayor en toda la colección de mujer y hombre. Regístrate y te enviamos el catálogo actualizado por WhatsApp.</p>
            <div className="grid sm:flex"><Link href="/mayoristas" className="btn btn-bronze">Quiero comprar por mayor</Link></div>
            <div>
              <p className="mb-2 text-[14px]">Medios de pago</p>
              <div className="flex flex-wrap gap-2.5">
                {PAYMENT_METHODS.map((m) => (
                  <span key={m} className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-4 py-2.5 text-[14px]"><Icon name={payIcon[m]} size={18} className="text-bronze" />{m}</span>
                ))}
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/monogram.png" alt="" className="hidden w-[min(220px,40vw)] justify-self-center opacity-90 md:block" />
        </div>
      </section>
    </>
  );
}
