import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel El Closet de Cata" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-bg"><div className="sk size-16 rounded-full" /></div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
