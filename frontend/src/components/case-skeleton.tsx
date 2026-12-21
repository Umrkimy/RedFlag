export function CaseSkeleton({ message, panels = 1 }: { message: string; panels?: number }) {
  return (
    <div role="status" className="grid gap-4 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      <span className="sr-only">{message}</span>
      {Array.from({ length: panels }, (_, index) => (
        <div key={index} aria-hidden="true" className="space-y-3 rounded-lg border border-line bg-paper p-4">
          <div className="h-5 w-2/5 rounded bg-soft motion-safe:animate-pulse" />
          <div className="h-10 w-full rounded bg-soft motion-safe:animate-pulse" />
          <div className="h-10 w-4/5 rounded bg-soft motion-safe:animate-pulse" />
          <div className="h-10 w-2/3 rounded bg-soft motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}
