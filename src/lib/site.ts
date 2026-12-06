// Public base URL used for canonical links, sitemap and social previews.
// Set NEXT_PUBLIC_SITE_URL when the custom domain is ready (e.g. https://elclosetdecata.com).
const fromVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || fromVercel || "https://elclosetdecata.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "El Closet de Cata";

export const DEFAULT_OG_IMAGE = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "El Closet de Cata · Moda femenina y masculina con envíos a toda Colombia" };

// Child segments that set `openGraph` replace the parent's object entirely,
// so they spread this base to keep the brand image, locale and site name.
export const ogBase = { siteName: SITE_NAME, locale: "es_CO", type: "website" as const, images: [DEFAULT_OG_IMAGE] };
