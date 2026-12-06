import type { Metadata } from "next";
import { FinanceView } from "@/components/admin/FinanceView";

export const metadata: Metadata = { title: "Ganancias y gastos" };

export default function Page() {
  return <FinanceView />;
}
