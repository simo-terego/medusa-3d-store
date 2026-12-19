export default function Loading() {
  return (
    <div className="content-container py-12" aria-busy="true">
      <div className="cj-skeleton mb-8 h-10 w-64" />
      <div className="grid grid-cols-2 gap-4 small:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="cj-skeleton aspect-[4/5] w-full" />
            <div className="cj-skeleton h-4 w-3/4" />
            <div className="cj-skeleton h-4 w-1/3" />
            <div className="cj-skeleton h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
