import { DAY, daysBetween, firstName, money, startOfDay } from "./format";
import type { Coupon, Customer, Expense, Layaway, Order, Product, Reminder, ReminderKind } from "./types";

export const totalStock = (p: Product) => p.variants.reduce((a, v) => a + v.stock, 0);
export const isSoldOut = (p: Product) => totalStock(p) === 0;
export const variantFor = (p: Product, color: string, size: string) => p.variants.find((v) => v.color === color && v.size === size);
export const discountPct = (p: Product) => (p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0);
export const margin = (price: number, cost: number) => (price > 0 ? ((price - cost) / price) * 100 : 0);
export const layawayPaid = (l: Layaway) => l.payments.reduce((a, p) => a + p.amount, 0);
export const layawayBalance = (l: Layaway) => Math.max(0, l.total - layawayPaid(l));

export const productImage = (p: Product, color?: string, small = true) => {
  const c = p.colors.find((x) => x.name === color) ?? p.colors[0];
  const i = c?.images[0];
  return i ? (small ? i.sm || i.src : i.src) : "/images/brand/monogram.png";
};

/* ---------------- periods & finance ---------------- */

export type PeriodId = "hoy" | "7d" | "mes" | "mes-anterior" | "30d" | "anio";
export const PERIODS: { id: PeriodId; name: string }[] = [
  { id: "hoy", name: "Hoy" },
  { id: "7d", name: "Últimos 7 días" },
  { id: "mes", name: "Este mes" },
  { id: "mes-anterior", name: "Mes anterior" },
  { id: "30d", name: "Últimos 30 días" },
  { id: "anio", name: "Este año" },
];

export function periodRange(id: PeriodId, now = Date.now()): [number, number] {
  const d = new Date(now);
  switch (id) {
    case "hoy":
      return [startOfDay(now), now];
    case "7d":
      return [startOfDay(now - 6 * DAY), now];
    case "30d":
      return [startOfDay(now - 29 * DAY), now];
    case "mes":
      return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), now];
    case "mes-anterior":
      return [new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 1];
    case "anio":
      return [new Date(d.getFullYear(), 0, 1).getTime(), now];
  }
}

const inRange = (t: number, [a, b]: [number, number]) => t >= a && t <= b;
export const isRevenue = (o: Order) => o.status !== "cancelado" && o.paymentStatus === "pagado";
export const orderCost = (o: Order) => o.items.reduce((a, i) => a + i.cost * i.qty, 0);

export function finance(orders: Order[], expenses: Expense[], layaways: Layaway[], range: [number, number]) {
  const sold = orders.filter((o) => isRevenue(o) && inRange(o.createdAt, range));
  const revenue = sold.reduce((a, o) => a + o.total, 0);
  const cogs = sold.reduce((a, o) => a + orderCost(o), 0);
  const shipping = sold.reduce((a, o) => a + o.shipping, 0);
  const discounts = sold.reduce((a, o) => a + o.discount, 0);
  const exp = expenses.filter((e) => inRange(e.date, range)).reduce((a, e) => a + e.amount, 0);
  const gross = revenue - cogs;
  const net = gross - exp;
  const deposits = layaways.flatMap((l) => l.payments).filter((p) => inRange(p.date, range)).reduce((a, p) => a + p.amount, 0);
  const units = sold.reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0);
  return {
    sold,
    revenue,
    cogs,
    shipping,
    discounts,
    expenses: exp,
    gross,
    net,
    margin: revenue ? (net / revenue) * 100 : 0,
    count: sold.length,
    avgTicket: sold.length ? revenue / sold.length : 0,
    deposits,
    units,
  };
}

export function dailySeries(orders: Order[], days: number, now = Date.now()) {
  const start = startOfDay(now - (days - 1) * DAY);
  const out = Array.from({ length: days }, (_, i) => ({ day: start + i * DAY, revenue: 0, profit: 0, count: 0 }));
  orders.filter(isRevenue).forEach((o) => {
    const i = Math.floor((startOfDay(o.createdAt) - start) / DAY);
    if (i >= 0 && i < days) {
      out[i].revenue += o.total;
      out[i].profit += o.total - orderCost(o);
      out[i].count += 1;
    }
  });
  return out;
}

export function groupSales<K extends string>(sold: Order[], key: (o: Order, i: Order["items"][number]) => K) {
  const m = new Map<K, { revenue: number; units: number }>();
  sold.forEach((o) =>
    o.items.forEach((i) => {
      const k = key(o, i);
      const cur = m.get(k) ?? { revenue: 0, units: 0 };
      // spread order-level discount proportionally
      const share = o.subtotal ? (i.price * i.qty) / o.subtotal : 0;
      cur.revenue += i.price * i.qty - o.discount * share;
      cur.units += i.qty;
      m.set(k, cur);
    }),
  );
  return [...m.entries()].map(([k, v]) => ({ key: k, ...v })).sort((a, b) => b.revenue - a.revenue);
}

/* ---------------- customers ---------------- */

export function customerStats(c: Customer, orders: Order[]) {
  const mine = orders.filter((o) => o.customerId === c.id && o.status !== "cancelado");
  const spent = mine.filter((o) => o.paymentStatus === "pagado").reduce((a, o) => a + o.total, 0);
  const last = mine.reduce((a, o) => Math.max(a, o.createdAt), 0);
  return { orders: mine.length, spent, last };
}

export function nextBirthday(b: string | undefined, now = Date.now()) {
  if (!b) return null;
  const parts = b.split("-").map(Number);
  const [m, d] = parts.length === 3 ? [parts[1], parts[2]] : [parts[0], parts[1]];
  if (!m || !d) return null;
  const y = new Date(now).getFullYear();
  let t = new Date(y, m - 1, d).getTime();
  if (t < startOfDay(now)) t = new Date(y + 1, m - 1, d).getTime();
  return t;
}

/* ---------------- coupons ---------------- */

export function checkCoupon(coupons: Coupon[], code: string, subtotal: number, now = Date.now()): { ok: true; coupon: Coupon; discount: number } | { ok: false; error: string } {
  const c = coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  if (!c || !c.active) return { ok: false, error: "Este cupón no existe o no está activo." };
  if (c.expiresAt && c.expiresAt < now) return { ok: false, error: "Este cupón ya venció." };
  if (c.maxUses && c.uses >= c.maxUses) return { ok: false, error: "Este cupón ya alcanzó su límite de usos." };
  if (subtotal < c.minPurchase) return { ok: false, error: `Aplica para compras desde ${money(c.minPurchase)}.` };
  const discount = c.type === "percent" ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
  return { ok: true, coupon: c, discount };
}

/* ---------------- reminders (automatic + manual) ---------------- */

export interface ReminderItem {
  key: string;
  kind: ReminderKind;
  title: string;
  detail: string;
  message: string;
  phone?: string;
  customerId?: string;
  dueDate: number;
  auto: boolean;
  manualId?: string;
  done?: boolean;
}

export const REMINDER_LABEL: Record<ReminderKind, string> = {
  cumpleanos: "Cumpleaños",
  "saldo-apartado": "Saldo de apartado",
  "pago-pendiente": "Pago pendiente",
  "envio-pendiente": "Envío pendiente",
  inactiva: "Clienta inactiva",
  mayorista: "Mayorista",
  manual: "Personal",
};

export function buildReminders(
  d: { customers: Customer[]; orders: Order[]; layaways: Layaway[]; reminders: Reminder[]; dismissed: string[] },
  now = Date.now(),
): ReminderItem[] {
  const out: ReminderItem[] = [];
  const byId = new Map(d.customers.map((c) => [c.id, c]));
  const today = startOfDay(now);

  // birthdays within the next 7 days
  d.customers.forEach((c) => {
    const t = nextBirthday(c.birthday, now);
    if (t == null) return;
    const inDays = daysBetween(now, t);
    if (inDays > 7) return;
    const year = new Date(t).getFullYear();
    out.push({
      key: `bday-${c.id}-${year}`, kind: "cumpleanos", customerId: c.id, phone: c.phone, dueDate: t, auto: true,
      title: inDays === 0 ? `Hoy cumple años ${firstName(c.name)}` : `${firstName(c.name)} cumple años en ${inDays} ${inDays === 1 ? "día" : "días"}`,
      detail: c.name,
      message: `¡Feliz cumpleaños, ${firstName(c.name)}! 🎂 En El Closet de Cata te regalamos 15% de descuento en tu próxima compra esta semana. Usa el código CUMPLE15 🤍`,
    });
  });

  // layaway balances due within 3 days or overdue
  d.layaways.filter((l) => l.status === "activo").forEach((l) => {
    const c = byId.get(l.customerId);
    const bal = layawayBalance(l);
    const inDays = daysBetween(now, l.dueDate);
    if (inDays > 3) return;
    out.push({
      key: `lay-${l.id}-${l.payments.length}`, kind: "saldo-apartado", customerId: l.customerId, phone: c?.phone, dueDate: l.dueDate, auto: true,
      title: inDays < 0 ? `Apartado #${l.number} vencido hace ${-inDays} días` : inDays === 0 ? `Apartado #${l.number} vence hoy` : `Apartado #${l.number} vence en ${inDays} días`,
      detail: `${c?.name ?? "Clienta"} · saldo ${money(bal)}`,
      message: `Hola ${firstName(c?.name ?? "")}, te recordamos que tu apartado #${l.number} en El Closet de Cata tiene un saldo de ${money(bal)}${inDays < 0 ? " y ya venció" : ` y vence el ${new Date(l.dueDate).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`}. ¿Cuándo pasas a completarlo? 🤍`,
    });
  });

  // orders unpaid for more than 24 h
  d.orders.filter((o) => o.status !== "cancelado" && o.paymentStatus === "pendiente" && now - o.createdAt > DAY).forEach((o) => {
    out.push({
      key: `pay-${o.id}`, kind: "pago-pendiente", customerId: o.customerId, phone: o.customer.phone, dueDate: o.createdAt + DAY, auto: true,
      title: `Pedido #${o.number} sin pago`, detail: `${o.customer.name} · ${money(o.total)}`,
      message: `Hola ${firstName(o.customer.name)}, tu pedido #${o.number} en El Closet de Cata está separado. Para despacharlo nos falta confirmar el pago de ${money(o.total)}. ¿Te ayudamos con el medio de pago? 🤍`,
    });
  });

  // confirmed & paid orders not shipped after 2 days
  d.orders.filter((o) => o.status === "confirmado" && o.delivery === "envio" && now - o.createdAt > 2 * DAY).forEach((o) => {
    out.push({
      key: `ship-${o.id}`, kind: "envio-pendiente", customerId: o.customerId, phone: o.customer.phone, dueDate: o.createdAt + 2 * DAY, auto: true,
      title: `Despachar pedido #${o.number}`, detail: `${o.customer.name} · ${o.customer.city}`,
      message: `Hola ${firstName(o.customer.name)}, tu pedido #${o.number} sale hoy. Te compartimos la guía apenas la tengamos 📦`,
    });
  });

  // customers inactive for 60+ days (with at least one purchase)
  d.customers.forEach((c) => {
    const last = d.orders.filter((o) => o.customerId === c.id && o.status !== "cancelado").reduce((a, o) => Math.max(a, o.createdAt), 0);
    if (!last || now - last < 60 * DAY) return;
    out.push({
      key: `inactive-${c.id}-${new Date(now).getMonth()}`, kind: c.type === "mayorista" ? "mayorista" : "inactiva", customerId: c.id, phone: c.phone, dueDate: today, auto: true,
      title: `${firstName(c.name)} no compra hace ${daysBetween(last, now)} días`, detail: c.name,
      message: c.type === "mayorista"
        ? `Hola ${firstName(c.name)}, ya llegó colección nueva a El Closet de Cata. ¿Te enviamos el catálogo con precios por mayor? 🤍`
        : `Hola ${firstName(c.name)}, te extrañamos en El Closet de Cata 🤍 Llegaron prendas nuevas que te van a encantar. ¿Te mando fotos?`,
    });
  });

  const auto = out.filter((r) => !d.dismissed.includes(r.key));

  const manual: ReminderItem[] = d.reminders.map((r) => {
    const c = r.customerId ? byId.get(r.customerId) : undefined;
    return {
      key: r.id, manualId: r.id, kind: r.kind, title: r.title, detail: c?.name ?? "Sin clienta asociada", message: r.message,
      phone: c?.phone, customerId: r.customerId, dueDate: r.dueDate, auto: false, done: r.done,
    };
  });

  return [...auto, ...manual].sort((a, b) => a.dueDate - b.dueDate);
}
