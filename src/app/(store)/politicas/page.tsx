import type { Metadata } from "next";
import { PoliciesView } from "@/components/store/ExtraViews";

export const metadata: Metadata = { title: "Políticas de envíos, cambios y datos" };

export default function Page() {
  return <PoliciesView />;
}
