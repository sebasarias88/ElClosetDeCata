import type { Metadata } from "next";
import { WholesaleView } from "@/components/store/ExtraViews";

export const metadata: Metadata = { title: "Venta por mayor", description: "Precios especiales por mayor para boutiques y revendedoras.", alternates: { canonical: "/mayoristas" } };

export default function Page() {
  return <WholesaleView />;
}
