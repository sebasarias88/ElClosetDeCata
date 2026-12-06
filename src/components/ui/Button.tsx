"use client";

import type { ButtonHTMLAttributes } from "react";

type Variant = "solid" | "ghost" | "bronze" | "light";

export function Button({ loading = false, variant = "solid", size, className = "", children, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: Variant; size?: "sm" }) {
  const v = variant === "ghost" ? "btn-ghost" : variant === "bronze" ? "btn-bronze" : variant === "light" ? "btn-light" : "";
  return (
    <button {...rest} disabled={disabled || loading} data-loading={loading} aria-busy={loading} className={`btn ${v} ${size === "sm" ? "btn-sm" : ""} ${className}`}>
      {children}
    </button>
  );
}

/** Runs an async action keeping a minimum visible loading time, so taps always get feedback. */
export async function withMinDelay<T>(fn: () => T | Promise<T>, ms = 600): Promise<T> {
  const [r] = await Promise.all([Promise.resolve().then(fn), new Promise((res) => setTimeout(res, ms))]);
  return r;
}
