"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { categoriesFor, categoryName } from "@/lib/catalog";
import { money, prettyPhone, waLink } from "@/lib/format";
import { generalMessage, productMessage, sectionMessage, wholesaleMessage } from "@/lib/whatsapp";
import { productImage } from "@/lib/selectors";
import { useCart, useData, useHydrated } from "@/lib/store";
import { Icon, WhatsAppLogo } from "@/components/ui/Icon";
import { Drawer } from "@/components/ui/Overlay";
import { Img } from "@/components/ui/Img";
import type { Gender } from "@/lib/types";

/* ---------- announcement bar ---------- */
export function AnnounceBar() {
  const announce = useData((s) => s.settings.announce);
  const items = announce.length ? announce : ["Envíos nacionales asegurados"];
  return (
    <div className="overflow-hidden whitespace-nowrap bg-deep text-[12px] uppercase tracking-[0.14em] text-[#e9ddd0]">
      <div className="marquee-track">
        {[...items, ...items, ...items, ...items].map((t, i) => (
          <span key={i} className="flex items-center gap-4"><span className="text-[8px] text-bronze-2">◆</span>{t}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- header ---------- */
const NAV: { href: string; label: string; gender?: Gender }[] = [
  { href: "/mujer", label: "Mujer", gender: "mujer" },
  { href: "/hombre", label: "Hombre", gender: "hombre" },
  { href: "/tienda/cuidado", label: "Capilar y corporal" },
  { href: "/tienda", label: "Novedades" },
  { href: "/mayoristas", label: "Por mayor" },
];

export function Header() {
  const path = usePathname();
  const hydrated = useHydrated();
  const count = useCart((s) => s.lines.reduce((a, l) => a + l.qty, 0));
  const favs = useCart((s) => s.favorites.length);
  const setOpen = useCart((s) => s.setOpen);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  const isOn = (href: string) => (href === "/tienda" ? path === "/tienda" : path.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="wrap flex items-center gap-2 py-2.5 lg:gap-6">
          <button className="grid size-11 place-items-center rounded-full hover:bg-soft lg:hidden" aria-label="Abrir menú" onClick={() => setMenu(true)}>
            <Icon name="menu" size={22} />
          </button>
          <Link href="/" className="mx-auto flex items-center gap-2.5 lg:mx-0 lg:mr-auto" aria-label="El Closet de Cata, inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/monogram.png" alt="" width={38} height={40} className="hidden h-9 w-auto min-[360px]:block sm:h-10" />
            <span className="whitespace-nowrap font-serif text-[13px] font-medium uppercase leading-[1.1] tracking-[0.08em] min-[400px]:text-[15px] sm:text-[20px] sm:tracking-[0.14em]">
              El Closet de Cata
              <small className="hidden font-sans text-[9px] font-normal tracking-[0.3em] text-muted min-[400px]:block">Tu clóset moderno</small>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <div key={n.href} className="group relative">
                <Link href={n.href} className={`relative block py-3 text-[14px] tracking-[0.06em] transition-colors hover:text-ink ${isOn(n.href) ? "text-ink" : "text-muted"}`}>
                  {n.label}
                  <span className={`absolute inset-x-0 bottom-2 h-px origin-left bg-bronze transition-transform duration-300 group-hover:scale-x-100 ${isOn(n.href) ? "scale-x-100" : "scale-x-0"}`} />
                </Link>
                {n.gender && (
                  <div className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 translate-y-1 rounded-2xl border border-line bg-paper p-2 opacity-0 shadow-[0_20px_48px_rgba(35,25,20,.14)] transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <Link href={n.href} className="block rounded-lg px-3 py-2 text-[14px] hover:bg-soft">Ver todo {n.label.toLowerCase()}</Link>
                    {categoriesFor(n.gender).filter((c) => !c.genders.includes("unisex")).map((c) => (
                      <Link key={c.id} href={`${n.href}/${c.id}`} className="block rounded-lg px-3 py-2 text-[14px] text-muted hover:bg-soft hover:text-ink">{c.name}</Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="flex items-center">
            <button className="grid size-11 place-items-center rounded-full hover:bg-soft" aria-label="Buscar" onClick={() => setSearch(true)}><Icon name="search" size={21} /></button>
            <Link href="/favoritos" className="relative hidden size-11 place-items-center rounded-full hover:bg-soft sm:grid" aria-label="Favoritos">
              <Icon name="heart" size={21} />
              {hydrated && favs > 0 && <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] font-medium text-bg">{favs}</span>}
            </Link>
            <button className="relative grid size-11 place-items-center rounded-full hover:bg-soft" aria-label={`Abrir bolsa (${hydrated ? count : 0})`} onClick={() => setOpen(true)}>
              <Icon name="bag" size={21} />
              <span key={hydrated ? count : 0} className="pop absolute right-0.5 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bronze px-1 text-[11px] font-medium text-white">{hydrated ? count : 0}</span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"mujer" | "hombre">("mujer");
  return (
    <Drawer open={open} onClose={onClose} side="left" title="Menú" width="w-[min(360px,90%)]">
      <div onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}>
      <div className="mt-4 grid grid-cols-2 rounded-full border border-line p-1">
        {(["mujer", "hombre"] as const).map((g) => (
          <button key={g} onClick={() => setTab(g)} className={`min-h-10 rounded-full text-[14px] capitalize transition ${tab === g ? "bg-ink text-bg" : ""}`}>{g}</button>
        ))}
      </div>
      <nav className="mt-3 grid">
        <Link href={`/${tab}`} className="border-b border-line py-3 font-serif text-[26px]">Ver todo</Link>
        {categoriesFor(tab).filter((c) => !c.genders.includes("unisex")).map((c) => (
          <Link key={c.id} href={`/${tab}/${c.id}`} className="border-b border-line py-3 font-serif text-[26px]">{c.name}</Link>
        ))}
      </nav>
      <nav className="mt-6 grid gap-1 pb-8 text-[15px]">
        <Link href="/tienda/cuidado" className="py-2">Capilar y corporal</Link>
        <Link href="/tienda" className="py-2">Novedades</Link>
        <Link href="/favoritos" className="py-2">Mis favoritos</Link>
        <Link href="/mayoristas" className="py-2">Venta por mayor</Link>
        <Link href="/#tienda-fisica" className="py-2">Tienda física</Link>
        <Link href="/politicas" className="py-2">Envíos y cambios</Link>
      </nav>
      </div>
    </Drawer>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const products = useData((s) => s.products);
  const [q, setQ] = useState("");
  const close = () => { setQ(""); onClose(); };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setQ(""); onClose(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return products.filter((p) => p.active && `${p.name} ${categoryName(p.category)} ${p.gender} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase().includes(t)).slice(0, 8);
  }, [q, products]);
  if (!open) return null;
  return (
    <div className="fade fixed inset-0 z-[80] bg-[rgba(20,14,10,.45)]" onMouseDown={(e) => e.target === e.currentTarget && close()} onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
      <div className="pop mx-auto mt-0 w-full max-w-2xl rounded-b-3xl bg-paper p-4 shadow-2xl sm:mt-16 sm:rounded-3xl sm:p-6">
        <div className="flex items-center gap-3">
          <Icon name="search" className="text-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca vestidos, jeans, botas…" className="min-h-12 flex-1 bg-transparent text-[18px] outline-none" />
          <button onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-soft" aria-label="Cerrar búsqueda"><Icon name="close" /></button>
        </div>
        <div className="mt-3 max-h-[65dvh] overflow-y-auto">
          {q && results.length === 0 && <p className="py-8 text-center text-muted">No encontramos “{q}”. Prueba con otra palabra.</p>}
          {!q && (
            <div className="flex flex-wrap gap-2 py-3">
              {["Vestidos", "Jeans", "Botas", "Camisas", "Sets", "Kit capilar"].map((s) => (
                <button key={s} className="chip" onClick={() => setQ(s.toLowerCase().replace("jeans", "jean"))}>{s}</button>
              ))}
            </div>
          )}
          {results.map((p) => (
            <Link key={p.id} href={`/producto/${p.slug}`} className="flex items-center gap-4 rounded-xl p-2 hover:bg-soft">
              <Img src={productImage(p)} alt="" className="h-16 w-12 flex-none rounded-lg" />
              <div className="min-w-0 flex-1"><p className="truncate font-serif text-[20px] leading-tight">{p.name}</p><p className="text-[13px] text-muted">{categoryName(p.category)} · {p.gender === "unisex" ? "Unisex" : p.gender === "mujer" ? "Mujer" : "Hombre"}</p></div>
              <span className="whitespace-nowrap text-[15px]">{money(p.price)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- footer ---------- */
export function Footer() {
  const s = useData((st) => st.settings);
  return (
    <footer className="border-t border-line bg-paper">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-14 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 lg:col-span-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo-full.png" alt="El Closet de Cata — Tu clóset moderno" width={240} height={126} className="mb-3 h-auto w-[230px]" />
          <p className="max-w-[34ch] text-[15px] text-muted">Perfección y exclusividad para tu clóset moderno. Moda para mujer y hombre con envíos a toda Colombia.</p>
        </div>
        <FooterCol title="Comprar" links={[["/mujer", "Mujer"], ["/hombre", "Hombre"], ["/tienda/cuidado", "Capilar y corporal"], ["/tienda", "Novedades"], ["/favoritos", "Favoritos"]]} />
        <FooterCol title="Ayuda" links={[["/mayoristas", "Venta por mayor"], ["/politicas#envios", "Envíos"], ["/politicas#cambios", "Cambios y devoluciones"], ["/politicas#privacidad", "Tratamiento de datos"], ["/politicas#cookies", "Cookies"]]} />
        <div className="col-span-2 lg:col-span-1">
          <h4 className="caps mb-3.5 font-sans">Contacto</h4>
          <a href={waLink(s.whatsapp, generalMessage())} target="_blank" rel="noopener" className="flex items-center gap-2 py-1.5 text-[15px] text-muted hover:text-ink"><WhatsAppLogo size={16} />{prettyPhone(s.whatsapp)}</a>
          <a href={`https://www.instagram.com/${s.instagram}/`} target="_blank" rel="noopener" className="flex items-center gap-2 py-1.5 text-[15px] text-muted hover:text-ink"><Icon name="instagram" size={18} />@{s.instagram}</a>
          <p className="flex items-start gap-2 py-1.5 text-[15px] text-muted"><Icon name="pin" size={18} className="mt-1 flex-none" />{s.address}, {s.city}</p>
          <p className="flex items-start gap-2 py-1.5 text-[15px] text-muted"><Icon name="clock" size={18} className="mt-1 flex-none" />{s.hours}</p>
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-3 border-t border-line py-5 pb-24 text-[13px] text-muted sm:pb-5">
        <span>© 2026 El Closet de Cata · Todos los derechos reservados</span>
        <Link href="/admin" className="hover:text-ink">Panel administrativo</Link>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h4 className="caps mb-3.5 font-sans">{title}</h4>
      {links.map(([h, l]) => <Link key={h} href={h} className="block py-1.5 text-[15px] text-muted hover:text-ink">{l}</Link>)}
    </div>
  );
}

/* ---------- floating WhatsApp + offline ---------- */
function useFloatMessage() {
  const path = usePathname();
  const products = useData((s) => s.products);
  if (path.startsWith("/producto/")) {
    const p = products.find((x) => x.slug === path.split("/")[2]);
    if (p) return productMessage(p);
  }
  if (path.startsWith("/mayoristas")) return wholesaleMessage();
  const [, base, cat] = path.split("/");
  if (base === "mujer" || base === "hombre" || base === "tienda") {
    const g = base === "mujer" ? "Mujer" : base === "hombre" ? "Hombre" : "Tienda";
    return sectionMessage(cat ? `${g} · ${categoryName(cat)}` : g);
  }
  return generalMessage();
}

export function WhatsAppFloat() {
  const wa = useData((s) => s.settings.whatsapp);
  const path = usePathname();
  const message = useFloatMessage();
  const [hidden, setHidden] = useState(false);
  const [bubble, setBubble] = useState(false);

  // Hide while scrolling down on phones (keeps content visible), show again when scrolling up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) > 12) { setHidden(y > last && y > 300); last = y; }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A small greeting once per visit.
  useEffect(() => {
    let seen = "1";
    try { seen = sessionStorage.getItem("cata-wa-bubble") ?? ""; } catch { /* private mode */ }
    if (seen) return;
    const t = setTimeout(() => setBubble(true), 7000);
    return () => clearTimeout(t);
  }, []);
  const closeBubble = () => { setBubble(false); try { sessionStorage.setItem("cata-wa-bubble", "1"); } catch { /* ignore */ } };

  if (path.startsWith("/checkout") || path.startsWith("/pedido")) return null;
  const onProduct = path.startsWith("/producto");
  // The contextual message uses the page URL, so it is set at click time (avoids SSR/client differences).
  const href = waLink(wa, generalMessage());
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => { e.currentTarget.href = waLink(wa, message); closeBubble(); };

  return (
    <div className={`fixed right-4 z-30 flex flex-col items-end gap-3 transition-all duration-300 sm:right-6 ${onProduct ? "bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6" : "bottom-[calc(20px+env(safe-area-inset-bottom))] sm:bottom-6"} ${hidden && !bubble ? "pointer-events-none translate-y-24 opacity-0 lg:pointer-events-auto lg:translate-y-0 lg:opacity-100" : ""}`}>
      {bubble && (
        <div className="pop relative w-[min(270px,calc(100vw-32px))] rounded-2xl border border-line bg-paper p-4 pr-10 text-[14px] shadow-[0_18px_40px_rgba(35,25,20,.18)]">
          <button onClick={closeBubble} aria-label="Cerrar mensaje" className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full text-muted hover:bg-soft"><Icon name="close" size={16} /></button>
          <p className="font-serif text-[19px] leading-tight">¡Hola! 🤍</p>
          <p className="mt-1 text-muted">¿Buscas una talla, un color o precio por mayor? Escríbenos y te respondemos por WhatsApp.</p>
          <a href={href} target="_blank" rel="noopener" onClick={open} className="mt-3 inline-flex items-center gap-2 font-normal text-wa-dark underline-offset-4 hover:underline"><WhatsAppLogo size={16} />Abrir chat</a>
        </div>
      )}
      <a href={href} target="_blank" rel="noopener" onClick={open} aria-label="Escribir a El Closet de Cata por WhatsApp"
        className="group relative flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-br from-[#2fd46c] to-[#14874a] px-3.5 text-white shadow-[0_14px_32px_rgba(20,135,74,.38)] ring-4 ring-white/70 transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(20,135,74,.45)] sm:gap-0 sm:hover:gap-2.5 sm:hover:pr-5">
        <span className="absolute inset-0 -z-10 animate-[wa-ping_3.2s_ease-out_infinite] rounded-full bg-[#25d366]/40 motion-reduce:hidden" />
        <WhatsAppLogo size={28} />
        <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-[14px] font-normal tracking-[0.02em] transition-[max-width] duration-300 group-hover:max-w-[140px] sm:inline">¿Te ayudamos?</span>
      </a>
    </div>
  );
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    if (!navigator.onLine) off();
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (!offline) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[110] flex items-center justify-center gap-2 bg-warn px-4 py-2.5 text-center text-sm text-white">
      <Icon name="wifiOff" size={18} /> Sin conexión a internet. Puedes seguir viendo lo que ya cargó; tu bolsa se guarda.
    </div>
  );
}
