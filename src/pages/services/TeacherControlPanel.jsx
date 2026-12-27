import { useCallback, useEffect, useState } from "react";
import Button from "../../components/Button.jsx";
import Pagination from "../../components/Pagination.jsx";
import { apiRequest } from "../../lib/api.js";

export default function TeacherControlPanel({ token, onShowRequests, onShowInstitutes }) {
  const [phone, setPhone] = useState("");
  const [effectivePhone, setEffectivePhone] = useState("");
  const [teachers, setTeachers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    const data = await apiRequest("/admin/teacher-settings", { token });
    setPhone(data.teacher_contact_phone || "");
    setEffectivePhone(data.effective_contact_phone || "");
  }, [token]);

  const loadTeachers = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter) params.set("status", statusFilter);
    const data = await apiRequest(`/admin/teachers?${params}`, { token });
    setTeachers(data.data || []);
    setMeta({ total: data.total, current_page: data.current_page, last_page: data.last_page, per_page: data.per_page });
  }, [token, page, perPage, search, statusFilter]);

  useEffect(() => {
    loadSettings().catch((err) => setError(err.message || "Teacher contact settings could not be loaded."));
  }, [loadSettings]);

  useEffect(() => {
    setLoading(true);
    loadTeachers()
      .catch((err) => setError(err.message || "Teacher profiles could not be loaded."))
      .finally(() => setLoading(false));
  }, [loadTeachers]);

  const savePhone = async (event) => {
    event.preventDefault();
    const normalized = phone.trim();
    if (normalized && !/^\+?[0-9]{10,15}$/.test(normalized)) {
      setError("Enter a valid phone number using 10–15 digits, optionally starting with +.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest("/admin/teacher-settings", {
        method: "PUT", token, body: { teacher_contact_phone: normalized || null },
      });
      setPhone(data.teacher_contact_phone || "");
      setEffectivePhone(data.effective_contact_phone || "");
      setSuccess("Teacher and tuition request contact number updated.");
    } catch (err) {
      setError(err.message || "Contact number could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (teacher) => {
    const next = teacher.status === "active" ? "inactive" : "active";
    setUpdatingId(teacher.id);
    setError("");
    try {
      await apiRequest(`/admin/teachers/${teacher.id}/status`, {
        method: "PUT", token, body: { status: next },
      });
      await loadTeachers();
      setSuccess(next === "active" ? "Teacher profile is now live." : "Teacher profile has been paused.");
    } catch (err) {
      setError(err.message || "Teacher status could not be updated.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#d51b31]">Education management</p>
          <h2 className="mt-1 text-2xl font-black text-[#172033]">Teacher control</h2>
          <p className="mt-1 text-sm text-[#64748b]">Manage the contact number shown on all teacher profiles and tuition requests.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onShowRequests}>Requests</Button>
          <Button variant="ghost" onClick={onShowInstitutes}>Institutes</Button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{success}</div>}

      <form onSubmit={savePhone} className="rounded-2xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
          <div>
            <label htmlFor="teacher-contact-phone" className="text-sm font-extrabold text-[#172033]">Public contact number</label>
            <p className="mt-1 text-xs leading-5 text-[#64748b]">The same number appears on teacher profiles and teacher/student tuition requests. Submitted personal numbers remain visible to admins.</p>
            <input
              id="teacher-contact-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="01XXXXXXXXX"
              className="mt-3 w-full rounded-xl border border-[#dbe3ed] px-4 py-3 text-base font-semibold text-[#172033] outline-none focus:border-[#d51b31] focus:ring-2 focus:ring-red-100"
            />
          </div>
          <div className="rounded-xl bg-[#f6f8fb] px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">Currently shown in app</p>
            <p className="mt-1 text-lg font-black text-[#172033]">{effectivePhone || "Not configured"}</p>
            <p className="mt-1 text-xs text-[#64748b]">If left empty, the main support number is used.</p>
          </div>
        </div>
        <div className="mt-4 flex justify-end"><Button type="submit" disabled={saving || loading}>{saving ? "Saving..." : "Save contact number"}</Button></div>
      </form>

      <section className="rounded-2xl border border-[#e5eaf1] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#172033]">Teacher profiles</h3>
            <p className="text-xs text-[#64748b]">Review new applications, approve them, or pause a live profile.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
              aria-label="Filter teachers by status"
              className="rounded-xl border border-[#dbe3ed] bg-white px-3 py-2 text-sm outline-none focus:border-[#d51b31]"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending approval</option>
              <option value="active">Live</option>
              <option value="inactive">Paused</option>
            </select>
            <input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search name, title or phone"
              aria-label="Search teachers"
              className="min-w-0 flex-1 rounded-xl border border-[#dbe3ed] px-3 py-2 text-sm outline-none focus:border-[#d51b31] sm:w-72"
            />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {teachers.map((teacher) => (
            <div key={teacher.id} className="rounded-xl border border-[#ecf0f4] p-3">
              <div className="flex flex-wrap items-center gap-3">
                {teacher.image_url ? <img src={teacher.image_url} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-xl font-black text-red-700">{(teacher.name || "T").slice(0, 1)}</div>}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-[#172033]">{teacher.name || `Teacher #${teacher.id}`}</p>
                  <p className="truncate text-xs text-[#64748b]">{[teacher.category_name, teacher.title, teacher.district].filter(Boolean).join(" • ") || "No details"}</p>
                  <p className="text-xs text-[#64748b]">Submitted: {teacher.phone || "No number"}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${teacher.status === "active" ? "bg-green-50 text-green-700" : teacher.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{teacher.status === "active" ? "Live" : teacher.status === "pending" ? "Pending approval" : "Paused"}</span>
                <Button variant="ghost" onClick={() => setExpandedId(expandedId === teacher.id ? null : teacher.id)}>{expandedId === teacher.id ? "Hide details" : "Review details"}</Button>
                <Button variant="ghost" disabled={updatingId === teacher.id} onClick={() => toggleStatus(teacher)}>{updatingId === teacher.id ? "Updating..." : teacher.status === "active" ? "Pause" : teacher.status === "pending" ? "Approve & publish" : "Resume"}</Button>
              </div>
              {expandedId === teacher.id && (
                <div className="mt-4 grid gap-3 border-t border-[#ecf0f4] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["Phone", teacher.phone], ["Email", teacher.email],
                    ["Subjects", (teacher.subjects || []).join(", ")],
                    ["Class levels", (teacher.class_levels || []).join(", ")],
                    ["Medium", teacher.medium], ["Education", teacher.education],
                    ["Institute", teacher.institute],
                    ["Experience", teacher.experience_years == null ? null : `${teacher.experience_years} years`],
                    ["Location", [teacher.address, teacher.upazila, teacher.district].filter(Boolean).join(", ")],
                    ["Availability", teacher.availability], ["About", teacher.about],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs font-bold uppercase text-[#94a0ae]">{label}</p>
                      <p className="mt-1 whitespace-pre-wrap font-medium text-[#172033]">{value || "Not provided"}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {!teachers.length && <p className="py-8 text-center text-sm text-[#64748b]">{loading ? "Loading teachers..." : "No teachers found."}</p>}
        </div>
        {meta && <div className="mt-4"><Pagination meta={meta} page={page} perPage={perPage} onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} /></div>}
      </section>
    </div>
  );
}
