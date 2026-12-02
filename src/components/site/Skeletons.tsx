export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid animate-pulse gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[16/10] w-full rounded bg-neutral-200" />
          <div className="mt-3 h-3 w-20 rounded bg-neutral-200" />
          <div className="mt-2 h-5 w-full rounded bg-neutral-200" />
          <div className="mt-1 h-5 w-2/3 rounded bg-neutral-200" />
        </div>
      ))}
    </div>
  );
}
