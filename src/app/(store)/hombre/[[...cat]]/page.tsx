import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopView } from "@/components/store/ShopView";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { CATEGORIES } from "@/lib/catalog";
import { ogBase } from "@/lib/site";

type Props = { params: Promise<{ cat?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cat } = await params;
  const c = cat?.[0] ? CATEGORIES.find((x) => x.id === cat[0]) : undefined;
  const path = c ? `/hombre/${c.id}` : "/hombre";
  const title = c ? `${c.name} · Hombre` : "Hombre";
  return { title, alternates: { canonical: path }, openGraph: { ...ogBase, title: `${title} · El Closet de Cata`, url: path } };
}

export function generateStaticParams() {
  return [{ cat: [] }, ...CATEGORIES.filter((c) => c.genders.includes("hombre")).map((c) => ({ cat: [c.id] }))];
}

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap grid grid-cols-2 gap-5 py-16 lg:grid-cols-4"><SkeletonCards n={8} /></div>}>
      <ShopView gender="hombre" />
    </Suspense>
  );
}
