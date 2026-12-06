import type { Category, Gender, PaymentMethod } from "./types";

export const CATEGORIES: Category[] = [
  { id: "vestidos", name: "Vestidos", genders: ["mujer"], image: "/images/products/noir-1-sm.webp" },
  { id: "sets", name: "Sets", genders: ["mujer"], image: "/images/products/body-1-sm.webp" },
  { id: "blusas", name: "Blusas y bodys", genders: ["mujer"], image: "/images/products/body-2-sm.webp" },
  { id: "pantalones", name: "Pantalones", genders: ["mujer", "hombre"], image: "/images/products/palazzo-1-sm.webp" },
  { id: "denim", name: "Denim", genders: ["mujer", "hombre"], image: "/images/products/cat-denim.webp" },
  { id: "botas", name: "Botas", genders: ["mujer"], image: "/images/products/cat-boots.webp" },
  { id: "carteras", name: "Carteras", genders: ["mujer"] },
  { id: "camisas", name: "Camisas", genders: ["hombre"], image: "/images/products/men-shirt-sand-sm.webp" },
  { id: "camisetas", name: "Camisetas y polos", genders: ["hombre"], image: "/images/products/men-polo-olive-sm.webp" },
  { id: "chaquetas", name: "Chaquetas", genders: ["hombre"], image: "/images/products/men-jacket-charcoal-sm.webp" },
  { id: "bermudas", name: "Bermudas", genders: ["hombre"], image: "/images/products/men-bermuda-stone-sm.webp" },
  { id: "cuidado", name: "Capilar y corporal", genders: ["unisex"], image: "/images/products/care-kit-sm.webp" },
];

export const GENDERS: { id: Gender; name: string }[] = [
  { id: "mujer", name: "Mujer" },
  { id: "hombre", name: "Hombre" },
  { id: "unisex", name: "Unisex" },
];

export const PAYMENT_METHODS: PaymentMethod[] = ["Efectivo", "Transferencia", "Sistecrédito", "Tarjeta de crédito"];

export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "Única", "6", "8", "10", "12", "14", "28", "30", "32", "34", "36", "35", "37", "38", "39", "40"];

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

export const categoriesFor = (gender?: Gender | "todos") =>
  CATEGORIES.filter((c) => !gender || gender === "todos" || c.genders.includes(gender) || c.genders.includes("unisex"));
