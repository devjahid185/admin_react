import { useEffect, useMemo, useState } from "react";
import Button from "../components/Button.jsx";
import Input from "../components/Input.jsx";
import { apiRequest } from "../lib/api.js";
import { bdDateTimeInputToIso, formatDateTime, toBdDateTimeInput } from "../lib/formatters.js";

const ACTION_LABELS = {
  view: "View",
  create: "Create",
  update: "Update",
  delete: "Delete",
};

const emptyForm = {
  name: "",
  email: "",
  password: "",
  is_super: false,
  is_active: true,
  permissions: {},
  role_key: "custom",
  data_scopes: { areas: [], restaurant_ids: [], tour_partner_ids: [] },
  access_expires_at: "",
};

function toggleValue(values = [], value) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function normalizePermissions(value = {}) {
  return Object.fromEntries(
    Object.entries(value || {}).map(([slug, actions]) => [slug, Array.isArray(actions) ? actions : []])
  );
}

function prettyJson(value) {
  if (!value) return "—";
  try { return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value, null, 2); }
  catch (_) { return String(value); }
}

function hasAction(permissions, slug, action) {
  return (permissions?.[slug] || []).includes(action);
}

function setAction(permissions, slug, action, checked) {
  const current = new Set(permissions?.[slug] || []);
  if (checked) current.add(action);
  else current.delete(action);
  const next = { ...permissions, [slug]: Array.from(current) };
  if (!next[slug].length) delete next[slug];
  return next;
}

export default function StaffManagementPage({ token, onUnauthorized }) {
  const [staff, setStaff] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [roleTemplates, setRoleTemplates] = useState({});
  const [scopeOptions, setScopeOptions] = useState({ areas: [], restaurants: [], tour_partners: [] });
  const [tab, setTab] = useState("staff");
  const [auditRows, setAuditRows] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [sessionStaff, setSessionStaff] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const groupedCatalog = useMemo(() => {
    const map = new Map();
    catalog.forEach((item) => {
      const group = item.group_name || "General";
      if (!map.has(group)) map.set(group, []);
      map.get(group).push(item);
    });
    return Array.from(map.entries());
  }, [catalog]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/admin/admins", { token });
      setStaff(data.admins || []);
      setCatalog(data.permission_catalog || []);
      setRoleTemplates(data.role_templates || {});
      setScopeOptions(data.scope_options || { areas: [], restaurants: [], tour_partners: [] });
    } catch (err) {
      const msg = err.message || "Unable to load staff.";
      setError(msg);
      if (/unauthorized|forbidden/i.test(msg)) onUnauthorized?.();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const openCreate = () => {
    setMode("create");
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (admin) => {
    setMode("edit");
    setEditingId(admin.id);
    setForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      is_super: Boolean(admin.is_super),
      is_active: admin.is_active !== false,
      permissions: normalizePermissions(admin.permissions),
      role_key: admin.role_key || "custom",
      data_scopes: {
        areas: admin.data_scopes?.areas || [],
        restaurant_ids: admin.data_scopes?.restaurant_ids || [],
        tour_partner_ids: admin.data_scopes?.tour_partner_ids || [],
      },
      access_expires_at: toBdDateTimeInput(admin.access_expires_at),
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        is_super: form.is_super,
        is_active: form.is_active,
        permissions: form.is_super ? {} : normalizePermissions(form.permissions),
        role_key: form.is_super ? null : form.role_key,
        data_scopes: form.is_super ? {} : form.data_scopes,
        access_expires_at: bdDateTimeInputToIso(form.access_expires_at),
      };
      if (form.password) payload.password = form.password;
      const path = mode === "create" ? "/admin/admins" : `/admin/admins/${editingId}`;
      const method = mode === "create" ? "POST" : "PUT";
      const data = await apiRequest(path, { method, token, body: payload });
      setStaff((prev) => mode === "create"
        ? [data.admin, ...prev]
        : prev.map((item) => (item.id === editingId ? data.admin : item)));
      setModalOpen(false);
    } catch (err) {
      setError(err.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (admin) => {
    if (!window.confirm(`Delete staff account ${admin.name}?`)) return;
    setError("");
    try {
      await apiRequest(`/admin/admins/${admin.id}`, { method: "DELETE", token });
      setStaff((prev) => prev.filter((item) => item.id !== admin.id));
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  };

  const selectGroup = (items, checked) => {
    const next = { ...form.permissions };
    items.forEach((item) => {
      next[item.slug] = checked ? item.actions : [];
      if (!next[item.slug].length) delete next[item.slug];
    });
    setForm({ ...form, permissions: next, role_key: "custom" });
  };

  const selectRole = (roleKey) => {
    const permissions = roleKey === "custom" ? form.permissions : roleTemplates[roleKey]?.permissions || {};
    setForm({ ...form, role_key: roleKey, permissions: normalizePermissions(permissions), is_super: false });
  };

  const updateScope = (key, value) => {
    setForm((current) => ({ ...current, data_scopes: {
      ...current.data_scopes,
      [key]: toggleValue(current.data_scopes[key], value),
    } }));
  };

  const openSessions = async (admin) => {
    setError("");
    try {
      const data = await apiRequest(`/admin/admins/${admin.id}/sessions`, { token });
      setSessions(data.sessions || []);
      setSessionStaff(admin);
    } catch (err) { setError(err.message || "Sessions could not be loaded."); }
  };

  const revokeSession = async (sessionId) => {
    try {
      await apiRequest(`/admin/admins/${sessionStaff.id}/sessions/${sessionId}`, { method: "DELETE", token });
      setSessions((current) => current.filter((item) => item.id !== sessionId));
    } catch (err) { setError(err.message || "Session could not be revoked."); }
  };

  const openAudit = async () => {
    setTab("audit");
    setError("");
    try {
      const data = await apiRequest("/admin/admins/audit", { token });
      setAuditRows(data.data || []);
    } catch (err) { setError(err.message || "Audit history could not be loaded."); }
  };

  const openApprovals = async () => {
    setTab("approvals");
    setError("");
    try {
      const data = await apiRequest("/admin/admins/approvals", { token });
      setApprovals(data.data || []);
    } catch (err) { setError(err.message || "Approval requests could not be loaded."); }
  };

  const reviewApproval = async (item, decision) => {
    if (!window.confirm(`${decision === "approved" ? "Approve" : "Reject"} ${item.action} request #${item.id}?`)) return;
    setError("");
    try {
      await apiRequest(`/admin/admins/approvals/${item.id}/review`, { method: "POST", token, body: { decision } });
      await openApprovals();
    } catch (err) { setError(err.message || "Review failed."); }
  };

  const selectTourOperator = () => {
    setForm((current) => ({
      ...current,
      is_super: false,
      permissions: {
        tours: ["view", "create", "update", "delete"],
        profile: ["view", "update"],
      },
      role_key: "tour_operator",
    }));
  };

  return (
    <div className="space-y-5">
      {error && <div className="rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}

      <section className="rounded-[18px] border border-[#dfe6ef] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#ee0012]">Access control</p>
            <h2 className="mt-1 text-xl font-black text-[#101827]">Staff / User Management</h2>
            <p className="mt-1 text-sm text-[#64748b]">Create staff accounts and decide exactly which admin pages and actions they can use.</p>
          </div>
          <Button onClick={openCreate}>Add Staff</Button>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button variant={tab === "staff" ? "primary" : "ghost"} onClick={() => setTab("staff")}>Staff accounts</Button>
        <Button variant={tab === "audit" ? "primary" : "ghost"} onClick={openAudit}>Audit history</Button>
        <Button variant={tab === "approvals" ? "primary" : "ghost"} onClick={openApprovals}>Approvals</Button>
      </div>

      {tab === "staff" ? <div className="overflow-x-auto rounded-[18px] border border-[#dfe6ef] bg-white shadow-sm">
        <table className="min-w-[760px] w-full text-sm">
          <thead className="bg-[#f8fafc] text-xs font-black uppercase tracking-[0.12em] text-[#64748b]">
            <tr>
              <th className="px-4 py-3 text-left">Staff</th>
              <th className="px-4 py-3 text-left">Access Type</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Last Login</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((admin) => {
              const permissionCount = Object.values(admin.permissions || {}).reduce((sum, actions) => sum + (actions?.length || 0), 0);
              return (
                <tr key={admin.id} className="border-t border-[#edf1f6]">
                  <td className="px-4 py-4">
                    <p className="font-black text-[#101827]">{admin.name}</p>
                    <p className="text-xs font-semibold text-[#64748b]">{admin.email}</p>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${admin.is_super ? "bg-red-50 text-[#ee0012]" : "bg-[#f1f5f9] text-[#24324a]"}`}>
                      {admin.is_super ? "Full Admin" : `${roleTemplates[admin.role_key]?.label || "Custom"} · ${permissionCount} permissions`}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${admin.is_active !== false ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {admin.is_active !== false ? "Active" : "Inactive"}
                    </span>
                    {admin.access_expires_at && <p className="mt-2 text-xs text-slate-500">Until {formatDateTime(admin.access_expires_at)}</p>}
                  </td>
                  <td className="px-4 py-4 text-[#64748b]">{formatDateTime(admin.last_login_at)}</td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" onClick={() => openEdit(admin)}>Edit</Button>
                      <Button variant="ghost" onClick={() => openSessions(admin)}>Sessions</Button>
                      <Button variant="ghost" onClick={() => remove(admin)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!staff.length && (
              <tr>
                <td className="px-4 py-8 text-center text-[#64748b]" colSpan={5}>
                  {loading ? "Loading staff..." : "No staff account found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div> : tab === "audit" ? <div className="overflow-x-auto rounded-[18px] border border-[#dfe6ef] bg-white shadow-sm">
        <table className="min-w-[760px] w-full text-left text-sm">
          <thead className="bg-[#f8fafc] text-xs font-bold uppercase text-[#64748b]"><tr>
            <th className="px-4 py-3">When</th><th className="px-4 py-3">Action</th>
            <th className="px-4 py-3">Actor</th><th className="px-4 py-3">Staff / target</th><th className="px-4 py-3">Changes</th>
          </tr></thead>
          <tbody>{auditRows.map((row) => <tr key={row.id} className="border-t border-[#edf1f6] align-top">
            <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(row.created_at)}</td>
            <td className="px-4 py-3 font-bold">{row.event}</td>
            <td className="px-4 py-3">{row.actor_name || (row.actor_admin_id ? `#${row.actor_admin_id}` : "System")}</td>
            <td className="px-4 py-3">{row.subject_name || (row.target_id ? `${row.target_type || "Staff"} #${row.target_id}` : "—")}</td>
            <td className="px-4 py-3"><details><summary className="cursor-pointer font-bold text-[#ee0012]">Details</summary>
              <pre className="mt-2 max-w-lg whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs">Before: {prettyJson(row.before_state)}{"\n"}After: {prettyJson(row.after_state)}</pre>
            </details></td>
          </tr>)}</tbody>
        </table>
        {!auditRows.length && <p className="p-6 text-sm text-slate-500">No audit events yet.</p>}
      </div> : <div className="space-y-3">
        {approvals.map((item) => <div key={item.id} className="rounded-2xl border border-[#dfe6ef] bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-sm font-black text-[#101827]">{item.action} · #{item.target_id}</p>
              <p className="mt-1 text-xs text-slate-500">Requested by {item.requester_name || `Staff #${item.requested_by}`} · {formatDateTime(item.created_at)}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${item.status === "pending" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{item.status}</span>
          </div>
          <div className="mt-3 grid gap-2 text-xs md:grid-cols-2">
            <pre className="whitespace-pre-wrap break-all rounded-xl bg-slate-50 p-3">Before: {prettyJson(item.before_state)}</pre>
            <pre className="whitespace-pre-wrap break-all rounded-xl bg-red-50 p-3">Requested: {prettyJson(item.proposed_state)}</pre>
          </div>
          {item.status === "pending" && <div className="mt-3 flex gap-2">
            <Button onClick={() => reviewApproval(item, "approved")}>Approve</Button>
            <Button variant="ghost" onClick={() => reviewApproval(item, "rejected")}>Reject</Button>
          </div>}
        </div>)}
        {!approvals.length && <p className="rounded-2xl bg-white p-6 text-sm text-slate-500">No approval requests yet.</p>}
      </div>}

      {sessionStaff && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
        <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
          <div className="flex items-center justify-between"><h3 className="text-lg font-black">{sessionStaff.name} — active sessions</h3>
            <Button variant="ghost" onClick={() => setSessionStaff(null)}>Close</Button></div>
          {sessions.map((item) => <div key={item.id} className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
            <div><p className="font-bold">{item.name}</p><p className="text-xs text-slate-500">Last used: {formatDateTime(item.last_used_at)} · Created: {formatDateTime(item.created_at)}</p></div>
            <Button variant="ghost" onClick={() => revokeSession(item.id)}>Log out</Button>
          </div>)}
          {!sessions.length && <p className="mt-4 text-sm text-slate-500">No active sessions.</p>}
        </div>
      </div>}

      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[22px] border border-[#dfe6ef] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#edf1f6] p-5">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#ee0012]">{mode === "create" ? "New staff" : "Edit staff"}</p>
                <h3 className="mt-1 text-xl font-black text-[#101827]">Staff access setup</h3>
              </div>
              <button className="rounded-[12px] border border-[#dfe6ef] px-3 py-2 text-sm font-black" onClick={() => setModalOpen(false)}>Close</button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5">
              {error && <div role="alert" className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
              <div className="grid gap-4 md:grid-cols-3">
                <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <Input label={mode === "create" ? "Password" : "New password"} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <label className="flex items-center justify-between gap-4 rounded-[16px] border border-[#dfe6ef] bg-[#f8fafc] px-4 py-3">
                  <span>
                    <span className="block text-sm font-black text-[#101827]">Full admin access</span>
                    <span className="text-xs font-semibold text-[#64748b]">Can open and manage every admin page.</span>
                  </span>
                  <input type="checkbox" checked={form.is_super} onChange={(e) => setForm({ ...form, is_super: e.target.checked })} />
                </label>
                <label className="flex items-center justify-between gap-4 rounded-[16px] border border-[#dfe6ef] bg-[#f8fafc] px-4 py-3">
                  <span>
                    <span className="block text-sm font-black text-[#101827]">Active staff account</span>
                    <span className="text-xs font-semibold text-[#64748b]">Inactive staff cannot login.</span>
                  </span>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                </label>
              </div>

              {!form.is_super && <div className="mt-5 space-y-4 rounded-[18px] border border-[#dfe6ef] bg-[#f8fafc] p-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-bold text-[#101827]">Role template
                    <select className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white p-3" value={form.role_key} onChange={(event) => selectRole(event.target.value)}>
                      <option value="custom">Custom permissions</option>
                      {Object.entries(roleTemplates).map(([key, role]) => <option key={key} value={key}>{role.label}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-bold text-[#101827]">Access expires (optional)
                    <input type="datetime-local" className="mt-2 w-full rounded-xl border border-[#dfe6ef] bg-white p-3" value={form.access_expires_at} onChange={(event) => setForm({ ...form, access_expires_at: event.target.value })} />
                  </label>
                </div>
                <p className="text-xs text-slate-500">Scope খালি রাখলে ওই সেবার সব data দেখা যাবে। এলাকা ও restaurant দুটো বাছলে শুধু দুই শর্তে মেলা restaurant দেখা যাবে।</p>
                <div><p className="mb-2 text-sm font-black">Food area</p><div className="flex flex-wrap gap-2">
                  {(scopeOptions.areas || []).map((area) => <label key={area.id} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold"><input type="checkbox" className="mr-2" checked={form.data_scopes.areas.includes(area.id)} onChange={() => updateScope("areas", area.id)} />{area.name}</label>)}
                </div></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="text-sm font-black">Restaurants
                    <div className="mt-2 max-h-36 space-y-1 overflow-y-auto rounded-xl border border-[#dfe6ef] bg-white p-2">
                      {(scopeOptions.restaurants || []).map((item) => <label key={item.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold"><input type="checkbox" checked={form.data_scopes.restaurant_ids.includes(item.id)} onChange={() => updateScope("restaurant_ids", item.id)} />{item.name}</label>)}
                    </div>
                  </div>
                  <div className="text-sm font-black">Tour partners
                    <div className="mt-2 max-h-36 space-y-1 overflow-y-auto rounded-xl border border-[#dfe6ef] bg-white p-2">
                      {(scopeOptions.tour_partners || []).map((item) => <label key={item.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold"><input type="checkbox" checked={form.data_scopes.tour_partner_ids.includes(item.id)} onChange={() => updateScope("tour_partner_ids", item.id)} />{item.name}</label>)}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-red-100 bg-white p-3 text-xs text-slate-700">
                  <strong className="block text-sm text-[#101827]">Access preview</strong>
                  <span>{Object.entries(form.permissions).filter(([, actions]) => actions.length).length} sections · {Object.values(form.permissions).reduce((sum, actions) => sum + actions.length, 0)} actions</span>
                  <p className="mt-2 break-words">{Object.entries(form.permissions).filter(([, actions]) => actions.length).map(([slug, actions]) => `${slug}: ${actions.join(", ")}`).join(" · ") || "No access assigned"}</p>
                </div>
              </div>}

              {!form.is_super && (
                <div className="mt-5 space-y-4">
                  <div className="rounded-[18px] border border-red-200 bg-red-50 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="font-extrabold text-red-900">শুধু ট্যুর পরিচালনার দায়িত্ব</p><p className="mt-1 text-xs leading-5 text-red-800">এই সেটিং দিলে staff শুধু নিজের ট্যুর ড্যাশবোর্ড, ট্যুর প্যাকেজ ও বুকিং, এবং নিজের প্রোফাইল দেখতে পারবেন।</p></div>
                      <button type="button" onClick={selectTourOperator} className="shrink-0 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white">ট্যুর permission দিন</button>
                    </div>
                  </div>
                  {groupedCatalog.map(([group, items]) => (
                    <section key={group} className="rounded-[18px] border border-[#dfe6ef] bg-white p-4">
                      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                          <h4 className="font-black text-[#101827]">{group}</h4>
                          <p className="text-xs font-semibold text-[#64748b]">{items.length} admin pages</p>
                        </div>
                        <div className="flex gap-2">
                          <Button type="button" variant="ghost" onClick={() => selectGroup(items, true)}>Allow group</Button>
                          <Button type="button" variant="ghost" onClick={() => selectGroup(items, false)}>Clear group</Button>
                        </div>
                      </div>
                      <div className="grid gap-3">
                        {items.map((item) => (
                          <div key={item.slug} className="grid gap-3 rounded-[14px] border border-[#edf1f6] bg-[#f8fafc] p-3 md:grid-cols-[1fr,auto] md:items-center">
                            <div>
                              <p className="font-black text-[#101827]">{item.name}</p>
                              <p className="text-xs font-semibold text-[#8b98ab]">{item.slug}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {(item.actions || []).map((action) => (
                                <label key={`${item.slug}-${action}`} className="flex items-center gap-2 rounded-full border border-[#dfe6ef] bg-white px-3 py-1.5 text-xs font-black text-[#24324a]">
                                  <input
                                    type="checkbox"
                                    checked={hasAction(form.permissions, item.slug, action)}
                                    onChange={(e) => setForm({ ...form, role_key: "custom", permissions: setAction(form.permissions, item.slug, action, e.target.checked) })}
                                  />
                                  {ACTION_LABELS[action] || action}
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#edf1f6] p-5">
              <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save Staff"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
