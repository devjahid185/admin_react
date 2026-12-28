export default function StatusBadge({ value }) {
  const map = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    reviewed: "bg-blue-50 text-blue-700 border-blue-200",
    reviewing: "bg-blue-50 text-blue-700 border-blue-200",
    open: "bg-amber-50 text-amber-700 border-amber-200",
    closed: "bg-[#f1f5f9] text-[#475569] border-[#d8dee8]",
    resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blocked: "bg-rose-50 text-rose-700 border-rose-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  const cls = map[value] || "bg-[#f7f8fa] text-[#53637a] border-[#e7e9ee]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {value || "-"}
    </span>
  );
}
