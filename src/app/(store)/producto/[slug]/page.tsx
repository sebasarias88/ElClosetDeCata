import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductView } from "@/components/store/ProductView";
import { seedProducts } from "@/lib/seed";
import { ogBase } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return seedProducts(0).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = seedProducts(0).find((x) => x.slug === slug);
  if (!p) return { title: "Producto" };
  const price = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(p.price);
  const full = `${price} · ${p.description}`;
  const description = full.length > 160 ? full.slice(0, 157).replace(/\s+\S*$/, "") + "…" : full;
  const image = `/images/og/${p.slug}.jpg`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: { ...ogBase, title: `${p.name} · El Closet de Cata`, description, url: `/producto/${p.slug}`, images: [{ url: image, width: 1200, height: 630, alt: p.name }] },
    twitter: { card: "summary_large_image", title: p.name, description, images: [image] },
  };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-10"><div className="sk aspect-[3/4] max-w-xl rounded-2xl" /></div>}>
      <ProductView />
    </Suspense>
  );
}
