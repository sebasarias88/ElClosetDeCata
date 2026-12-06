import type { Metadata } from "next";
import { CouponsView } from "@/components/admin/CouponsSettingsView";

export const metadata: Metadata = { title: "Cupones" };

export default function Page() {
  return <CouponsView />;
}
