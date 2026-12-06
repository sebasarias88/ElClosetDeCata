"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { categoriesFor, categoryName } from "@/lib/catalog";
import { money, waLink } from "@/lib/format";
import { sectionMessage } from "@/lib/whatsapp";
import { isSoldOut } from "@/lib/selectors";
import { useData, useHydrated } from "@/lib/store";
import type { Gender } from "@/lib/types";
import { Select } from "@/components/ui/Select";
import { Drawer } from "@/components/ui/Overlay";
import { Icon } from "@/components/ui/Icon";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { Toggle } from "@/components/ui/Toggle";
import { ProductCard } from "./ProductCard";

type Sort = "featured" | "new" | "low" | "high";
type Price = "all" | "lt80" | "80-150" | "gt150";
const PRICES: { value: Price; label: string; test: (n: number) => boolean }[] = [
  { value: "all", label: "Todos los precios", test: () => true },
  { value: "lt80", label: "Hasta $ 80.000", test: (n) => n <= 80000 },
  { value: "80-150", label: "$ 80.000 a $ 150.000", test: (n) => n > 80000 && n <= 150000 },
  { value: "gt150", label: "Más de $ 150.000", test: (n) => n > 150000 },
];

export function ShopView({ gender }: { gender?: Gender }) {
  const params = useParams<{ cat?: string[] }>();
  const cat = params.cat?.[0];
  const hydrated = useHydrated();
  const all = useData((s) => s.products);
  const wa = useData((s) => s.settings.whatsapp);
  const [sort, setSort] = useState<Sort>(gender ? "featured" : "new");
  const [sizes, setSizes] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [price, setPrice] = useState<Price>("all");
  const [inStock, setInStock] = useState(false);
  const [panel, setPanel] = useState(false);

  const base = gender ? `/${gender}` : "/tienda";
  const scoped = useMemo(
    () => all.filter((p) => p.active && (!gender || p.gender === gender || (p.gender === "unisex" && cat === "cuidado")) && (!cat || p.category === cat)),
    [all, gender, cat],
  );
  const cats = categoriesFor(gender).sort((a, b) => a.genders.length - b.genders.length).filter((c) => all.some((p) => p.active && p.category === c.id && (!gender || p.gender === gender || p.gender === "unisex")));
  const sizeOpts = [...new Set(scoped.flatMap((p) => p.sizes))];
  const colorOpts = [...new Map(scoped.flatMap((p) => p.colors.map((c) => [c.name, c.hex] as const))).entries()];

  const shown = useMemo(() => {
    const pr = PRICES.find((x) => x.value === price)!;
    const list = scoped.filter(
      (p) =>
        pr.test(p.price) &&
        (!inStock || !isSoldOut(p)) &&
        (!sizes.length || p.variants.some((v) => sizes.includes(v.size) && (!inStock || v.stock > 0))) &&
        (!colors.length || p.colors.some((c) => colors.includes(c.name))),
    );
    const sorted = [...list];
    if (sort === "low") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "high") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "new") sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.createdAt - a.createdAt);
    else sorted.sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || Number(b.featured) - Number(a.featured));
    return sorted;
  }, [scoped, price, inStock, sizes, colors, sort]);

  const activeCount = sizes.length + colors.length + (price !== "all" ? 1 : 0) + (inStock ? 1 : 0);
  const clear = () => { setSizes([]); setColors([]); setPrice("all"); setInStock(false); };
  const flip = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const title = cat ? categoryName(cat) : gender === "mujer" ? "Mujer" : gender === "hombre" ? "Hombre" : "Novedades";

  return (
    <>
      <div className="wrap pt-8 sm:pt-12">
        <nav className="mb-3 text-[13px] text-muted" aria-label="Ruta">
          <Link href="/">Inicio</Link> / {cat ? <><Link href={base}>{gender ? (gender === "mujer" ? "Mujer" : "Hombre") : "Tienda"}</Link> / </> : null}<span className="text-ink">{title}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="h-display">{title}</h1>
          <p className="text-[14px] text-muted">{hydrated ? `${shown.length} ${shown.length === 1 ? "prenda" : "prendas"}` : "Cargando…"}</p>
        </div>

        <div className="sticky top-[61px] z-20 -mx-[max(5vw,16px)] mt-6 border-y border-line bg-bg/95 px-[max(5vw,16px)] py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto py-0.5 pr-6 [mask-image:linear-gradient(to_right,#000_calc(100%-28px),transparent)]">
              <Link href={base} className="chip" data-on={!cat}>Todo</Link>
              {cats.map((c) => <Link key={c.id} href={`${base}/${c.id}`} className="chip" data-on={cat === c.id}>{c.name}</Link>)}
            </div>
            <button onClick={() => setPanel(true)} className="chip flex-none" data-on={activeCount > 0}>
              <Icon name="filter" size={16} />Filtrar{activeCount > 0 && ` (${activeCount})`}
            </button>
            <Select<Sort> className="hidden w-56 flex-none md:block" ariaLabel="Ordenar" value={sort} onChange={setSort}
              options={[{ value: "featured", label: "Destacados" }, { value: "new", label: "Novedades" }, { value: "low", label: "Precio: menor a mayor" }, { value: "high", label: "Precio: mayor a menor" }]} />
          </div>
        </div>
      </div>

      <section className="wrap pb-20 pt-7">
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {!hydrated ? <SkeletonCards n={8} /> : shown.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
        </div>
        {hydrated && shown.length === 0 && (
          <div className="grid justify-items-center gap-4 py-16 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/monogram.png" alt="" className="w-16 opacity-70" />
            <h2 className="text-[32px]">{scoped.length ? "Ninguna prenda con esos filtros" : `Muy pronto en ${title}`}</h2>
            <p className="max-w-[46ch] text-muted">{scoped.length ? "Prueba quitando algún filtro." : "Estamos preparando nuevas referencias. Pregúntanos por WhatsApp lo que tenemos en tienda."}</p>
            {scoped.length ? <button className="btn" onClick={clear}>Quitar filtros</button>
              : <a className="btn" href={waLink(wa, sectionMessage(title))} target="_blank" rel="noopener">Preguntar disponibilidad</a>}
          </div>
        )}
        <p className="sample mt-10">Precios y descripciones de ejemplo para el demo.</p>
      </section>

      <Drawer open={panel} onClose={() => setPanel(false)} title="Filtrar"
        footer={<div className="grid grid-cols-2 gap-3 pb-1"><button className="btn btn-ghost" onClick={clear}>Limpiar</button><button className="btn" onClick={() => setPanel(false)}>Ver {shown.length}</button></div>}>
        <div className="grid gap-7 py-5">
          <div className="md:hidden">
            <p className="label">Ordenar por</p>
            <Select<Sort> value={sort} onChange={setSort} options={[{ value: "featured", label: "Destacados" }, { value: "new", label: "Novedades" }, { value: "low", label: "Precio: menor a mayor" }, { value: "high", label: "Precio: mayor a menor" }]} />
          </div>
          <div>
            <p className="label">Precio</p>
            <Select<Price> value={price} onChange={setPrice} options={PRICES.map(({ value, label }) => ({ value, label }))} />
          </div>
          {sizeOpts.length > 0 && (
            <div>
              <p className="label">Talla</p>
              <div className="flex flex-wrap gap-2">{sizeOpts.map((s) => <button key={s} className="chip min-w-12 justify-center" data-on={sizes.includes(s)} onClick={() => setSizes(flip(sizes, s))}>{s}</button>)}</div>
            </div>
          )}
          {colorOpts.length > 0 && (
            <div>
              <p className="label">Color</p>
              <div className="flex flex-wrap gap-2">
                {colorOpts.map(([name, hex]) => (
                  <button key={name} className="chip" data-on={colors.includes(name)} onClick={() => setColors(flip(colors, name))}>
                    <i className="size-4 rounded-full border border-line" style={{ background: hex }} />{name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="flex items-center justify-between gap-4">
            <span>Solo disponibles</span>
            <Toggle on={inStock} onChange={setInStock} label="Solo disponibles" />
          </label>
          {scoped.length > 0 && <p className="text-[13px] text-muted">Desde {money(Math.min(...scoped.map((p) => p.price)))} · Envíos a toda Colombia</p>}
        </div>
      </Drawer>
    </>
  );
}
