import { Suspense } from "react";
import { AnnounceBar, Footer, Header, OfflineBanner, WhatsAppFloat } from "@/components/store/StoreChrome";
import { CartDrawer } from "@/components/store/CartDrawer";

function HeaderFallback() {
  return <div className="sticky top-0 z-40 h-[61px] border-b border-line bg-bg/90" />;
}

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OfflineBanner />
      <AnnounceBar />
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <CartDrawer />
      <Suspense fallback={null}>
        <WhatsAppFloat />
      </Suspense>
    </>
  );
}
