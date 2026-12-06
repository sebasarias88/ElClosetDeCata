"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { discountPct, isSoldOut } from "@/lib/selectors";
import { useCart } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { toast } from "@/components/ui/Toast";

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const fav = useCart((s) => s.favorites.includes(p.id));
  const toggleFav = useCart((s) => s.toggleFav);
  const [altLoaded, setAltLoaded] = useState(false);
  const off = discountPct(p);
  const out = isSoldOut(p);
  const main = p.colors[0]?.images[0];
  const alt = p.colors[0]?.images[1];
  return (
    <div className="group relative grid content-start gap-3">
      <Link href={`/producto/${p.slug}`} className="relative block" aria-label={p.name}>
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1.5">
          {out && <span className="badge badge-dark">Agotado</span>}
          {off > 0 && !out && <span className="badge badge-sale">−{off}%</span>}
          {p.isNew && !out && <span className="badge">Nuevo</span>}
        </div>
        <div className="relative aspect-[3/4.2] overflow-hidden rounded-card">
          <Img src={main?.sm || main?.src || "/images/brand/monogram.png"} alt={p.name} priority={priority} className={`absolute inset-0 ${out ? "grayscale-[.4]" : ""}`} hoverZoom={!alt} />
          {alt && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={alt.sm || alt.src} alt="" loading="lazy" decoding="async" onLoad={() => setAltLoaded(true)}
              className={`absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 ${altLoaded ? "group-hover:opacity-100" : ""}`} />
          )}
        </div>
      </Link>
      <button onClick={() => { toggleFav(p.id); toast(fav ? "Quitado de favoritos" : "Guardado en favoritos"); }}
        aria-label={fav ? `Quitar ${p.name} de favoritos` : `Guardar ${p.name} en favoritos`} aria-pressed={fav}
        className={`absolute right-2 top-2 z-10 grid size-10 place-items-center rounded-full bg-paper/90 backdrop-blur transition ${fav ? "text-bronze" : "text-ink"}`}>
        <Icon name="heart" size={19} fill={fav ? "currentColor" : "none"} />
      </button>
      <Link href={`/producto/${p.slug}`} className="grid gap-1">
        <span className="line-clamp-2 min-h-[2.3em] font-serif text-[18px] font-medium leading-[1.15] sm:min-h-0 sm:text-[21px]">{p.name}</span>
        <span className="flex flex-wrap items-baseline gap-x-2.5 whitespace-nowrap">
          <span className="text-[15px] font-normal">{money(p.price)}</span>
          {off > 0 && <s className="text-[13px] text-muted">{money(p.compareAt)}</s>}
        </span>
        <span className="mt-0.5 flex gap-1.5">
          {p.colors.map((c) => <i key={c.name} title={c.name} className="size-3.5 rounded-full border border-line shadow-[inset_0_0_0_2px_#fffdf9]" style={{ background: c.hex }} />)}
        </span>
      </Link>
    </div>
  );
}
