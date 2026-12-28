import { useCallback, useEffect, useState } from "react";
import Pagination from "../../components/Pagination.jsx";
import { apiRequest } from "../../lib/api.js";
import { connectAdminLive } from "../../lib/adminLive.js";
import { formatDateTime } from "../../lib/formatters.js";
import { Btn, EducationShell, Empty, Notice, Pill, Sheet, Skeletons, delay, inputClass } from "./educationUi.jsx";

const REQUEST_TYPES = {
  "teacher-requests": {
    label: "Teacher Requests",
    singular: "Teacher request",
    amountKey: "budget",
    amountLabel: "Budget",
  },
  "student-requests": {
    label: "Student Requests",
    singular: "Student request",
    amountKey: "fee",
    amountLabel: "Expected fee",
  },
};

function displayDate(value) {
  return formatDateTime(value);
}

function Detail({ label, value, wide = false }) {
  return (
    <div className={`rounded-xl bg-[#f6f8fb] px-3.5 py-3 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs text-[#8390a4]">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-semibold leading-6 text-[#172033]">{value || "-"}</dd>
    </div>
  );
}

export default function EducationRequestsPanel({ token, onShowInstitutes, onShowTeachers }) {
  const [resource, setResource] = useState("teacher-requests");
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState(null);
  const [counts, setCounts] = useState({ "teacher-requests": 0, "student-requests": 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  const loadCounts = useCallback(async () => {
    try {
      const [teacher, student] = await Promise.all(
        Object.keys(REQUEST_TYPES).map((key) =>
          apiRequest(`/admin/resources/${key}?per_page=1`, { token }),
        ),
      );
      setCounts({
        "teacher-requests": teacher.meta?.total || 0,
        "student-requests": student.meta?.total || 0,
      });
    } catch {
      // The request list remains usable when its optional counters fail.
    }
  }, [token]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage),
      });
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      const data = await apiRequest(`/admin/resources/${resource}?${params.toString()}`, { token });
      setRecords(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      setError(err.message || "Education requests could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, resource, search, status, token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  useEffect(
    () => connectAdminLive({
      token,
      onUpdate: ({ modules = [] }) => {
        if (!modules.includes("education")) return;
        load();
        loadCounts();
      },
    }),
    [load, loadCounts, token],
  );

  const changeResource = (next) => {
    setResource(next);
    setPage(1);
    setSelected(null);
  };

  const updateStatus = async (record, nextStatus) => {
    setSavingId(record.id);
    setError("");
    try {
      const data = await apiRequest(`/admin/resources/${resource}/${record.id}`, {
        method: "PUT",
        token,
        body: { status: nextStatus },
      });
      const updated = { ...record, ...data.record };
      setRecords((current) => current.map((item) => (item.id === record.id ? updated : item)));
      if (selected?.id === record.id) setSelected(updated);
    } catch (err) {
      setError(err.message || "Status could not be updated.");
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (record) => {
    if (!window.confirm(`Delete request #${record.id}?`)) return;
    setSavingId(record.id);
    try {
      await apiRequest(`/admin/resources/${resource}/${record.id}`, { method: "DELETE", token });
      setSelected(null);
      await Promise.all([load(), loadCounts()]);
    } catch (err) {
      setError(err.message || "Request could not be deleted.");
    } finally {
      setSavingId(null);
    }
  };

  const config = REQUEST_TYPES[resource];
  const amount = selected?.[config.amountKey];

  const place = (record) => [record.address, record.upazila, record.district].filter(Boolean).join(", ");

  return (
    <EducationShell
      active="requests"
      onNavigate={(key) => (key === "teachers" ? onShowTeachers() : onShowInstitutes())}
      title="Education request inbox"
      description="Review teacher and student requests submitted from the app."
    >
      <div className="grid grid-cols-2 gap-3 md:max-w-xl">
        {Object.entries(REQUEST_TYPES).map(([key, item]) => (
          <button key={key} type="button" aria-pressed={resource === key} onClick={() => changeResource(key)}
            className={`rounded-2xl border p-4 text-left transition duration-200 active:scale-[0.97] ${resource === key ? "border-[#d51b31] bg-[#d51b31] text-white shadow-lg shadow-red-900/15" : "border-[#e6eaf0] bg-white text-[#172033] hover:border-[#d51b31]/50"}`}>
            <span key={counts[key]} className="edu-rise block text-3xl font-black">{counts[key] || 0}</span>
            <span className="text-sm font-bold">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 md:flex-row">
        <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search title, phone, address or district" aria-label="Search requests" className={inputClass} />
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by status" className={`${inputClass} md:w-48`}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <Notice>{error}</Notice>
      {loading && !records.length && <Skeletons />}
      {!loading && !records.length && <Empty title="No requests found." hint="Try another search or status." />}

      {records.length > 0 && (
        <>
          {/* Mobile cards */}
          <div key={`m-${resource}`} className={`space-y-3 md:hidden ${loading ? "opacity-60" : ""}`}>
            {records.map((record, i) => {
              const phone = record.phone || record.user?.phone;
              return (
                <article key={record.id} style={delay(i)} className="edu-rise rounded-2xl border border-[#e6eaf0] bg-white p-4">
                  <button type="button" onClick={() => setSelected(record)} className="block w-full text-left">
                    <span className="flex items-center justify-between gap-2">
                      <Pill value={record.status} />
                      <span className="text-xs text-[#8390a4]">{displayDate(record.created_at)}</span>
                    </span>
                    <span className="mt-2 block break-words font-black text-[#172033]">#{record.id} {record.title}</span>
                    <span className="mt-1 block text-sm text-[#53637a]">{record.class_level || "Class not specified"}</span>
                    <span className="block text-xs text-[#64748b]">{place(record) || "-"}</span>
                  </button>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {phone ? <a href={`tel:${phone}`} className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#fdecee] text-sm font-bold text-[#b31427]">Call {record.user?.name || "App user"}</a> : <span className="self-center text-xs text-[#8390a4]">No phone</span>}
                    <Btn onClick={() => setSelected(record)}>View details</Btn>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop table */}
          <div key={`d-${resource}`} className={`hidden overflow-x-auto rounded-2xl border border-[#e6eaf0] bg-white md:block ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-[#f8fafc] text-[#64748b]">
                <tr>{["Request", "Contact", "Study details", "Location", "Status", ""].map((label) => <th key={label} className="px-4 py-3 text-left font-bold">{label}</th>)}</tr>
              </thead>
              <tbody>
                {records.map((record, i) => (
                  <tr key={record.id} style={delay(i)} className="edu-rise border-t border-[#eef1f6] align-top transition-colors hover:bg-[#fff7f8]">
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelected(record)} className="text-left font-bold text-[#172033] hover:text-[#b31427]">#{record.id} {record.title}</button>
                      <p className="mt-1 text-xs text-[#8390a4]">{displayDate(record.created_at)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#26344d]">{record.user?.name || "App user"}</p>
                      <p className="mt-1 text-xs text-[#64748b]">{record.phone || record.user?.phone || "-"}</p>
                    </td>
                    <td className="px-4 py-3 text-[#53637a]">
                      <p>{record.class_level || "Class not specified"}</p>
                      <p className="mt-1 text-xs">{[record.medium, record.mode].filter(Boolean).join(", ") || "-"}</p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3 text-[#53637a]">{place(record) || "-"}</td>
                    <td className="px-4 py-3"><Pill value={record.status} /></td>
                    <td className="px-4 py-3 text-right"><Btn onClick={() => setSelected(record)}>View details</Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination meta={meta} page={page} perPage={perPage} onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />

      {selected && (
        <Sheet
          title={selected.title || `${config.singular} details`}
          subtitle={<span className="flex flex-wrap items-center gap-2"><Pill value={selected.status} /> Request #{selected.id}, submitted {displayDate(selected.created_at)}</span>}
          onClose={() => setSelected(null)}
          footer={<>
            <Btn tone="danger" className="mr-auto" disabled={savingId === selected.id} onClick={() => remove(selected)}>Delete request</Btn>
            <Btn tone="primary" busy={savingId === selected.id} onClick={() => updateStatus(selected, selected.status === "closed" ? "open" : "closed")}>
              {savingId === selected.id ? "Saving..." : selected.status === "closed" ? "Reopen request" : "Mark as closed"}
            </Btn>
          </>}
        >
          <Notice>{error}</Notice>
          <dl className="grid gap-2 sm:grid-cols-2">
            <Detail label="Submitted by" value={selected.user?.name || `User #${selected.user_id}`} />
            <Detail label="Phone" value={selected.phone || selected.user?.phone} />
            <Detail label="Category" value={selected.category?.name || `Category #${selected.category_id || "-"}`} />
            <Detail label="Class / level" value={selected.class_level} />
            <Detail label="Medium" value={selected.medium} />
            <Detail label="Mode" value={selected.mode} />
            <Detail label="Days per week" value={selected.days_per_week} />
            <Detail label={config.amountLabel} value={amount == null ? "-" : `BDT ${Number(amount).toLocaleString("en-BD")}`} />
            <Detail label="Full address" value={place(selected)} wide />
            <Detail label="Notes" value={selected.notes} wide />
          </dl>
        </Sheet>
      )}
    </EducationShell>
  );
}
