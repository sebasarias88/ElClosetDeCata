export function SkeletonCards({ n = 8 }: { n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="grid gap-3">
          <div className="sk aspect-[3/4.2] rounded-[14px]" />
          <div className="sk h-3.5 w-3/4 rounded-full" />
          <div className="sk h-3.5 w-1/3 rounded-full" />
        </div>
      ))}
    </>
  );
}

export function SkeletonRows({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-3 p-5">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="sk size-12 flex-none rounded-lg" />
          <div className="grid flex-1 gap-2"><div className="sk h-3.5 w-1/2 rounded-full" /><div className="sk h-3 w-1/3 rounded-full" /></div>
          <div className="sk h-3.5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`sk rounded-2xl ${className}`} />;
}
