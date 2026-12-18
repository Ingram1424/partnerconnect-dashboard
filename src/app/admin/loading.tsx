export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-8 w-56 rounded-lg bg-slate-200" />
        <div className="h-9 w-40 rounded-lg bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-72 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="mx-auto mt-4 h-16 w-16 rounded-full bg-slate-200" />
            <div className="mx-auto mt-4 h-4 w-32 rounded bg-slate-200" />
            <div className="mx-auto mt-2 h-3 w-24 rounded bg-slate-100" />
            <div className="mt-8 h-16 rounded-xl bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
