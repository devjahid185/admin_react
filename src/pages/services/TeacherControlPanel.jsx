import { useCallback, useEffect, useState } from "react";
import Pagination from "../../components/Pagination.jsx";
import { apiRequest } from "../../lib/api.js";
import { Avatar, Btn, EducationShell, Empty, Notice, Pill, Skeletons, delay, inputClass } from "./educationUi.jsx";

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

  const statusLabel = (status) => (status === "active" ? "Live" : status === "pending" ? "Pending approval" : "Paused");
  const actionLabel = (teacher) => (teacher.status === "active" ? "Pause" : teacher.status === "pending" ? "Approve & publish" : "Resume");
  const filters = [["", "All"], ["pending", "Pending"], ["active", "Live"], ["inactive", "Paused"]];
  const detailRows = (teacher) => [
    ["Phone", teacher.phone], ["Email", teacher.email],
    ["Subjects", (teacher.subjects || []).join(", ")],
    ["Class levels", (teacher.class_levels || []).join(", ")],
    ["Medium", teacher.medium], ["Education", teacher.education],
    ["Institute", teacher.institute],
    ["Experience", teacher.experience_years == null ? null : `${teacher.experience_years} years`],
    ["Location", [teacher.address, teacher.upazila, teacher.district].filter(Boolean).join(", ")],
    ["Availability", teacher.availability], ["About", teacher.about],
  ];

  return (
    <EducationShell
      active="teachers"
      onNavigate={(key) => (key === "requests" ? onShowRequests() : onShowInstitutes())}
      title="Teacher control"
      description="Manage the contact number shown on all teacher profiles and tuition requests."
    >
      <Notice>{error}</Notice>
      <Notice tone="success">{success}</Notice>

      <form onSubmit={savePhone} className="edu-rise grid gap-4 overflow-hidden rounded-3xl bg-[#d51b31] p-5 text-white md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center md:p-6">
        <div>
          <p className="text-sm font-semibold text-red-100">Currently shown in app</p>
          <p key={effectivePhone} className="edu-rise mt-1 break-all text-3xl font-black">{effectivePhone || "Not configured"}</p>
          <p className="mt-1 text-xs text-red-100">If left empty, the main support number is used.</p>
        </div>
        <div>
          <label htmlFor="teacher-contact-phone" className="text-sm font-bold">Public contact number</label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input id="teacher-contact-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01XXXXXXXXX" className={inputClass} />
            <Btn type="submit" busy={saving} disabled={loading} className="shrink-0 !text-[#b31427]">{saving ? "Saving..." : "Save contact number"}</Btn>
          </div>
          <p className="mt-2 text-xs leading-5 text-red-100">The same number appears on teacher profiles and teacher/student tuition requests. Submitted personal numbers remain visible to admins.</p>
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <h3 className="text-lg font-black text-[#172033]">Teacher profiles {meta ? `(${meta.total})` : ""}</h3>
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0" role="group" aria-label="Filter teachers by status">
              {filters.map(([value, label]) => (
                <Btn key={value} aria-pressed={statusFilter === value} tone={statusFilter === value ? "primary" : "soft"} className="shrink-0" onClick={() => { setStatusFilter(value); setPage(1); }}>{label}</Btn>
              ))}
            </div>
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, title or phone" aria-label="Search teachers" className={`${inputClass} md:w-72`} />
          </div>
        </div>

        {loading && !teachers.length && <Skeletons />}
        {!loading && !teachers.length && <Empty title="No teachers found." hint="Try another search or status filter." />}

        <div className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {teachers.map((teacher, i) => {
            const open = expandedId === teacher.id;
            const name = teacher.name || `Teacher #${teacher.id}`;
            return (
              <article key={teacher.id} style={delay(i)} className={`edu-rise rounded-2xl border bg-white p-4 transition-shadow ${open ? "border-[#d51b31]/40 shadow-lg shadow-red-900/5" : "border-[#e6eaf0] hover:shadow-md"}`}>
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar src={teacher.image_url} name={teacher.name} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-black text-[#172033]">{name}</p>
                      <p className="text-xs text-[#64748b] md:truncate">{[teacher.category_name, teacher.title, teacher.district].filter(Boolean).join(", ") || "No details"}</p>
                      <p className="text-xs text-[#64748b]">Submitted: {teacher.phone || "No number"}</p>
                    </div>
                  </div>
                  <div className="self-start md:self-center"><Pill value={teacher.status} label={statusLabel(teacher.status)} /></div>
                  <div className="grid grid-cols-2 gap-2 md:flex">
                    <Btn aria-expanded={open} onClick={() => setExpandedId(open ? null : teacher.id)}>{open ? "Hide details" : "Review details"}</Btn>
                    <Btn tone={teacher.status === "active" ? "danger" : "primary"} busy={updatingId === teacher.id} onClick={() => toggleStatus(teacher)}>{updatingId === teacher.id ? "Updating..." : actionLabel(teacher)}</Btn>
                  </div>
                </div>
                <div className="edu-collapse" data-open={open}>
                  <div>
                    <dl className="mt-4 grid gap-2 border-t border-[#eef1f6] pt-4 sm:grid-cols-2 xl:grid-cols-3">
                      {detailRows(teacher).map(([label, value]) => (
                        <div key={label} className="rounded-xl bg-[#f6f8fb] px-3 py-2.5">
                          <dt className="text-xs text-[#8390a4]">{label}</dt>
                          <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-semibold text-[#172033]">{value || "Not provided"}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {meta && <Pagination meta={meta} page={page} perPage={perPage} onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />}
      </section>
    </EducationShell>
  );
}