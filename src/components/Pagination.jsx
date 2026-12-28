export default function Pagination({
  meta,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  showTotal = true,
}) {
  if (!meta) return null;
  const total = meta.total ?? 0;
  const currentPage = meta.current_page ?? page ?? 1;
  const lastPage = meta.last_page ?? 1;
  const safeLastPage = lastPage < 1 ? 1 : lastPage;
  const canPrev = currentPage > 1;
  const canNext = currentPage < safeLastPage;
  const options = [10, 20, 50, 100];

  const buttonClass =
    "ui-btn rounded-[12px] border border-[#e7e9ee] bg-white px-3.5 py-1.5 text-sm font-medium text-[#2b3140] hover:border-[#ee0012]/40 hover:bg-[#fff1f2] hover:text-[#ee0012] disabled:opacity-40 disabled:hover:border-[#e7e9ee] disabled:hover:bg-white disabled:hover:text-[#2b3140]";

  return (
    <div className="flex flex-col gap-3 rounded-[16px] border border-[#e7e9ee] bg-white px-4 py-3 text-xs font-medium text-[#667085] md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2">
        <button className={buttonClass} onClick={() => canPrev && onPageChange?.(currentPage - 1)} disabled={!canPrev}>
          Prev
        </button>
        <span className="rounded-[12px] bg-[#f6f7f9] px-3 py-1.5">
          Page {currentPage} of {safeLastPage}
        </span>
        <button className={buttonClass} onClick={() => canNext && onPageChange?.(currentPage + 1)} disabled={!canNext}>
          Next
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span>Rows</span>
          <select
            className="rounded-[12px] border border-[#e7e9ee] px-2 py-1.5 text-sm"
            value={perPage}
            onChange={(e) => onPerPageChange?.(Number(e.target.value))}
          >
            {options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        {showTotal && <span className="rounded-[12px] bg-[#fff1f2] px-3 py-1.5 font-medium text-[#ee0012]">Total: {total}</span>}
      </div>
    </div>
  );
}
