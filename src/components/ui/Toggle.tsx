"use client";

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-[26px] w-[46px] flex-none rounded-full transition-colors ${on ? "bg-bronze" : "bg-line"}`}>
      <span className={`absolute left-[3px] top-[3px] size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
    </button>
  );
}
