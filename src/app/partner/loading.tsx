export default function PartnerLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 py-8 animate-pulse">
      <div className="mx-auto h-10 w-80 rounded-xl bg-slate-200" />
      <div className="mx-auto h-72 max-w-md rounded-3xl bg-white border border-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200" />
        ))}
      </div>
    </div>
  );
}
