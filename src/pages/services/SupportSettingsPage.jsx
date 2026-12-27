import { useEffect, useState } from "react";
import Button from "../../components/Button.jsx";
import Input from "../../components/Input.jsx";
import { apiRequest } from "../../lib/api.js";

const defaultForm = {
  phone: "",
  email: "",
  whatsapp: "",
  facebook_group_prompt_enabled: false,
  facebook_group_url: "",
  availability: "",
  note: "",
};

export default function SupportSettingsPage({ token, onUnauthorized }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/admin/support-settings", { token });
      setForm({ ...defaultForm, ...(data.settings || {}) });
    } catch (err) {
      const msg = err.message || "Unable to load support settings.";
      setError(msg);
      if (/unauthorized|forbidden/i.test(msg)) onUnauthorized?.();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = await apiRequest("/admin/support-settings", {
        method: "PUT",
        token,
        body: form,
      });
      setForm({ ...defaultForm, ...(data.settings || {}) });
    } catch (err) {
      setError(err.message || "Unable to save support settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[16px] border border-[#dfe6ef] bg-white p-6 text-sm text-[#64748b] shadow-sm">
        Loading support settings...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && <div className="rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <form onSubmit={save} className="rounded-[16px] border border-[#dfe6ef] bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-[#101827]">Help & Support Contact</h2>
          <p className="text-sm text-[#64748b]">এই নম্বরটি কর্মী, প্রপার্টি, গাড়ি ভাড়া, হোটেল ও ডাক্তারের customer-facing যোগাযোগ নম্বর হিসেবে দেখানো হবে।</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Support phone (service contact)"
            value={form.phone || ""}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="017XXXXXXXX"
          />
          <Input
            label="Support email"
            type="email"
            value={form.email || ""}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="support@bholavashi.site"
          />
          <Input
            label="WhatsApp"
            value={form.whatsapp || ""}
            onChange={(e) => updateField("whatsapp", e.target.value)}
            placeholder="017XXXXXXXX"
          />
          <Input
            label="Facebook group link"
            value={form.facebook_group_url || ""}
            onChange={(e) => updateField("facebook_group_url", e.target.value)}
            placeholder="https://www.facebook.com/share/g/1Eyr3yxGqM/"
          />
          <label className="flex items-start gap-3 rounded-[14px] border border-[#dfe6ef] bg-[#f8fafc] p-4 text-sm font-semibold text-[#24324a]">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-red-700"
              checked={Boolean(form.facebook_group_prompt_enabled)}
              onChange={(e) => updateField("facebook_group_prompt_enabled", e.target.checked)}
            />
            <span>
              Show food page Facebook group popup
              <span className="mt-1 block text-xs font-medium text-[#64748b]">
                When enabled, food delivery users will see a join prompt until they mark that they already joined.
              </span>
            </span>
          </label>
          <Input
            label="Support time"
            value={form.availability || ""}
            onChange={(e) => updateField("availability", e.target.value)}
            placeholder="প্রতিদিন সকাল ৯টা থেকে রাত ১০টা"
          />
          <label className="block text-sm font-medium text-[#24324a] md:col-span-2">
            Support note
            <textarea
              className="mt-1 min-h-28 w-full rounded-[14px] border border-[#dfe6ef] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-700/15"
              value={form.note || ""}
              onChange={(e) => updateField("note", e.target.value)}
              placeholder="Short instruction or emergency support note"
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <Button disabled={saving}>{saving ? "Saving..." : "Save support settings"}</Button>
        </div>
      </form>
    </div>
  );
}
