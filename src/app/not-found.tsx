import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-content-center justify-items-center gap-4 px-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/monogram.png" alt="" className="w-16" />
      <h1 className="text-[44px]">Esta página no existe</h1>
      <p className="text-muted">Puede que el enlace haya cambiado.</p>
      <Link href="/" className="btn">Volver a la tienda</Link>
    </div>
  );
}
