"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { startOfDay } from "@/lib/format";
import { buildReminders } from "@/lib/selectors";
import { DEMO_PASSWORD, useData, useHydrated, useSession } from "@/lib/store";
import { Button, withMinDelay } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Drawer } from "@/components/ui/Overlay";

const NAV: { href: string; label: string; icon: IconName; badge?: "orders" | "reminders" }[] = [
  { href: "/admin", label: "Resumen", icon: "dashboard" },
  { href: "/admin/pedidos", label: "Pedidos", icon: "orders", badge: "orders" },
  { href: "/admin/productos", label: "Productos", icon: "shirt" },
  { href: "/admin/inventario", label: "Inventario", icon: "layers" },
  { href: "/admin/clientas", label: "Clientes", icon: "users" },
  { href: "/admin/apartados", label: "Apartados", icon: "wallet" },
  { href: "/admin/recordatorios", label: "Recordatorios", icon: "bell", badge: "reminders" },
  { href: "/admin/finanzas", label: "Ganancias y gastos", icon: "chart" },
  { href: "/admin/cupones", label: "Cupones", icon: "tag" },
  { href: "/admin/ajustes", label: "Ajustes", icon: "settings" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const authed = useSession((s) => s.authed);
  if (!hydrated) return <div className="grid min-h-dvh place-items-center bg-bg"><div className="sk size-16 rounded-full" /></div>;
  if (!authed) return <Login />;
  return <Shell>{children}</Shell>;
}

function useBadges() {
  const d = useData();
  const pending = d.orders.filter((o) => o.status === "pendiente").length;
  const today = startOfDay() + 86_400_000;
  const reminders = buildReminders(d).filter((r) => !r.done && r.dueDate < today).length;
  return { orders: pending, reminders };
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const logout = useSession((s) => s.logout);
  const badges = useBadges();
  const [menu, setMenu] = useState(false);
  const isOn = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const current = NAV.find((n) => isOn(n.href));

  const links = (onClick?: () => void) => (
    <>
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} onClick={onClick}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${isOn(n.href) ? "bg-[rgba(201,168,135,.18)] text-white" : "text-[#c8bcb0] hover:bg-white/5 hover:text-white"}`}>
          <Icon name={n.icon} size={20} />
          <span className="flex-1">{n.label}</span>
          {n.badge && badges[n.badge] > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-bronze-2 px-1.5 text-[11px] font-medium text-deep">{badges[n.badge]}</span>}
        </Link>
      ))}
    </>
  );

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto bg-deep px-4 py-6 lg:flex">
        <Brand />
        <nav className="mt-4 grid gap-1">{links()}</nav>
        <div className="flex-1" />
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-[#c8bcb0] hover:bg-white/5 hover:text-white"><Icon name="home" />Ver tienda</Link>
        <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-[#c8bcb0] hover:bg-white/5 hover:text-white"><Icon name="logout" />Cerrar sesión</button>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center gap-3 bg-deep px-3 py-2.5 text-white lg:hidden">
          <button onClick={() => setMenu(true)} className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Abrir menú del panel"><Icon name="menu" /></button>
          <span className="flex-1 truncate font-serif text-[20px]">{current?.label ?? "Panel"}</span>
          {badges.orders > 0 && <Link href="/admin/pedidos" className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px]"><Icon name="orders" size={16} />{badges.orders}</Link>}
          {badges.reminders > 0 && <Link href="/admin/recordatorios" className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px]"><Icon name="bell" size={16} />{badges.reminders}</Link>}
        </div>
        <main className="mx-auto grid w-full max-w-[1320px] grid-cols-[minmax(0,1fr)] content-start gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </main>
      </div>

      <Drawer open={menu} onClose={() => setMenu(false)} side="left" title={<span className="flex items-center gap-2">Panel</span>} width="w-[min(320px,88%)]">
        <div className="-mx-5 min-h-full bg-deep px-4 py-4">
          <nav className="grid gap-1">{links(() => setMenu(false))}</nav>
          <div className="mt-4 grid gap-1 border-t border-white/10 pt-4">
            <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-[#c8bcb0]"><Icon name="home" />Ver tienda</Link>
            <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-[#c8bcb0]"><Icon name="logout" />Cerrar sesión</button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3 border-b border-white/10 px-2 pb-5 text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/monogram.png" alt="" className="w-9" />
      <div><b className="block font-serif text-[19px] font-medium tracking-[0.06em]">Closet de Cata</b><small className="text-[10px] uppercase tracking-[0.22em] text-[#a89a8c]">Panel administrativo</small></div>
    </div>
  );
}

function Login() {
  const login = useSession((s) => s.login);
  const [pass, setPass] = useState("");
  const [err, setErr] = useState(false);
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const ok = await withMinDelay(() => login(pass), 800);
    setLoading(false);
    setErr(!ok);
  };
  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_30%_20%,#fffdf9,#f6f2ec_60%)] lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand side: photo of the store's models */}
      <aside className="relative h-[44dvh] min-h-[300px] overflow-hidden rounded-b-[36px] lg:sticky lg:top-0 lg:h-dvh lg:rounded-none">
        <Img src="/images/products/aurora-mint-2.webp" alt="Modelo de El Closet de Cata con el Vestido Aurora" priority className="absolute inset-0" imgClassName="object-[50%_6%] lg:object-[50%_22%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,20,16,.15)_0%,rgba(27,20,16,0)_35%,rgba(27,20,16,.72)_100%)]" />
        <div className="absolute inset-x-0 top-0 flex items-center gap-3 p-5 text-white lg:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/monogram.png" alt="" className="w-9 brightness-0 invert lg:w-11" />
          <span className="font-serif text-[19px] tracking-[0.06em] lg:text-[22px]">El Closet de Cata</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-6 pb-14 text-white lg:p-12">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#e3cfb9]">Tu clóset moderno</p>
          <h2 className="mt-2 max-w-[440px] font-serif text-[32px] leading-[1.05] lg:text-[48px]">Todo tu negocio, <em className="text-[#e3cfb9]">en un solo lugar</em></h2>
          <div className="mt-6 hidden gap-3 lg:flex">
            {["/images/products/noir-1-sm.webp", "/images/products/body-1-sm.webp", "/images/products/palazzo-1-sm.webp"].map((src) => (
              <Img key={src} src={src} alt="" className="h-[92px] w-[68px] rounded-t-full rounded-b-lg ring-2 ring-white/70" />
            ))}
          </div>
        </div>
      </aside>

      <div className="relative z-10 -mt-10 grid place-items-center px-4 pb-10 lg:mt-0 lg:px-10">
        <form onSubmit={submit} noValidate className="card-panel grid w-full max-w-[420px] gap-5 rounded-3xl p-7 shadow-[0_30px_70px_rgba(35,25,20,.1)] sm:p-8 lg:shadow-none lg:border-0 lg:bg-transparent">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/monogram.png" alt="" className="hidden w-14 justify-self-center lg:block" />
          <div className="text-center"><p className="text-[11px] uppercase tracking-[0.28em] text-bronze">Bienvenida de nuevo</p><h1 className="mt-1 text-[32px] sm:text-[34px]">Panel administrativo</h1><p className="mt-1 text-muted">Pedidos, inventario, clientes y ganancias.</p></div>
          <div><label htmlFor="lg-u" className="label">Correo</label><input id="lg-u" className="input" type="email" autoComplete="username" defaultValue="admin@elclosetdecata.com" /></div>
          <div>
            <label htmlFor="lg-p" className="label">Contraseña</label>
            <input id="lg-p" className="input" type="password" autoComplete="current-password" value={pass} aria-invalid={err} onChange={(e) => { setPass(e.target.value); setErr(false); }} />
            {err && <p className="mt-1.5 text-[13px] text-warn">Contraseña incorrecta.</p>}
          </div>
          <Button type="submit" loading={loading} className="w-full">Ingresar</Button>
          <p className="sample text-center">Demo: la contraseña es {DEMO_PASSWORD}</p>
          <Link href="/" className="justify-self-center text-[14px] text-muted underline underline-offset-4">← Volver a la tienda</Link>
        </form>
      </div>
    </div>
  );
}
