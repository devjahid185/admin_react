import { useEffect, useState } from "react";
import { apiRequest, apiUpload } from "../../lib/api.js";

const blank = { name: "", category: "কাঁচাবাজার", unit: "কেজি", minimum_quantity: 0.5, quantity_step: 0.5, price: "", description: "", sort_order: 0, is_active: true };
const defaultQuantity = (unit) => unit === "কেজি" ? 0.5 : 1;
const quantityText = (amount, unit) => {
  const number = Number(amount);
  if (unit === "কেজি" && number < 1) return `${Math.round(number * 1000)} গ্রাম`;
  if (unit === "লিটার" && number < 1) return `${Math.round(number * 1000)} মিলি`;
  return `${number} ${unit}`;
};

export default function MarketShoppingProducts({ token }) {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("সব");
  const load = async () => {
    const data = await apiRequest("/admin/market-shopping/products", { token });
    setProducts(data.products || []);
  };
  useEffect(() => { load().catch((e) => setError(e.message)); }, [token]);
  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const edit = (item) => { setEditing(item.id); setForm({ ...item }); setImage(null); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = () => { setEditing(null); setForm(blank); setImage(null); setError(""); };
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const data = new FormData();
      for (const key of ["name", "category", "unit", "minimum_quantity", "quantity_step", "price", "description", "sort_order"]) data.append(key, String(form[key] ?? ""));
      data.append("is_active", form.is_active ? "1" : "0");
      if (image) data.append("image", image);
      await apiUpload(editing ? `/admin/market-shopping/products/${editing}` : "/admin/market-shopping/products", { token, formData: data });
      await load(); reset();
    } catch (e) { setError(e.message || "পণ্য সংরক্ষণ করা যায়নি।"); }
    finally { setBusy(false); }
  };
  const disable = async (item) => {
    if (!window.confirm(`${item.name} গ্রাহকের তালিকা থেকে সরাবেন?`)) return;
    setBusy(true);
    try { await apiRequest(`/admin/market-shopping/products/${item.id}`, { method: "DELETE", token }); await load(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const categories = ["সব", ...new Set(products.map((p) => p.category))];
  const visible = category === "সব" ? products : products.filter((p) => p.category === category);
  return <div className="mcp">
    <style>{`.mcp{display:grid;gap:18px}.mcp *{box-sizing:border-box}.mcp-panel{background:#fff;border:1px solid #e7e9ee;border-radius:22px;padding:22px;box-shadow:0 8px 28px #151a2908}.mcp-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px}.mcp h3{margin:0;color:#18212f;font-size:20px}.mcp p{margin:4px 0 0;color:#6d7480}.mcp-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.mcp label{display:grid;gap:7px;color:#343d4b;font-size:13px;font-weight:700}.mcp input,.mcp textarea,.mcp select{width:100%;border:1px solid #d9dde5;border-radius:12px;padding:11px 12px;background:#fff;color:#17212f;font:inherit}.mcp textarea{min-height:84px;resize:vertical}.mcp .wide{grid-column:span 2}.mcp .actions{grid-column:1/-1;display:flex;gap:10px;align-items:center}.mcp button{cursor:pointer;border:1px solid #d9dde5;border-radius:11px;padding:10px 16px;background:#fff;color:#222;font-weight:750}.mcp button.primary{background:#dc1728;border-color:#dc1728;color:#fff}.mcp button:disabled{opacity:.5;cursor:not-allowed}.mcp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}.mcp-item{border:1px solid #e7e9ee;border-radius:17px;overflow:hidden;background:#fff}.mcp-item img,.mcp-placeholder{width:100%;height:150px;object-fit:cover;background:#f4f5f7}.mcp-placeholder{display:grid;place-items:center;font-size:32px;color:#8b94a1}.mcp-item .body{padding:14px}.mcp-item h4{margin:0 0 5px;font-size:16px}.mcp-item small{color:#697280}.mcp-row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px}.mcp-row b{color:#d21627}.mcp-row button{padding:7px 10px}.mcp-filters{display:flex;gap:7px;overflow:auto;margin-bottom:14px}.mcp-filters button.on{background:#dc1728;color:#fff;border-color:#dc1728}.mcp-error{padding:12px;border-radius:12px;background:#fff0f1;color:#b51222}@media(max-width:750px){.mcp-form{grid-template-columns:1fr 1fr}.mcp .wide{grid-column:1/-1}}@media(max-width:480px){.mcp-form{grid-template-columns:1fr}.mcp .wide{grid-column:auto}}`}</style>
    {error && <div className="mcp-error" role="alert">{error}</div>}
    <section className="mcp-panel"><div className="mcp-head"><div><h3>{editing ? "পণ্য সম্পাদনা" : "নতুন বাজার পণ্য"}</h3><p>ছবি, দাম ও এককসহ গ্রাহকের জন্য পণ্য সাজান</p></div>{editing && <button type="button" onClick={reset}>নতুন পণ্য</button>}</div>
      <form className="mcp-form" onSubmit={save}>
        <label>পণ্যের নাম<input required maxLength={180} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="যেমন দেশি আলু" /></label>
        <label>ক্যাটাগরি<input required maxLength={100} list="market-categories" value={form.category} onChange={(e) => set("category", e.target.value)} /><datalist id="market-categories">{["কাঁচাবাজার", "মাছ", "মাংস", "মুদিপণ্য", "ফল", "অন্যান্য", ...categories].map((c) => <option key={c} value={c} />)}</datalist></label>
        <label>দামের একক<select value={form.unit} onChange={(e) => setForm((old) => ({ ...old, unit: e.target.value, minimum_quantity: defaultQuantity(e.target.value), quantity_step: defaultQuantity(e.target.value) }))}>{["কেজি", "গ্রাম", "পিস", "হালি", "ডজন", "লিটার", "প্যাকেট", "বোতল", "আঁটি"].map((u) => <option key={u}>{u}</option>)}</select></label>
        <label>সর্বনিম্ন পরিমাণ<input required type="number" min="0.01" max="1000" step="0.01" value={form.minimum_quantity ?? defaultQuantity(form.unit)} onChange={(e) => set("minimum_quantity", e.target.value)} /><small>যেমন ০.১ কেজি = ১০০ গ্রাম</small></label>
        <label>কত করে বাড়বে<input required type="number" min="0.01" max="1000" step="0.01" value={form.quantity_step ?? defaultQuantity(form.unit)} onChange={(e) => set("quantity_step", e.target.value)} /><small>যেমন ০.৫ কেজি = ৫০০ গ্রাম</small></label>
        <label>প্রতি এককের দাম (৳)<input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} /></label>
        <label>সাজানোর ক্রম<input type="number" min="0" value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} /></label>
        <label>পণ্যের ছবি<input type="file" required={!editing} accept="image/png,image/jpeg,image/webp" onChange={(e) => setImage(e.target.files?.[0] || null)} />{form.image_url && !image && <small>বর্তমান ছবি রাখা হবে</small>}</label>
        <label className="wide">বর্ণনা / পণ্যের তথ্য<textarea value={form.description || ""} onChange={(e) => set("description", e.target.value)} placeholder="মান, উৎস, প্যাকেটের পরিমাণ ইত্যাদি" /></label>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}><input type="checkbox" style={{ width: "auto" }} checked={Boolean(form.is_active)} onChange={(e) => set("is_active", e.target.checked)} /> গ্রাহকের কাছে দেখান</label>
        <div className="actions"><button className="primary" disabled={busy}>{busy ? "সংরক্ষণ হচ্ছে…" : editing ? "পরিবর্তন সংরক্ষণ" : "পণ্য যোগ করুন"}</button>{editing && <button type="button" onClick={reset}>বাতিল</button>}</div>
      </form>
    </section>
    <section className="mcp-panel"><div className="mcp-head"><div><h3>সব বাজার পণ্য</h3><p>{products.length}টি পণ্য</p></div><button type="button" onClick={() => load().catch((e) => setError(e.message))}>রিফ্রেশ</button></div>
      <div className="mcp-filters">{categories.map((c) => <button key={c} type="button" className={category === c ? "on" : ""} onClick={() => setCategory(c)}>{c}</button>)}</div>
      {visible.length ? <div className="mcp-list">{visible.map((item) => <article className="mcp-item" key={item.id}>{item.image_url ? <img src={item.image_url} alt={item.name} /> : <div className="mcp-placeholder">🛒</div>}<div className="body"><h4>{item.name}</h4><small>{item.category} · {item.is_active ? "চালু" : "বন্ধ"}</small><div><small>সর্বনিম্ন {quantityText(item.minimum_quantity ?? defaultQuantity(item.unit), item.unit)} · ধাপ {quantityText(item.quantity_step ?? defaultQuantity(item.unit), item.unit)}</small></div><div className="mcp-row"><b>৳{item.price} / {item.unit}</b><span><button type="button" onClick={() => edit(item)}>এডিট</button> {item.is_active && <button type="button" onClick={() => disable(item)} disabled={busy}>বন্ধ</button>}</span></div></div></article>)}</div> : <p>এই ক্যাটাগরিতে এখনো পণ্য নেই।</p>}
    </section>
  </div>;
}
