"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoryName } from "@/lib/catalog";
import { money, waLink } from "@/lib/format";
import { productMessage } from "@/lib/whatsapp";
import { discountPct, isSoldOut, variantFor } from "@/lib/selectors";
import { useCart, useData, useHydrated } from "@/lib/store";
import { Img } from "@/components/ui/Img";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Button, withMinDelay } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { ProductCard } from "./ProductCard";

export function ProductView() {
  const { slug } = useParams<{ slug: string }>();
  const hydrated = useHydrated();
  const products = useData((s) => s.products);
  const p = products.find((x) => x.slug === slug && x.active);
  if (!hydrated) return <ProductSkeleton />;
  if (!p) {
    return (
      <div className="wrap grid justify-items-center gap-4 py-24 text-center">
        <h1 className="text-[40px]">No encontramos esta prenda</h1>
        <p className="text-muted">Puede que se haya agotado o ya no esté publicada.</p>
        <Link href="/tienda" className="btn">Ver la tienda</Link>
      </div>
    );
  }
  return <ProductDetail key={p.id} productId={p.id} />;
}

function ProductSkeleton() {
  return (
    <div className="wrap grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr]">
      <div className="sk aspect-[3/4] rounded-[14px]" />
      <div className="grid content-start gap-4">
        <div className="sk h-4 w-32 rounded-full" /><div className="sk h-12 w-3/4 rounded-xl" /><div className="sk h-6 w-40 rounded-full" />
        <div className="sk mt-6 h-11 w-2/3 rounded-xl" /><div className="sk h-11 w-full rounded-full" /><div className="sk h-40 w-full rounded-xl" />
      </div>
    </div>
  );
}

function ProductDetail({ productId }: { productId: string }) {
  const p = useData((s) => s.products.find((x) => x.id === productId))!;
  const all = useData((s) => s.products);
  const wa = useData((s) => s.settings.whatsapp);
  const add = useCart((s) => s.add);
  const inCart = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const fav = useCart((s) => s.favorites.includes(p.id));
  const toggleFav = useCart((s) => s.toggleFav);

  const firstAvailable = p.colors.find((c) => p.variants.some((v) => v.color === c.name && v.stock > 0)) ?? p.colors[0];
  const [color, setColor] = useState(firstAvailable.name);
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [qty, setQty] = useState(1);
  const [slide, setSlide] = useState(0);
  const [err, setErr] = useState(false);
  const [adding, setAdding] = useState(false);
  const slides = useRef<HTMLDivElement>(null);
  const buyRow = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  const col = p.colors.find((c) => c.name === color) ?? p.colors[0];
  const images = col.images.length ? col.images : [{ src: "/images/brand/monogram.png" }];
  const variant = size ? variantFor(p, color, size) : undefined;
  const alreadyInCart = variant ? inCart.find((l) => l.variantId === variant.id)?.qty ?? 0 : 0;
  const available = variant ? Math.max(0, variant.stock - alreadyInCart) : 0;
  const soldOut = isSoldOut(p);
  const off = discountPct(p);
  const related = all.filter((x) => x.active && x.id !== p.id && x.gender === p.gender && (x.category === p.category || x.featured)).slice(0, 4);

  useEffect(() => {
    slides.current?.scrollTo({ left: 0 });
  }, [color]);

  // Phones: the sticky "Agregar" bar appears only once the main button has scrolled out of view.
  useEffect(() => {
    const el = buyRow.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const goTo = (i: number) => slides.current?.scrollTo({ left: slides.current.clientWidth * i, behavior: "smooth" });

  const onAdd = async () => {
    if (!size) { setErr(true); document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!variant || available < qty) return;
    setAdding(true);
    await withMinDelay(() => add(p.id, variant.id, qty), 550);
    setAdding(false);
    setQty(1);
    setOpen(true); // the bag drawer itself confirms the action
  };

  const waText = productMessage(p, { color, size, qty, soldOut });

  return (
    <>
      <div className="wrap grid items-start gap-8 py-6 sm:py-10 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        {/* gallery */}
        <div className="grid gap-3.5 md:sticky md:top-24 lg:grid-cols-[78px_1fr]">
          <div className="hidden content-start gap-2.5 lg:grid">
            {images.map((im, i) => (
              <button key={im.src + i} onClick={() => goTo(i)} aria-label={`Ver foto ${i + 1}`}
                className={`aspect-[3/4] overflow-hidden rounded-[10px] border ${slide === i ? "border-ink" : "border-transparent"}`}>
                <Img src={im.sm || im.src} alt="" className="size-full" />
              </button>
            ))}
          </div>
          <div className="relative -mx-[max(5vw,16px)] sm:mx-0 lg:col-start-2 lg:row-start-1">
            <div ref={slides} tabIndex={0} aria-label="Fotos del producto"
              onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              onKeyDown={(e) => { if (e.key === "ArrowRight") goTo(Math.min(images.length - 1, slide + 1)); if (e.key === "ArrowLeft") goTo(Math.max(0, slide - 1)); }}
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:rounded-[14px]">
              {images.map((im, i) => (
                <Img key={im.src + i} src={im.src} alt={`${p.name} ${color}, foto ${i + 1}`} priority={i === 0} className="aspect-[3/4] w-full flex-none snap-start" />
              ))}
            </div>
            {images.length > 1 && (
              <>
                <div className="mt-3 flex justify-center gap-1.5 lg:hidden">
                  {images.map((_, i) => <button key={i} onClick={() => goTo(i)} aria-label={`Foto ${i + 1}`} className={`h-1.5 rounded-full transition-all ${slide === i ? "w-5 bg-ink" : "w-1.5 bg-line"}`} />)}
                </div>
                <div className="absolute inset-y-0 left-2 right-2 hidden items-center justify-between sm:flex lg:pointer-events-none">
                  <button onClick={() => goTo(Math.max(0, slide - 1))} disabled={slide === 0} aria-label="Foto anterior" className="pointer-events-auto grid size-11 place-items-center rounded-full bg-paper/90 shadow disabled:opacity-0"><Icon name="left" /></button>
                  <button onClick={() => goTo(Math.min(images.length - 1, slide + 1))} disabled={slide === images.length - 1} aria-label="Foto siguiente" className="pointer-events-auto grid size-11 place-items-center rounded-full bg-paper/90 shadow disabled:opacity-0"><Icon name="right" /></button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* details */}
        <div className="grid gap-6">
          <div className="grid gap-3">
            <nav className="text-[13px] text-muted"><Link href="/">Inicio</Link> / <Link href={`/${p.gender === "unisex" ? "tienda" : p.gender}`}>{p.gender === "unisex" ? "Tienda" : p.gender === "mujer" ? "Mujer" : "Hombre"}</Link> / <Link href={`/${p.gender === "unisex" ? "tienda" : p.gender}/${p.category}`}>{categoryName(p.category)}</Link></nav>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-[clamp(34px,4vw,52px)]">{p.name}</h1>
              <button onClick={() => { toggleFav(p.id); toast(fav ? "Quitado de favoritos" : "Guardado en favoritos"); }} aria-pressed={fav} aria-label="Guardar en favoritos"
                className={`grid size-12 flex-none place-items-center rounded-full border border-line ${fav ? "text-bronze" : ""}`}><Icon name="heart" fill={fav ? "currentColor" : "none"} /></button>
            </div>
            <div className="flex flex-wrap items-baseline gap-3 whitespace-nowrap">
              <span className="text-[22px]">{money(p.price)}</span>
              {off > 0 && <><s className="text-[17px] text-muted">{money(p.compareAt)}</s><span className="badge badge-sale">−{off}%</span></>}
            </div>
            <p className="text-[14px] text-muted">Paga con Sistecrédito, tarjeta, transferencia o efectivo.</p>
          </div>

          {soldOut && <div className="rounded-xl bg-soft px-4 py-3.5 text-[14px]"><b className="font-medium">Agotado por ahora.</b> Escríbenos y te avisamos cuando vuelva.</div>}

          <div>
            <div className="mb-2.5 flex justify-between text-[14px]"><span>Color</span><span className="text-muted">{color}</span></div>
            <div className="flex flex-wrap gap-3">
              {p.colors.map((c) => (
                <button key={c.name} onClick={() => { setColor(c.name); setSize(p.sizes.length === 1 ? p.sizes[0] : ""); setQty(1); }} aria-label={`Color ${c.name}`} aria-pressed={c.name === color}
                  className={`relative size-11 rounded-full border border-line ${c.name === color ? "after:absolute after:-inset-[5px] after:rounded-full after:border after:border-ink" : ""}`} style={{ background: c.hex }} />
              ))}
            </div>
          </div>

          <div id="size-picker">
            <div className="mb-2.5 flex justify-between text-[14px]"><span>Talla</span><span className="text-muted">{size ? `Talla ${size}` : "Elige tu talla"}</span></div>
            <div className="flex flex-wrap gap-2.5">
              {p.sizes.map((s) => {
                const v = variantFor(p, color, s);
                const none = !v || v.stock === 0;
                return (
                  <button key={s} disabled={none} onClick={() => { setSize(s); setErr(false); setQty(1); }} aria-pressed={size === s}
                    className={`relative min-h-12 min-w-14 rounded-[10px] border px-3 text-[15px] transition ${size === s ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"} disabled:cursor-not-allowed disabled:text-muted/60 disabled:line-through disabled:hover:border-line`}>
                    {s}
                  </button>
                );
              })}
            </div>
            {err && <p className="mt-2 text-[13px] text-warn">Elige una talla para continuar.</p>}
            {variant && variant.stock > 0 && variant.stock <= 2 && <p className="mt-2 text-[13px] text-bronze">¡Solo quedan {variant.stock}!</p>}
          </div>

          <div ref={buyRow} className="flex flex-wrap gap-3">
            {!soldOut && (
              <>
                <div className="inline-flex h-[50px] items-center rounded-full border border-line">
                  <button className="grid h-full w-12 place-items-center disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty(qty - 1)} aria-label="Menos"><Icon name="minus" size={18} /></button>
                  <span className="min-w-7 text-center">{qty}</span>
                  <button className="grid h-full w-12 place-items-center disabled:opacity-30" disabled={!!variant && qty >= available} onClick={() => setQty(qty + 1)} aria-label="Más"><Icon name="plus" size={18} /></button>
                </div>
                <Button className="flex-[1_1_200px]" loading={adding} onClick={onAdd} disabled={!!variant && available < 1}>
                  {variant && available < 1 ? "Ya tienes todo el stock" : "Agregar a la bolsa"}
                </Button>
              </>
            )}
            <a className="btn btn-ghost flex-[1_1_100%]" href={waLink(wa, waText)} target="_blank" rel="noopener"><WhatsAppLogo size={18} className="text-wa-dark" />{soldOut ? "Avísame por WhatsApp" : "Pedir por WhatsApp"}</a>
          </div>

          <div className="border-t border-line">
            {[
              ["Descripción", p.description, true],
              ["Envíos", "Enviamos a toda Colombia con transportadora asegurada. En Armenia puedes recoger en tienda sin costo. El valor y tiempo de entrega se confirman por WhatsApp según tu ciudad.", false],
              ["Cambios", "Puedes solicitar cambio por talla dentro de los 5 días siguientes a recibir tu pedido, con etiquetas y sin uso.", false],
            ].map(([t, d, open]) => (
              <details key={t as string} open={open as boolean} className="group border-b border-line">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
                  {t}<Icon name="plus" size={18} className="text-bronze transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-5 text-muted">{d}</p>
              </details>
            ))}
          </div>
          <p className="sample">Precio, tallas y políticas de ejemplo para el demo.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="wrap pb-20 pt-6">
          <span className="caps mb-3 block">Completa tu look</span>
          <h2 className="h-section mb-8">También te puede gustar</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {related.length ? related.map((r) => <ProductCard key={r.id} p={r} />) : <SkeletonCards n={4} />}
          </div>
        </section>
      )}

      {/* sticky add bar on phones */}
      {!soldOut && (
        <div aria-hidden={!showBar} className={`safe-bottom fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-paper/95 px-4 pt-3 shadow-[0_-10px_30px_rgba(35,25,20,.08)] backdrop-blur transition-transform duration-300 md:hidden ${showBar ? "translate-y-0" : "pointer-events-none translate-y-full"}`}>
          <div className="min-w-0 flex-1"><p className="truncate font-serif text-[18px] leading-tight">{p.name}</p><p className="text-[14px]">{money(p.price)}{size && <span className="text-muted"> · Talla {size}</span>}</p></div>
          <Button size="sm" loading={adding} onClick={onAdd} disabled={!!variant && available < 1} className="min-h-11">Agregar</Button>
        </div>
      )}
    </>
  );
}
