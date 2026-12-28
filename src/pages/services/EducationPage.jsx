import { useCallback, useEffect, useState } from "react";
import { toggleSelectedId, toggleVisibleIds, visibleSelectionState } from "../../components/BulkDeleteBar.jsx";
import Pagination from "../../components/Pagination.jsx";
import ResourceSelect from "../../components/ResourceSelect.jsx";
import UserSelect from "../../components/UserSelect.jsx";
import { apiRequest } from "../../lib/api.js";
import EducationRequestsPanel from "./EducationRequestsPanel.jsx";
import TeacherControlPanel from "./TeacherControlPanel.jsx";
import { Btn, EducationShell, Empty, Notice, Pill, Sheet, Skeletons, delay, inputClass } from "./educationUi.jsx";

const emptyForm = {
  user_id: "",
  category_id: "",
  name: "",
  type: "",
  phone: "",
  email: "",
  district: "",
  upazila: "",
  address: "",
  levels: "",
  mediums: "",
  facilities: "",
  status: "active",
};

export default function EducationPage({ token }) {
  const [activeView, setActiveView] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    return ["institutes", "teachers", "requests"].includes(tab) ? tab : "teachers";
  });
  const [records, setRecords] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        search,
        page: String(page),
        per_page: String(perPage),
      });
      const data = await apiRequest(`/admin/resources/education?${params.toString()}`, { token });
      setRecords(data.data || []);
      setMeta(data.meta || null);
      setSelectedIds([]);
    } catch (err) {
      setError(err.message || "Unable to load education institutes.");
    } finally {
      setLoading(false);
    }
  }, [search, page, perPage, token]);

  const loadCategories = useCallback(async () => {
    try {
      const data = await apiRequest("/admin/resources/education-categories", { token });
      setCategories(data.data || []);
    } catch {
      setCategories([]);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setMode("create");
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (e) => {
    setMode("edit");
    setEditingId(e.id);
    setForm({
      user_id: e.user_id || "",
      category_id: e.category_id || "",
      name: e.name || "",
      type: e.type || "",
      phone: e.phone || "",
      email: e.email || "",
      district: e.district || "",
      upazila: e.upazila || "",
      address: e.address || "",
      levels: Array.isArray(e.levels) ? e.levels.join(", ") : e.levels || "",
      mediums: Array.isArray(e.mediums) ? e.mediums.join(", ") : e.mediums || "",
      facilities: Array.isArray(e.facilities) ? e.facilities.join(", ") : e.facilities || "",
      status: e.status || "active",
    });
    setModalOpen(true);
  };

  const saveInstitute = async () => {
    setError("");
    const payload = {
      user_id: form.user_id ? Number(form.user_id) : null,
      category_id: form.category_id ? Number(form.category_id) : null,
      name: form.name,
      type: form.type || null,
      phone: form.phone || null,
      email: form.email || null,
      district: form.district || null,
      upazila: form.upazila || null,
      address: form.address || null,
      levels: form.levels ? form.levels.split(",").map((s) => s.trim()).filter(Boolean) : [],
      mediums: form.mediums ? form.mediums.split(",").map((s) => s.trim()).filter(Boolean) : [],
      facilities: form.facilities ? form.facilities.split(",").map((s) => s.trim()).filter(Boolean) : [],
      status: form.status,
    };
    setSaving(true);
    try {
      if (mode === "create") {
        const data = await apiRequest("/admin/resources/education", {
          method: "POST",
          token,
          body: payload,
        });
        setRecords((prev) => [data.record, ...prev]);
      } else if (editingId) {
        const data = await apiRequest(`/admin/resources/education/${editingId}`, {
          method: "PUT",
          token,
          body: payload,
        });
        setRecords((prev) => prev.map((r) => (r.id === editingId ? data.record : r)));
      }
      setModalOpen(false);
    } catch (err) {
      setError(err.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const deleteInstitute = async (id) => {
    if (!window.confirm("Delete this institute? This action cannot be undone.")) return;
    setError("");
    try {
      await apiRequest(`/admin/resources/education/${id}`, { method: "DELETE", token });
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setSelectedIds((prev) => toggleSelectedId(prev, id, false));
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  };

  const bulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} selected records? This action cannot be undone.`)) return;
    setBulkDeleting(true);
    setError("");
    try {
      await Promise.all(ids.map((id) => apiRequest(`/admin/resources/education/${id}`, { method: "DELETE", token })));
      setRecords((prev) => prev.filter((record) => !selectedIds.includes(record.id)));
      setSelectedIds([]);
    } catch (err) {
      setError(err.message || "Bulk delete failed.");
    } finally {
      setBulkDeleting(false);
    }
  };

  const selectionState = visibleSelectionState(records, selectedIds);
  if (activeView === "requests") {
    return <EducationRequestsPanel token={token} onShowInstitutes={() => setActiveView("institutes")} onShowTeachers={() => setActiveView("teachers")} />;
  }
  if (activeView === "teachers") {
    return <TeacherControlPanel token={token} onShowInstitutes={() => setActiveView("institutes")} onShowRequests={() => setActiveView("requests")} />;
  }

  const categoryName = (id) => categories.find((c) => String(c.id) === String(id))?.name || id || "-";
  const toggle = (id) => (event) => {
    const checked = event.target.checked;
    setSelectedIds((prev) => toggleSelectedId(prev, id, checked));
  };
  const selectAll = (
    <input
      type="checkbox"
      className="h-5 w-5 accent-[#d51b31]"
      checked={selectionState.allVisibleSelected}
      ref={(input) => {
        if (input) input.indeterminate = selectionState.someVisibleSelected;
      }}
      onChange={(e) => setSelectedIds((prev) => toggleVisibleIds(prev, records, e.target.checked))}
      aria-label="Select all visible records"
    />
  );
  const field = (key, label, { wide, type = "text", hint } = {}) => (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm font-bold text-[#33415c]">{label}</span>
      <input type={type} className={`${inputClass} mt-1.5`} value={form[key]} placeholder={hint} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <EducationShell
      active="institutes"
      onNavigate={setActiveView}
      title="Education institutes"
      description={`Total: ${meta?.total || records.length}`}
      actions={<Btn tone="primary" className="w-full md:w-auto" onClick={openCreate}>Add Institute</Btn>}
    >
      {!modalOpen && <Notice>{error}</Notice>}
      <input
        type="search"
        placeholder="Search by name or district"
        aria-label="Search institutes"
        className={`${inputClass} md:max-w-md`}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />

      {selectedIds.length > 0 && (
        <div className="edu-rise sticky top-2 z-20 flex items-center gap-2 rounded-2xl bg-[#172033] p-2 pl-4 text-white shadow-xl">
          <span className="mr-auto text-sm font-bold">{selectedIds.length} selected</span>
          <Btn onClick={() => setSelectedIds([])}>Clear</Btn>
          <Btn tone="primary" busy={bulkDeleting} onClick={bulkDelete}>Delete</Btn>
        </div>
      )}

      {loading && !records.length && <Skeletons />}
      {!loading && !records.length && <Empty title="No institutes found." hint="Change the search or add a new institute." />}

      {records.length > 0 && (
        <>
          {/* Mobile cards */}
          <div className={`space-y-3 md:hidden ${loading ? "opacity-60" : ""}`}>
            <label className="flex min-h-[44px] items-center gap-3 text-sm font-bold text-[#53637a]">{selectAll} Select all</label>
            {records.map((e, i) => {
              const checked = selectedIds.includes(e.id);
              return (
                <article key={e.id} style={delay(i)} className={`edu-rise rounded-2xl border p-4 transition-colors ${checked ? "border-[#d51b31] bg-[#fff5f6]" : "border-[#e6eaf0] bg-white"}`}>
                  <label className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#d51b31]" checked={checked} onChange={toggle(e.id)} aria-label={`Select record ${e.id}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-black text-[#172033]">{e.name}</span>
                      <span className="block text-sm text-[#53637a]">{[categoryName(e.category_id), e.type].filter((v) => v && v !== "-").join(", ")}</span>
                      <span className="block text-xs text-[#64748b]">{e.district || "-"}, ID {e.id}</span>
                    </span>
                    <Pill value={e.status} />
                  </label>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {e.phone ? <a href={`tel:${e.phone}`} className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#fdecee] text-sm font-bold text-[#b31427]">Call</a> : <span />}
                    <Btn onClick={() => openEdit(e)}>Edit</Btn>
                    <Btn tone="danger" onClick={() => deleteInstitute(e.id)}>Delete</Btn>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className={`hidden overflow-x-auto rounded-2xl border border-[#e6eaf0] bg-white md:block ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="w-12 px-4 py-3">{selectAll}</th>
                  {["Institute", "Category", "Type", "Phone", "District", "Status"].map((label) => <th key={label} className="px-4 py-3 text-left font-bold">{label}</th>)}
                  <th />
                </tr>
              </thead>
              <tbody>
                {records.map((e, i) => (
                  <tr key={e.id} style={delay(i)} className={`edu-rise border-t border-[#eef1f6] transition-colors ${selectedIds.includes(e.id) ? "bg-[#fff5f6]" : "hover:bg-[#fafbfd]"}`}>
                    <td className="px-4 py-3 text-center"><input type="checkbox" className="h-5 w-5 accent-[#d51b31]" checked={selectedIds.includes(e.id)} onChange={toggle(e.id)} aria-label={`Select record ${e.id}`} /></td>
                    <td className="px-4 py-3"><p className="font-bold text-[#172033]">{e.name}</p><p className="text-xs text-[#8390a4]">ID {e.id}</p></td>
                    <td className="px-4 py-3">{categoryName(e.category_id)}</td>
                    <td className="px-4 py-3">{e.type || "-"}</td>
                    <td className="px-4 py-3">{e.phone || "-"}</td>
                    <td className="px-4 py-3">{e.district || "-"}</td>
                    <td className="px-4 py-3"><Pill value={e.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Btn onClick={() => openEdit(e)}>Edit</Btn>
                        <Btn tone="danger" onClick={() => deleteInstitute(e.id)}>Delete</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination
        meta={meta}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={(value) => {
          setPerPage(value);
          setPage(1);
        }}
      />

      {modalOpen && (
        <Sheet
          wide
          title={mode === "create" ? "Add Institute" : "Edit Institute"}
          onClose={() => setModalOpen(false)}
          footer={<>
            <Btn onClick={() => setModalOpen(false)}>Cancel</Btn>
            <Btn tone="primary" busy={saving} onClick={saveInstitute}>{mode === "create" ? "Add Institute" : "Save changes"}</Btn>
          </>}
        >
          <Notice>{error}</Notice>
          <div className="grid gap-4 sm:grid-cols-2">
            <UserSelect token={token} label="Institute owner" value={form.user_id} onChange={(userId) => setForm({ ...form, user_id: userId })} />
            <ResourceSelect token={token} resource="education-categories" label="Category" value={form.category_id} onChange={(categoryId) => setForm({ ...form, category_id: categoryId })} placeholder="Search category" />
            {field("name", "Institute Name", { wide: true })}
            {field("type", "Type")}
            {field("phone", "Phone", { type: "tel" })}
            {field("email", "Email", { type: "email", wide: true })}
            {field("district", "District")}
            {field("upazila", "Upazila")}
            {field("address", "Address", { wide: true })}
            {field("levels", "Levels", { wide: true, hint: "Separate with commas" })}
            {field("mediums", "Mediums", { wide: true, hint: "Separate with commas" })}
            {field("facilities", "Facilities", { wide: true, hint: "Separate with commas" })}
            <label className="block">
              <span className="text-sm font-bold text-[#33415c]">Status</span>
              <select className={`${inputClass} mt-1.5`} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
        </Sheet>
      )}
    </EducationShell>
  );
}
