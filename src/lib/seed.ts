import { DAY, startOfDay } from "./format";
import type {
  Coupon,
  Customer,
  Expense,
  Layaway,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductColor,
  Reminder,
  Settings,
  Channel,
} from "./types";

/** Deterministic random so the demo looks the same every time it is reset. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const img = (name: string, single = false) => ({
  src: `/images/products/${name}.webp`,
  sm: single ? `/images/products/${name}.webp` : `/images/products/${name}-sm.webp`,
});

type Def = Omit<Product, "variants" | "createdAt" | "id" | "active"> & { stockBase?: number };

const DEFS: Def[] = [
  {
    slug: "vestido-aurora", name: "Vestido Aurora", gender: "mujer", category: "vestidos", cost: 78000, price: 169900, compareAt: 0, wholesalePrice: 125000,
    description: "Vestido largo en tela licrada de caída suave, con espalda descubierta y fruncido en la cintura que estiliza la silueta. Horma perfecta para eventos de día y de noche.",
    sizes: ["S", "M", "L"], featured: true, isNew: true,
    colors: [
      { name: "Menta", hex: "#BFE3DA", images: [img("aurora-mint-2"), img("aurora-mint-1")] },
      { name: "Blanco", hex: "#F7F6F2", images: [img("aurora-white-2"), img("aurora-white-1")] },
    ],
  },
  {
    slug: "vestido-noir-brillo", name: "Vestido Noir Brillo", gender: "mujer", category: "vestidos", cost: 62000, price: 139900, compareAt: 159900, wholesalePrice: 99000,
    description: "Mini vestido halter en tejido con destello, escote profundo y drapeado frontal recogido con herraje dorado. Caída asimétrica que se mueve contigo.",
    sizes: ["S", "M", "L"], featured: true, isNew: false,
    colors: [{ name: "Negro", hex: "#151212", images: [img("noir-1"), img("noir-2"), img("detail-noir", true)] }],
  },
  {
    slug: "body-valentina", name: "Body Valentina", gender: "mujer", category: "blusas", cost: 32000, price: 79900, compareAt: 0, wholesalePrice: 56000,
    description: "Body de cuello drapeado con tiras ajustables y herrajes dorados. Se ajusta al cuerpo sin marcar y combina con denim, sastre o falda.",
    sizes: ["S", "M", "L"], featured: true, isNew: true,
    colors: [{ name: "Negro", hex: "#151212", images: [img("body-1"), img("body-2")] }],
  },
  {
    slug: "short-mom-jean", name: "Short Mom Jean", gender: "mujer", category: "denim", cost: 38000, price: 89900, compareAt: 0, wholesalePrice: 65000,
    description: "Short de tiro alto en denim rígido lavado claro, con bota doblada y bolsillos clásicos. El básico que levanta cualquier outfit.",
    sizes: ["6", "8", "10", "12"], featured: false, isNew: false,
    colors: [{ name: "Azul claro", hex: "#A9C1DA", images: [img("cat-denim", true), img("body-2")] }],
  },
  {
    slug: "botas-slouch-cana-alta", name: "Botas Slouch Caña Alta", gender: "mujer", category: "botas", cost: 92000, price: 189900, compareAt: 0, wholesalePrice: 145000,
    description: "Botas de caña alta con efecto recogido, punta fina y tacón cómodo. Acabado en cuero sintético de brillo suave.",
    sizes: ["35", "36", "37", "38", "39"], featured: true, isNew: true,
    colors: [{ name: "Negro", hex: "#151212", images: [img("cat-boots", true), img("body-1")] }],
  },
  {
    slug: "pantalon-palazzo-marfil", name: "Pantalón Palazzo Marfil", gender: "mujer", category: "pantalones", cost: 48000, price: 119900, compareAt: 0, wholesalePrice: 85000,
    description: "Pantalón de bota ancha y tiro alto con pinzas y pretina limpia. Tela fluida que alarga la figura; ideal con básicos de color.",
    sizes: ["6", "8", "10", "12"], featured: true, isNew: false,
    colors: [{ name: "Marfil", hex: "#F3EEE3", images: [img("palazzo-1")] }],
  },
  {
    slug: "set-valentina-denim", name: "Set Valentina + Denim", gender: "mujer", category: "sets", cost: 70000, price: 159900, compareAt: 169900, wholesalePrice: 118000,
    description: "El total look de la colección: Body Valentina negro con Short Mom Jean. Precio especial llevando las dos piezas.",
    sizes: ["S", "M", "L"], featured: false, isNew: false,
    colors: [{ name: "Negro / Azul", hex: "#151212", images: [img("body-1"), img("body-2"), img("cat-denim", true)] }],
  },
  {
    slug: "camiseta-basica-limon", name: "Camiseta Básica Limón", gender: "mujer", category: "blusas", cost: 18000, price: 49900, compareAt: 0, wholesalePrice: 34000,
    description: "Camiseta de algodón stretch, manga corta y ajuste ceñido. Un toque de color suave para tus looks neutros.",
    sizes: ["S", "M", "L"], featured: false, isNew: false, stockBase: 0,
    colors: [{ name: "Limón", hex: "#F3E7A6", images: [img("palazzo-1")] }],
  },
  // ---- Hombre (fotos provisionales) ----
  {
    slug: "camisa-lino-arena", name: "Camisa Lino Arena", gender: "hombre", category: "camisas", cost: 52000, price: 129900, compareAt: 0, wholesalePrice: 92000,
    description: "Camisa en lino de manga larga, cuello italiano y corte regular. Fresca y elegante para clima cálido.",
    sizes: ["S", "M", "L", "XL"], featured: true, isNew: true,
    colors: [
      { name: "Arena", hex: "#D8CBB8", images: [img("men-shirt-sand")] },
      { name: "Marfil", hex: "#ECE6DC", images: [img("men-tee-ivory")] },
    ],
  },
  {
    slug: "polo-pique-oliva", name: "Polo Piqué Oliva", gender: "hombre", category: "camisetas", cost: 34000, price: 89900, compareAt: 0, wholesalePrice: 62000,
    description: "Polo en algodón piqué con cuello tejido y botones al tono. El básico elevado de todos los días.",
    sizes: ["S", "M", "L", "XL"], featured: true, isNew: false,
    colors: [{ name: "Oliva", hex: "#78765C", images: [img("men-polo-olive")] }],
  },
  {
    slug: "jean-slim-indigo", name: "Jean Slim Índigo", gender: "hombre", category: "denim", cost: 58000, price: 139900, compareAt: 159900, wholesalePrice: 99000,
    description: "Jean slim en denim con elastano, tiro medio y lavado índigo profundo. Cómodo y con muy buena horma.",
    sizes: ["28", "30", "32", "34", "36"], featured: false, isNew: false,
    colors: [{ name: "Índigo", hex: "#3A4862", images: [img("men-jean-indigo")] }],
  },
  {
    slug: "pantalon-chino-camel", name: "Pantalón Chino Camel", gender: "hombre", category: "pantalones", cost: 50000, price: 119900, compareAt: 0, wholesalePrice: 86000,
    description: "Chino de algodón stretch, bota recta y pretina con presilla. Funciona igual con camisa que con camiseta.",
    sizes: ["30", "32", "34", "36"], featured: true, isNew: true,
    colors: [{ name: "Camel", hex: "#BE986E", images: [img("men-chino-camel")] }],
  },
  {
    slug: "chaqueta-bomber-grafito", name: "Chaqueta Bomber Grafito", gender: "hombre", category: "chaquetas", cost: 98000, price: 219900, compareAt: 0, wholesalePrice: 165000,
    description: "Bomber liviana con puños en rib, cremallera metálica y bolsillos laterales. Para noches frescas.",
    sizes: ["M", "L", "XL"], featured: true, isNew: true,
    colors: [{ name: "Grafito", hex: "#3C3A38", images: [img("men-jacket-charcoal")] }],
  },
  {
    slug: "camiseta-oversize-marfil", name: "Camiseta Oversize Marfil", gender: "hombre", category: "camisetas", cost: 24000, price: 64900, compareAt: 0, wholesalePrice: 45000,
    description: "Camiseta oversize en algodón pesado, cuello redondo con rib y hombro caído.",
    sizes: ["S", "M", "L", "XL"], featured: false, isNew: false,
    colors: [{ name: "Marfil", hex: "#ECE6DC", images: [img("men-tee-ivory")] }],
  },
  {
    slug: "bermuda-lino-piedra", name: "Bermuda Lino Piedra", gender: "hombre", category: "bermudas", cost: 36000, price: 89900, compareAt: 99900, wholesalePrice: 64000,
    description: "Bermuda en mezcla de lino con cintura ajustable y bolsillos sesgados.",
    sizes: ["30", "32", "34", "36"], featured: false, isNew: false,
    colors: [{ name: "Piedra", hex: "#B0AAA0", images: [img("men-bermuda-stone")] }],
  },
  {
    slug: "sobrecamisa-espresso", name: "Sobrecamisa Espresso", gender: "hombre", category: "chaquetas", cost: 64000, price: 149900, compareAt: 0, wholesalePrice: 108000,
    description: "Sobrecamisa en gabardina suave con bolsillos de parche. Úsala abierta sobre camiseta o cerrada como camisa.",
    sizes: ["M", "L", "XL"], featured: false, isNew: true,
    colors: [{ name: "Espresso", hex: "#5C4232", images: [img("men-overshirt-espresso")] }],
  },
  // ---- Capilar y corporal ----
  {
    slug: "kit-capilar-reparador", name: "Kit Capilar Reparador", gender: "unisex", category: "cuidado", cost: 42000, price: 99900, compareAt: 0, wholesalePrice: 72000,
    description: "Shampoo, acondicionador y mascarilla de reparación profunda para cabello maltratado por calor y químicos.",
    sizes: ["Única"], featured: false, isNew: false,
    colors: [{ name: "Kit", hex: "#E8DED2", images: [img("care-kit")] }],
  },
  {
    slug: "crema-corporal-vainilla", name: "Crema Corporal Vainilla", gender: "unisex", category: "cuidado", cost: 16000, price: 42900, compareAt: 0, wholesalePrice: 30000,
    description: "Crema hidratante de absorción rápida con aroma a vainilla y karité. 300 ml.",
    sizes: ["Única"], featured: false, isNew: true,
    colors: [{ name: "Vainilla", hex: "#DECEC4", images: [img("care-body")] }],
  },
];

export function seedProducts(now = Date.now()): Product[] {
  const r = rng(7);
  return DEFS.map((d, i) => {
    const { stockBase, ...rest } = d;
    const variants = d.colors.flatMap((c: ProductColor) =>
      d.sizes.map((s) => ({
        id: `${d.slug}__${c.name}__${s}`.toLowerCase().replace(/[^a-z0-9_]+/g, "-"),
        color: c.name,
        size: s,
        stock: stockBase === 0 ? 0 : Math.max(0, Math.round(r() * 7) - (r() < 0.15 ? 7 : 0)),
      })),
    );
    return { ...rest, id: "p" + (i + 1), variants, active: true, createdAt: now - (DEFS.length - i) * DAY * 3 };
  });
}

export function seedCustomers(now = Date.now()): Customer[] {
  const soon = (days: number) => {
    const d = new Date(now + days * DAY);
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const list: Omit<Customer, "id" | "createdAt">[] = [
    { name: "Valentina Ríos", phone: "3157654321", doc: "1097123456", city: "Armenia", address: "Calle 21 # 14-30", type: "detal", birthday: soon(0), email: "valen.rios@correo.com" },
    { name: "Laura Gómez", phone: "3001234567", doc: "1094234567", city: "Pereira", address: "Cra 8 # 20-15", type: "detal", birthday: soon(4) },
    { name: "Daniela Correa", phone: "3204567890", doc: "1094345678", city: "Armenia", address: "Av. Bolívar # 3N-40", type: "detal", birthday: "03-14" },
    { name: "Mariana Ospina", phone: "3112223344", doc: "1094456789", city: "Manizales", address: "Calle 65 # 23-10", type: "detal", birthday: "08-22" },
    { name: "Carolina Henao", phone: "3145556677", doc: "1094567890", city: "Calarcá", address: "Cra 25 # 38-12", type: "detal" },
    { name: "Sofía Marín", phone: "3018889900", doc: "1094678901", city: "Armenia", address: "Calle 50 # 18-22", type: "detal", birthday: "11-02" },
    { name: "Juliana Cardona", phone: "3176667788", doc: "1094789012", city: "Cali", address: "Cra 100 # 11-60", type: "detal" },
    { name: "Andrés Restrepo", phone: "3109998877", doc: "1094890123", city: "Armenia", address: "Calle 10N # 14-05", type: "detal", birthday: soon(6) },
    { name: "Santiago Arango", phone: "3125554433", doc: "1094901234", city: "Medellín", address: "Cra 43A # 1-50", type: "detal" },
    { name: "Natalia Buitrago", phone: "3163332211", doc: "1095012345", city: "Bogotá", address: "Calle 93 # 14-20", type: "detal", birthday: "06-30" },
    { name: "Paola Zuluaga", phone: "3187771122", doc: "1095123456", city: "Armenia", address: "Barrio La Castellana", type: "detal" },
    { name: "Boutique Luna — Ana Patiño", phone: "3134445566", doc: "901234567", city: "Pereira", address: "C.C. Unicentro local 120", type: "mayorista", notes: "Compra cada 15 días, prefiere vestidos y sets." },
    { name: "Tienda Aura — Diana Castaño", phone: "3198887766", doc: "901345678", city: "Montenegro", address: "Calle 15 # 5-20", type: "mayorista", notes: "Paga por transferencia, pide catálogo por WhatsApp." },
    { name: "Mónica Salazar (catálogo)", phone: "3051112233", doc: "1095234567", city: "La Tebaida", address: "Cra 7 # 9-14", type: "mayorista" },
  ];
  return list.map((c, i) => ({ ...c, id: "c" + (i + 1), createdAt: now - (90 - i * 3) * DAY }));
}

export function seedOrders(products: Product[], customers: Customer[], now = Date.now()) {
  const r = rng(42);
  const orders: Order[] = [];
  const methods: PaymentMethod[] = ["Efectivo", "Transferencia", "Sistecrédito", "Tarjeta de crédito"];
  const channels: Channel[] = ["web", "tienda", "whatsapp", "instagram", "tienda", "web"];
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  let number = 1000;
  for (let k = 0; k < 96; k++) {
    // more orders recently
    const daysAgo = Math.floor(Math.pow(r(), 1.4) * 70);
    const created = startOfDay(now - daysAgo * DAY) + Math.floor((9 + r() * 10) * 3_600_000);
    if (created > now) continue;
    const cust = customers[Math.floor(Math.pow(r(), 1.2) * customers.length)];
    const wholesale = cust.type === "mayorista";
    const n = wholesale ? 2 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2);
    const items: OrderItem[] = [];
    for (let j = 0; j < n; j++) {
      const p = pick(products);
      const v = pick(p.variants);
      const qty = wholesale ? 2 + Math.floor(r() * 4) : 1;
      if (items.some((x) => x.variantId === v.id)) continue;
      items.push({ productId: p.id, variantId: v.id, name: p.name, color: v.color, size: v.size, qty, price: wholesale ? p.wholesalePrice : p.price, cost: p.cost, image: p.colors.find((c) => c.name === v.color)?.images[0]?.sm });
    }
    const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
    const channel = wholesale ? pick(["whatsapp", "tienda"] as Channel[]) : pick(channels);
    const delivery = channel === "tienda" ? "recoger" : r() < 0.75 ? "envio" : "recoger";
    const shipping = delivery === "envio" && subtotal < 300000 ? 15000 : 0;
    const discount = !wholesale && r() < 0.18 ? Math.round(subtotal * 0.1) : 0;
    let status: OrderStatus = "entregado";
    if (daysAgo === 0) status = pick(["pendiente", "pendiente", "confirmado"] as OrderStatus[]);
    else if (daysAgo <= 2) status = pick(["confirmado", "enviado", "pendiente"] as OrderStatus[]);
    else if (daysAgo <= 5) status = pick(["enviado", "entregado"] as OrderStatus[]);
    if (r() < 0.05) status = "cancelado";
    const paid = status !== "pendiente" && status !== "cancelado" ? true : r() < 0.2;
    number += 1;
    orders.push({
      id: "o" + number, number, createdAt: created, customerId: cust.id,
      customer: { name: cust.name, phone: cust.phone, doc: cust.doc, city: cust.city, address: cust.address },
      items, subtotal, discount, shipping, total: subtotal - discount + shipping,
      coupon: discount ? "BIENVENIDA10" : undefined, paymentMethod: pick(methods), paymentStatus: paid ? "pagado" : "pendiente",
      status, channel, delivery, wholesale,
      trackingCode: status === "enviado" || (status === "entregado" && delivery === "envio") ? "SRV" + Math.floor(100000 + r() * 899999) : undefined,
    });
  }
  orders.sort((a, b) => b.createdAt - a.createdAt);
  // renumber chronologically
  [...orders].reverse().forEach((o, i) => { o.number = 1001 + i; o.id = "o" + o.number; });
  return orders;
}

export function seedLayaways(products: Product[], now = Date.now()): Layaway[] {
  const it = (slug: string, color: string, size: string): OrderItem => {
    const p = products.find((x) => x.slug === slug)!;
    const v = p.variants.find((x) => x.color === color && x.size === size) ?? p.variants[0];
    return { productId: p.id, variantId: v.id, name: p.name, color: v.color, size: v.size, qty: 1, price: p.price, cost: p.cost, image: p.colors.find((c) => c.name === v.color)?.images[0]?.sm };
  };
  return [
    { id: "l1", number: 201, customerId: "c3", items: [it("vestido-aurora", "Menta", "M"), it("botas-slouch-cana-alta", "Negro", "37")], total: 359800,
      payments: [{ id: "lp1", amount: 100000, date: now - 18 * DAY, method: "Efectivo" }, { id: "lp2", amount: 80000, date: now - 6 * DAY, method: "Transferencia" }],
      createdAt: now - 18 * DAY, dueDate: now + 2 * DAY, status: "activo" },
    { id: "l2", number: 202, customerId: "c5", items: [it("vestido-noir-brillo", "Negro", "S")], total: 139900,
      payments: [{ id: "lp3", amount: 50000, date: now - 25 * DAY, method: "Efectivo" }],
      createdAt: now - 25 * DAY, dueDate: now - 3 * DAY, status: "activo" },
    { id: "l3", number: 203, customerId: "c9", items: [it("chaqueta-bomber-grafito", "Grafito", "L")], total: 219900,
      payments: [{ id: "lp4", amount: 60000, date: now - 4 * DAY, method: "Transferencia" }],
      createdAt: now - 4 * DAY, dueDate: now + 26 * DAY, status: "activo" },
  ];
}

export function seedExpenses(now = Date.now()): Expense[] {
  const out: Expense[] = [];
  const d = new Date(now);
  for (let m = 0; m < 3; m++) {
    const base = new Date(d.getFullYear(), d.getMonth() - m, 1).getTime();
    const add = (day: number, category: Expense["category"], description: string, amount: number) => {
      const t = base + (day - 1) * DAY + 10 * 3_600_000;
      if (t <= now) out.push({ id: `e${m}-${out.length}`, date: t, category, description, amount });
    };
    add(1, "Arriendo", "Arriendo local", 1_200_000);
    add(5, "Servicios", "Energía, agua e internet", 240_000);
    add(15, "Nómina", "Asesora de ventas (quincena)", 650_000);
    add(28, "Nómina", "Asesora de ventas (quincena)", 650_000);
    add(8, "Publicidad", "Pauta Instagram y fotos", 300_000);
    add(12, "Empaques", "Bolsas y papel seda", 120_000);
    add(20, "Envíos", "Guías Servientrega", 150_000);
  }
  return out.sort((a, b) => b.date - a.date);
}

export function seedCoupons(now = Date.now()): Coupon[] {
  const end = new Date(now);
  const endOfMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0, 23, 59).getTime();
  return [
    { id: "cp1", code: "BIENVENIDA10", type: "percent", value: 10, minPurchase: 0, uses: 9, active: true },
    { id: "cp2", code: "NAVIDAD20", type: "percent", value: 20, minPurchase: 250000, expiresAt: endOfMonth, maxUses: 50, uses: 4, active: true },
    { id: "cp4", code: "CUMPLE15", type: "percent", value: 15, minPurchase: 0, uses: 3, active: true },
    { id: "cp3", code: "CATA15MIL", type: "fixed", value: 15000, minPurchase: 120000, uses: 2, active: false },
  ];
}

export function seedReminders(now = Date.now()): Reminder[] {
  return [
    { id: "r1", kind: "manual", customerId: "c12", title: "Enviar catálogo de diciembre a Boutique Luna", message: "Hola Ana, ya llegó la colección de diciembre. Te comparto el catálogo con precios por mayor 🤍", dueDate: startOfDay(now) + 15 * 3_600_000, done: false },
    { id: "r2", kind: "manual", customerId: "c4", title: "Avisar a Mariana cuando llegue la talla S del Aurora", message: "Hola Mariana, ya tenemos de nuevo el Vestido Aurora en talla S. ¿Te lo apartamos?", dueDate: now + 2 * DAY, done: false },
  ];
}

export const seedSettings = (): Settings => ({
  whatsapp: "573107366102",
  instagram: "elclosetdecata01",
  address: "Dirección por confirmar",
  city: "Armenia, Quindío",
  hours: "Lunes a sábado · 9:00 a. m. a 7:00 p. m.",
  shippingCost: 15000,
  freeShippingFrom: 300000,
  lowStock: 2,
  announce: ["Envíos nacionales asegurados", "Paga con Sistecrédito, tarjeta o transferencia", "Venta al por mayor por WhatsApp"],
});

export function seedAll(now = Date.now()) {
  const products = seedProducts(now);
  const customers = seedCustomers(now);
  const orders = seedOrders(products, customers, now);
  return {
    products,
    customers,
    orders,
    layaways: seedLayaways(products, now),
    expenses: seedExpenses(now),
    coupons: seedCoupons(now),
    reminders: seedReminders(now),
    settings: seedSettings(),
    stockMoves: [],
    dismissed: [] as string[],
    seq: { order: Math.max(1000, ...orders.map((o) => o.number)), layaway: 203 },
  };
}
