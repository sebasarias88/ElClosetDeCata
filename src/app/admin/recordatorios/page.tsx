import type { Metadata } from "next";
import { RemindersView } from "@/components/admin/RemindersView";

export const metadata: Metadata = { title: "Recordatorios" };

export default function Page() {
  return <RemindersView />;
}
