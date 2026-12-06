"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

export interface Option<T extends string = string> { value: T; label: string; hint?: string }

/** Custom dropdown (no native <select>), keyboard accessible. */
export function Select<T extends string>({ value, onChange, options, placeholder = "Selecciona", className = "", invalid = false, ariaLabel, searchable = false }: {
  value: T | "" | undefined; onChange: (v: T) => void; options: Option<T>[]; placeholder?: string; className?: string; invalid?: boolean; ariaLabel?: string; searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [q, setQ] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value);
  const shown = searchable && q ? options.filter((o) => (o.label + " " + (o.hint ?? "")).toLowerCase().includes(q.toLowerCase())) : options;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const toggle = () => {
    if (!open) { setActive(Math.max(0, shown.findIndex((o) => o.value === value))); setQ(""); }
    setOpen(!open);
  };
  const pick = (o: Option<T>) => { onChange(o.value); setOpen(false); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return toggle();
      setActive((a) => Math.min(shown.length - 1, Math.max(0, a + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={root} className={`relative ${className}`} onKeyDown={onKey}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={ariaLabel} onClick={toggle}
        className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border bg-paper px-4 text-left text-[15px] transition hover:border-ink ${invalid ? "border-warn" : "border-line"}`}>
        <span className={`truncate ${current ? "" : "text-muted"}`}>{current?.label ?? placeholder}</span>
        <Icon name="chevron" size={16} className={`flex-none transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pop absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl border border-line bg-paper p-1.5 shadow-[0_20px_48px_rgba(35,25,20,.16)]">
          {searchable && (
            <input autoFocus className="input mb-1.5 min-h-10" placeholder="Buscar…" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} />
          )}
          <ul id={listId} role="listbox" className="max-h-64 overflow-auto">
            {shown.length === 0 && <li className="px-3 py-2.5 text-sm text-muted">Sin resultados</li>}
            {shown.map((o, i) => (
              <li key={o.value} role="option" aria-selected={o.value === value}
                onMouseEnter={() => setActive(i)} onClick={() => pick(o)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[15px] ${i === active ? "bg-soft" : ""}`}>
                <span className="min-w-0"><span className="block truncate">{o.label}</span>{o.hint && <span className="block truncate text-xs text-muted">{o.hint}</span>}</span>
                {o.value === value && <Icon name="check" size={16} className="flex-none text-bronze" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
