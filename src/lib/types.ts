export type Gender = "mujer" | "hombre" | "unisex";

export interface Category {
  id: string;
  name: string;
  genders: Gender[];
  image?: string;
}

export interface ProductImage {
  src: string;
  sm?: string;
}

export interface ProductColor {
  name: string;
  hex: string;
  images: ProductImage[];
}

export interface Variant {
  id: string;
  color: string;
  size: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  gender: Gender;
  category: string;
  description: string;
  cost: number;
  price: number;
  compareAt: number;
  wholesalePrice: number;
  sizes: string[];
  colors: ProductColor[];
  variants: Variant[];
  featured: boolean;
  isNew: boolean;
  active: boolean;
  createdAt: number;
}

export type OrderStatus = "pendiente" | "confirmado" | "enviado" | "entregado" | "cancelado";
export type PaymentStatus = "pendiente" | "pagado";
export type Channel = "web" | "tienda" | "whatsapp" | "instagram";
export type PaymentMethod = "Efectivo" | "Transferencia" | "Sistecrédito" | "Tarjeta de crédito";
export type DeliveryType = "envio" | "recoger";

export interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  price: number;
  cost: number;
  image?: string;
}

export interface CustomerSnapshot {
  name: string;
  phone: string;
  doc: string;
  city: string;
  address: string;
  email?: string;
}

export interface Order {
  id: string;
  number: number;
  createdAt: number;
  customerId: string;
  customer: CustomerSnapshot;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  channel: Channel;
  delivery: DeliveryType;
  trackingCode?: string;
  notes?: string;
  wholesale: boolean;
}

export type CustomerType = "detal" | "mayorista";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  doc: string;
  email?: string;
  city: string;
  address: string;
  birthday?: string; // MM-DD or YYYY-MM-DD
  type: CustomerType;
  notes?: string;
  createdAt: number;
}

export interface LayawayPayment {
  id: string;
  amount: number;
  date: number;
  method: PaymentMethod;
}

export type LayawayStatus = "activo" | "completado" | "cancelado";

export interface Layaway {
  id: string;
  number: number;
  customerId: string;
  items: OrderItem[];
  total: number;
  payments: LayawayPayment[];
  createdAt: number;
  dueDate: number;
  status: LayawayStatus;
  orderId?: string;
}

export const EXPENSE_CATEGORIES = ["Arriendo", "Nómina", "Servicios", "Publicidad", "Envíos", "Empaques", "Otros"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface Expense {
  id: string;
  date: number;
  category: ExpenseCategory;
  description: string;
  amount: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minPurchase: number;
  expiresAt?: number;
  maxUses?: number;
  uses: number;
  active: boolean;
}

export type ReminderKind =
  | "cumpleanos"
  | "saldo-apartado"
  | "pago-pendiente"
  | "envio-pendiente"
  | "inactiva"
  | "mayorista"
  | "manual";

export interface Reminder {
  id: string;
  kind: ReminderKind;
  customerId?: string;
  title: string;
  message: string;
  dueDate: number;
  done: boolean;
}

export interface StockMove {
  id: string;
  productId: string;
  variantId: string;
  delta: number;
  reason: string;
  date: number;
}

export interface Settings {
  whatsapp: string;
  instagram: string;
  address: string;
  city: string;
  hours: string;
  shippingCost: number;
  freeShippingFrom: number;
  lowStock: number;
  announce: string[];
}

export interface CartLine {
  key: string;
  productId: string;
  variantId: string;
  qty: number;
}
