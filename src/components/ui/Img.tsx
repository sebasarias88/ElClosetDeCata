"use client";

import { useState } from "react";

/** Image with a shimmer skeleton until it loads (works for local paths and data URLs). */
export function Img({ src, alt, className = "", imgClassName = "", priority = false, hoverZoom = false }: {
  src: string; alt: string; className?: string; imgClassName?: string; priority?: boolean; hoverZoom?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  // "absolute" from the caller must not be overridden by our default "relative".
  const pos = /(^|\s)(absolute|fixed)(\s|$)/.test(className) ? "" : "relative";
  return (
    <div className={`${pos} overflow-hidden ${loaded ? "bg-soft" : "sk"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        ref={(el) => { if (el?.complete && el.naturalWidth && !loaded) setLoaded(true); }}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        data-loaded={loaded}
        className={`img-fade absolute inset-0 h-full w-full object-cover ${hoverZoom ? "group-hover:scale-105" : ""} ${imgClassName}`}
      />
    </div>
  );
}
