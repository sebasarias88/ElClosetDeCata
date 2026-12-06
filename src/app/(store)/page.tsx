import type { Metadata } from "next";
import { HomeView } from "@/components/store/HomeView";
import { SITE_NAME, SITE_URL, ogBase } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { ...ogBase, title: "El Closet de Cata · Tu clóset moderno", url: "/" } };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image.jpg`,
  logo: `${SITE_URL}/images/brand/monogram.png`,
  telephone: "+57 310 736 6102",
  address: { "@type": "PostalAddress", addressLocality: "Armenia", addressRegion: "Quindío", addressCountry: "CO" },
  sameAs: ["https://www.instagram.com/elclosetdecata01/"],
  priceRange: "$$",
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomeView />
    </>
  );
}
