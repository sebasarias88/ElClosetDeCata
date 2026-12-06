"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useState, useSyncExternalStore } from "react";
import { idbStorage } from "./idb-storage";
import { seedAll } from "./seed";
import { onlyDigits, uid } from "./format";
import type {
  CartLine,
  Channel,
  Coupon,
  Customer,
  CustomerSnapshot,
  DeliveryType,
  Expense,
  Layaway,
  LayawayPayment,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  Reminder,
  Settings,
  StockMove,
} from "./types";

/* ---------------------------------------------------------------
 * Data store (simulated backend).
 * Every action here maps 1:1 to a future Supabase call, so the UI
 * does not change when the real database is connected.
 * ------------------------------------------------------------- */

export interface NewOrderInput {
  customer: CustomerSnapshot;
  customerId?: string;
  items: OrderItem[];
  discount: number;
  shipping: number;
  coupon?: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  channel: Channel;
  delivery: DeliveryType;
  notes?: string;
  wholesale?: boolean;
}

interface DataState {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  layaways: Layaway[];
  expenses: Expense[];
  coupons: Coupon[];
  reminders: Reminder[];
  stockMoves: StockMove[];
  settings: Settings;
  dismissed: string[];
  seq: { order: number; layaway: number };

  upsertProduct: (p: Product) => void;
  deleteProduct: (id: string) => void;
  duplicateProduct: (id: string) => Product | undefined;
  setProductFlag: (id: string, flag: "featured" | "isNew" | "active", value: boolean) => void;
  adjustStock: (variantId: string, delta: number, reason: string) => void;

  createOrder: (input: NewOrderInput) => Order;
  updateOrder: (id: string, patch: Partial<Order>) => void;
  cancelOrder: (id: string) => void;

  upsertCustomer: (c: Customer) => void;
  deleteCustomer: (id: string) => void;
  findOrCreateCustomer: (snap: CustomerSnapshot, type?: Customer["type"]) => Customer;

  createLayaway: (customerId: string, items: OrderItem[], firstPayment: number, method: PaymentMethod, dueDate: number) => Layaway;
  addLayawayPayment: (id: string, amount: number, method: PaymentMethod) => { completed: boolean };
  cancelLayaway: (id: string) => void;

  addExpense: (e: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;

  upsertCoupon: (c: Coupon) => void;
  deleteCoupon: (id: string) => void;

  addReminder: (r: Omit<Reminder, "id" | "done">) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;
  dismissAuto: (key: string) => void;

  updateSettings: (s: Partial<Settings>) => void;
  resetDemo: () => void;
}

const stockPatch = (products: Product[], items: { variantId: string; qty: number }[], sign: 1 | -1) =>
  products.map((p) => {
    const touched = items.filter((i) => p.variants.some((v) => v.id === i.variantId));
    if (!touched.length) return p;
    return {
      ...p,
      variants: p.variants.map((v) => {
        const it = touched.find((i) => i.variantId === v.id);
        return it ? { ...v, stock: Math.max(0, v.stock + sign * it.qty) } : v;
      }),
    };
  });

const moves = (items: OrderItem[], sign: 1 | -1, reason: string): StockMove[] =>
  items.map((i) => ({ id: uid("m"), productId: i.productId, variantId: i.variantId, delta: sign * i.qty, reason, date: Date.now() }));

export const useData = create<DataState>()(
  persist(
    (set, get) => ({
      ...seedAll(),

      upsertProduct: (p) =>
        set((s) => {
          const i = s.products.findIndex((x) => x.id === p.id);
          const products = i >= 0 ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products];
          return { products };
        }),
      deleteProduct: (id) => set((s) => ({ products: s.products.filter((p) => p.id !== id) })),
      duplicateProduct: (id) => {
        const p = get().products.find((x) => x.id === id);
        if (!p) return;
        const nid = uid("p");
        const copy: Product = {
          ...structuredClone(p),
          id: nid,
          name: p.name + " (copia)",
          slug: p.slug + "-copia-" + nid.slice(-4),
          active: false,
          createdAt: Date.now(),
          variants: p.variants.map((v) => ({ ...v, id: v.id + "-" + nid.slice(-4), stock: 0 })),
        };
        set((s) => ({ products: [copy, ...s.products] }));
        return copy;
      },
      setProductFlag: (id, flag, value) => set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, [flag]: value } : p)) })),
      adjustStock: (variantId, delta, reason) =>
        set((s) => {
          const p = s.products.find((x) => x.variants.some((v) => v.id === variantId));
          if (!p || !delta) return {};
          return {
            products: s.products.map((x) =>
              x.id !== p.id ? x : { ...x, variants: x.variants.map((v) => (v.id === variantId ? { ...v, stock: Math.max(0, v.stock + delta) } : v)) },
            ),
            stockMoves: [{ id: uid("m"), productId: p.id, variantId, delta, reason, date: Date.now() }, ...s.stockMoves].slice(0, 300),
          };
        }),

      findOrCreateCustomer: (snap, type = "detal") => {
        const phone = onlyDigits(snap.phone).slice(-10);
        const existing = get().customers.find((c) => onlyDigits(c.phone).slice(-10) === phone && phone);
        if (existing) {
          const merged = { ...existing, name: snap.name || existing.name, doc: snap.doc || existing.doc, city: snap.city || existing.city, address: snap.address || existing.address, email: snap.email || existing.email };
          set((s) => ({ customers: s.customers.map((c) => (c.id === existing.id ? merged : c)) }));
          return merged;
        }
        const c: Customer = { id: uid("c"), name: snap.name, phone: snap.phone, doc: snap.doc, email: snap.email, city: snap.city, address: snap.address, type, createdAt: Date.now() };
        set((s) => ({ customers: [c, ...s.customers] }));
        return c;
      },

      createOrder: (input) => {
        const customer = input.customerId ? get().customers.find((c) => c.id === input.customerId)! : get().findOrCreateCustomer(input.customer);
        const number = get().seq.order + 1;
        const subtotal = input.items.reduce((a, i) => a + i.price * i.qty, 0);
        const order: Order = {
          id: "o" + number,
          number,
          createdAt: Date.now(),
          customerId: customer.id,
          customer: input.customer,
          items: input.items,
          subtotal,
          discount: input.discount,
          shipping: input.shipping,
          total: Math.max(0, subtotal - input.discount + input.shipping),
          coupon: input.coupon,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paid ? "pagado" : "pendiente",
          status: input.channel === "tienda" && input.paid ? "entregado" : "pendiente",
          channel: input.channel,
          delivery: input.delivery,
          notes: input.notes,
          wholesale: !!input.wholesale || customer.type === "mayorista",
        };
        set((s) => ({
          orders: [order, ...s.orders],
          seq: { ...s.seq, order: number },
          products: stockPatch(s.products, input.items, -1),
          stockMoves: [...moves(input.items, -1, `Pedido #${number}`), ...s.stockMoves].slice(0, 300),
          coupons: input.coupon ? s.coupons.map((c) => (c.code === input.coupon ? { ...c, uses: c.uses + 1 } : c)) : s.coupons,
        }));
        return order;
      },
      updateOrder: (id, patch) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
      cancelOrder: (id) =>
        set((s) => {
          const o = s.orders.find((x) => x.id === id);
          if (!o || o.status === "cancelado") return {};
          return {
            orders: s.orders.map((x) => (x.id === id ? { ...x, status: "cancelado" as const } : x)),
            products: stockPatch(s.products, o.items, 1),
            stockMoves: [...moves(o.items, 1, `Cancelación #${o.number}`), ...s.stockMoves].slice(0, 300),
          };
        }),

      upsertCustomer: (c) =>
        set((s) => ({ customers: s.customers.some((x) => x.id === c.id) ? s.customers.map((x) => (x.id === c.id ? c : x)) : [c, ...s.customers] })),
      deleteCustomer: (id) => set((s) => ({ customers: s.customers.filter((c) => c.id !== id) })),

      createLayaway: (customerId, items, firstPayment, method, dueDate) => {
        const number = get().seq.layaway + 1;
        const total = items.reduce((a, i) => a + i.price * i.qty, 0);
        const l: Layaway = {
          id: uid("l"),
          number,
          customerId,
          items,
          total,
          payments: firstPayment > 0 ? [{ id: uid("lp"), amount: firstPayment, date: Date.now(), method }] : [],
          createdAt: Date.now(),
          dueDate,
          status: "activo",
        };
        set((s) => ({
          layaways: [l, ...s.layaways],
          seq: { ...s.seq, layaway: number },
          products: stockPatch(s.products, items, -1),
          stockMoves: [...moves(items, -1, `Apartado #${number}`), ...s.stockMoves].slice(0, 300),
        }));
        return l;
      },
      addLayawayPayment: (id, amount, method) => {
        const l = get().layaways.find((x) => x.id === id);
        if (!l) return { completed: false };
        const payment: LayawayPayment = { id: uid("lp"), amount, date: Date.now(), method };
        const paid = l.payments.reduce((a, p) => a + p.amount, 0) + amount;
        const completed = paid >= l.total;
        let orderId: string | undefined;
        if (completed) {
          // Fully paid: becomes a delivered sale. Stock was already reserved when the layaway was created.
          const c = get().customers.find((x) => x.id === l.customerId);
          const number = get().seq.order + 1;
          orderId = "o" + number;
          const order: Order = {
            id: orderId, number, createdAt: Date.now(), customerId: l.customerId,
            customer: { name: c?.name ?? "Clienta", phone: c?.phone ?? "", doc: c?.doc ?? "", city: c?.city ?? "", address: c?.address ?? "" },
            items: l.items, subtotal: l.total, discount: 0, shipping: 0, total: l.total, paymentMethod: method,
            paymentStatus: "pagado", status: "entregado", channel: "tienda", delivery: "recoger", notes: `Apartado #${l.number} completado`, wholesale: false,
          };
          set((s) => ({ orders: [order, ...s.orders], seq: { ...s.seq, order: number } }));
        }
        set((s) => ({
          layaways: s.layaways.map((x) => (x.id === id ? { ...x, payments: [...x.payments, payment], status: completed ? "completado" : x.status, orderId: orderId ?? x.orderId } : x)),
        }));
        return { completed };
      },
      cancelLayaway: (id) =>
        set((s) => {
          const l = s.layaways.find((x) => x.id === id);
          if (!l || l.status !== "activo") return {};
          return {
            layaways: s.layaways.map((x) => (x.id === id ? { ...x, status: "cancelado" as const } : x)),
            products: stockPatch(s.products, l.items, 1),
            stockMoves: [...moves(l.items, 1, `Apartado #${l.number} cancelado`), ...s.stockMoves].slice(0, 300),
          };
        }),

      addExpense: (e) => set((s) => ({ expenses: [{ ...e, id: uid("e") }, ...s.expenses].sort((a, b) => b.date - a.date) })),
      deleteExpense: (id) => set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),

      upsertCoupon: (c) => set((s) => ({ coupons: s.coupons.some((x) => x.id === c.id) ? s.coupons.map((x) => (x.id === c.id ? c : x)) : [c, ...s.coupons] })),
      deleteCoupon: (id) => set((s) => ({ coupons: s.coupons.filter((c) => c.id !== id) })),

      addReminder: (r) => set((s) => ({ reminders: [{ ...r, id: uid("r"), done: false }, ...s.reminders] })),
      toggleReminder: (id) => set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)) })),
      deleteReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),
      dismissAuto: (key) => set((s) => ({ dismissed: [...s.dismissed, key] })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetDemo: () => set(() => ({ ...seedAll() })),
    }),
    {
      name: "cata-data-v1",
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({
        products: s.products,
        customers: s.customers,
        orders: s.orders,
        layaways: s.layaways,
        expenses: s.expenses,
        coupons: s.coupons,
        reminders: s.reminders,
        stockMoves: s.stockMoves,
        settings: s.settings,
        dismissed: s.dismissed,
        seq: s.seq,
      }),
    },
  ),
);

/* ---------------- cart + favorites (per visitor) ---------------- */

interface CartState {
  lines: CartLine[];
  favorites: string[];
  open: boolean;
  add: (productId: string, variantId: string, qty: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  toggleFav: (productId: string) => void;
  setOpen: (v: boolean) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      favorites: [],
      open: false,
      add: (productId, variantId, qty) =>
        set((s) => {
          const key = variantId;
          const ex = s.lines.find((l) => l.key === key);
          return { lines: ex ? s.lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) : [...s.lines, { key, productId, variantId, qty }] };
        }),
      setQty: (key, qty) => set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      toggleFav: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] })),
      setOpen: (open) => set({ open }),
    }),
    { name: "cata-cart-v1", storage: createJSONStorage(() => localStorage), partialize: (s) => ({ lines: s.lines, favorites: s.favorites }) },
  ),
);

/* ---------------- admin session (demo) ---------------- */

export const DEMO_PASSWORD = "cata2026";

interface SessionState {
  authed: boolean;
  login: (password: string) => boolean;
  logout: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      authed: false,
      login: (password) => {
        const ok = password.trim() === DEMO_PASSWORD;
        if (ok) set({ authed: true });
        return ok;
      },
      logout: () => set({ authed: false }),
    }),
    { name: "cata-admin-session", storage: createJSONStorage(() => sessionStorage) },
  ),
);

/* ---------------- hydration ---------------- */

const stores = [useData, useCart, useSession];
const allHydrated = () => stores.every((s) => s.persist.hasHydrated());
const subscribeHydration = (cb: () => void) => {
  const unsubs = stores.map((s) => s.persist.onFinishHydration(cb));
  return () => unsubs.forEach((u) => u());
};

/** True once the persisted data has been read from the browser. Until then, render skeletons. */
export function useHydrated() {
  return useSyncExternalStore(subscribeHydration, allHydrated, () => false);
}

/** A timestamp fixed for the life of the component (keeps renders pure). */
export function useNow() {
  const [now] = useState(() => Date.now());
  return now;
}
