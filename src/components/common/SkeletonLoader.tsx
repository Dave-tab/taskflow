export function ListCardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-stone-200 bg-white p-5 space-y-4 animate-pulse"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="h-5 w-2/3 rounded bg-stone-200" />
            <div className="h-7 w-7 rounded bg-stone-100" />
          </div>
          <div className="h-4 w-1/2 rounded bg-stone-100" />
        </div>
      ))}
    </div>
  );
}

export function TaskRowSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-center gap-3.5 px-4 py-3.5 animate-pulse">
          <div className="h-5 w-5 rounded bg-stone-200 shrink-0" />
          <div className="h-4 flex-1 rounded bg-stone-100" />
          <div className="h-7 w-14 rounded bg-stone-100 shrink-0" />
        </div>
      ))}
    </div>
  );
}
