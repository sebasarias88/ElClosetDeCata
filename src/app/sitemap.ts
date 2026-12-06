import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/catalog";
import { seedProducts } from "@/lib/seed";

const BASE = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/tienda", "/mujer", "/hombre", "/mayoristas", "/politicas"].map((p) => ({ url: BASE + p }));
  const cats = CATEGORIES.flatMap((c) => c.genders.filter((g) => g !== "unisex").map((g) => ({ url: `${BASE}/${g}/${c.id}` })));
  const products = seedProducts(0).map((p) => ({ url: `${BASE}/producto/${p.slug}` }));
  return [...pages, ...cats, ...products];
}
