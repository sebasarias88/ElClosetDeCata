import type { Metadata } from "next";
import { LayawaysView } from "@/components/admin/LayawaysView";

export const metadata: Metadata = { title: "Apartados" };

export default function Page() {
  return <LayawaysView />;
}
