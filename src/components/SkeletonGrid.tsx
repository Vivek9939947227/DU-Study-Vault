export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      role="status"
      aria-label="Loading study resources"
      data-testid="skeleton-grid"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="clay-panel rounded-3xl p-6 flex flex-col justify-between gap-5 min-h-[250px]"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="clay-skeleton h-6 w-20 rounded-full" />
              <div className="clay-skeleton h-6 w-14 rounded-full" />
              <div className="clay-skeleton h-6 w-16 rounded-full" />
            </div>
            <div className="clay-skeleton h-4 w-3/4 rounded-xl" />
            <div className="space-y-2">
              <div className="clay-skeleton h-5 w-full rounded-xl" />
              <div className="clay-skeleton h-5 w-4/5 rounded-xl" />
            </div>
          </div>

          <div className="space-y-3">
            <div className="clay-skeleton h-3.5 w-28 rounded-lg" />
            <div className="clay-skeleton h-11 w-full rounded-2xl" />
          </div>
        </div>
      ))}
      <span className="sr-only">Fetching study resources from DU Study Vault...</span>
    </div>
  );
}
