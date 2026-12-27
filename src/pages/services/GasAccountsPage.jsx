import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api.js";
import { formatDateTime } from "../../lib/formatters.js";

const money = (value) => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);
const blankExpense = () => ({ title: "", amount: "", spent_on: today(), gas_expense_category_id: "", gas_order_id: "", payment_method: "cash", reference_no: "", note: "" });

const css = `
.ga{--ink:#122033;--muted:#6c7a8f;--line:#e4eaf1;--soft:#f6f8fb;--red:#df0b19;--red-soft:#fff0f1;--green:#087443;--green-soft:#eaf8f0;color:var(--ink)}
.ga *{box-sizing:border-box}.ga-page{display:grid;gap:18px}.ga-head,.ga-card-h,.ga-tools,.ga-row{display:flex;align-items:center;gap:12px}.ga-head,.ga-card-h{justify-content:space-between;flex-wrap:wrap}.ga-title{margin:0;font-size:27px;font-weight:900;letter-spacing:-.03em}.ga-sub{margin:5px 0 0;color:var(--muted);font-size:13px;font-weight:600}.ga-eyebrow{color:var(--red);font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.13em}.ga-card{border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 1px 2px #14213d08;overflow:hidden}.ga-card-h{padding:17px 18px 13px}.ga-card-h h3{margin:0;font-size:16px}.ga-card-h p{margin:4px 0 0;color:var(--muted);font-size:12px;font-weight:600}.ga-body{padding:0 18px 18px}.ga-kpis{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.ga-kpi{padding:16px;border:1px solid var(--line);border-radius:15px;background:var(--soft)}.ga-kpi b{display:block;margin-top:6px;font-size:22px;letter-spacing:-.025em}.ga-kpi span{font-size:11px;color:var(--muted);font-weight:800;text-transform:uppercase;letter-spacing:.08em}.ga-kpi small{display:block;margin-top:5px;color:var(--muted);font-weight:600}.ga-kpi.profit{background:var(--green-soft);border-color:#bce6ce}.ga-kpi.loss{background:var(--red-soft);border-color:#ffd0d5}.ga-grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}.ga-field{display:grid;gap:6px;font-size:12px;font-weight:800}.ga-input,.ga-select,.ga-textarea{width:100%;border:1px solid var(--line);border-radius:11px;padding:10px 11px;background:#fff;font:inherit;color:var(--ink);outline:0}.ga-input:focus,.ga-select:focus,.ga-textarea:focus{border-color:var(--red);box-shadow:0 0 0 3px var(--red-soft)}.ga-textarea{min-height:72px;resize:vertical}.ga-form-grid{display:grid;gap:11px;grid-template-columns:1fr 1fr}.ga-btn{border:1px solid var(--line);border-radius:11px;background:#fff;padding:10px 13px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;color:var(--ink)}.ga-btn:hover{border-color:var(--red);color:var(--red)}.ga-btn.primary{background:var(--red);border-color:var(--red);color:#fff}.ga-btn.danger{color:var(--red)}.ga-alert{padding:12px 14px;border:1px solid #ffd1d5;border-radius:13px;background:var(--red-soft);color:#b4232d;font-size:13px;font-weight:700}.ga-table-wrap{overflow:auto}.ga-table{width:100%;border-collapse:collapse;font-size:13px;min-width:680px}.ga-table th{padding:10px;text-align:left;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid var(--line)}.ga-table td{padding:11px 10px;border-bottom:1px solid var(--line);vertical-align:top}.ga-table tr:last-child td{border-bottom:0}.ga-right{text-align:right!important}.ga-table small{display:block;color:var(--muted);margin-top:2px}.ga-chip{display:inline-block;margin:0 6px 6px 0;padding:6px 9px;border-radius:999px;background:var(--soft);font-size:12px;font-weight:800;color:#42526a}@media(max-width:600px){.ga-form-grid{grid-template-columns:1fr}.ga-title{font-size:23px}}
`;

export default function GasAccountsPage({ token }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [data, setData] = useState({ summary: {}, categories: [], expenses: [], delivery_profit: [], stock_products: [] });
  const [expense, setExpense] = useState(blankExpense);
  const [categoryName, setCategoryName] = useState("");
  const [costs, setCosts] = useState({ productId: "", new_unit_cost: "", refill_unit_cost: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (requestedMonth = month) => {
    setLoading(true);
    try { setData(await apiRequest(`/admin/gas/accounts?month=${encodeURIComponent(requestedMonth)}`, { token })); }
    catch (e) { setNotice(e.message || "Could not load gas accounts."); }
    finally { setLoading(false); }
  }, [month, token]);
  useEffect(() => { load(); }, [load]);

  const addExpense = async (event) => {
    event.preventDefault(); setSaving(true); setNotice("");
    try {
      await apiRequest("/admin/gas/expenses", { method: "POST", token, body: { ...expense, gas_expense_category_id: expense.gas_expense_category_id || null, gas_order_id: expense.gas_order_id || null, payment_method: expense.payment_method || null, reference_no: expense.reference_no || null, note: expense.note || null } });
      setExpense(blankExpense()); await load(month); setNotice("Expense saved.");
    } catch (e) { setNotice(e.message || "Could not save expense."); } finally { setSaving(false); }
  };
  const addCategory = async () => {
    if (!categoryName.trim()) return; setSaving(true); setNotice("");
    try { await apiRequest("/admin/gas/expense-categories", { method: "POST", token, body: { name: categoryName.trim() } }); setCategoryName(""); await load(month); setNotice("Expense category added."); }
    catch (e) { setNotice(e.message || "Could not add category."); } finally { setSaving(false); }
  };
  const saveCosts = async (event) => {
    event.preventDefault(); if (!costs.productId) return; setSaving(true); setNotice("");
    try { await apiRequest(`/admin/gas/products/${costs.productId}/costs`, { method: "PUT", token, body: { new_unit_cost: costs.new_unit_cost || 0, refill_unit_cost: costs.refill_unit_cost || 0 } }); await load(month); setNotice("Purchase costs saved. New orders will use these costs."); }
    catch (e) { setNotice(e.message || "Could not save purchase costs."); } finally { setSaving(false); }
  };
  const removeExpense = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try { await apiRequest(`/admin/gas/expenses/${id}`, { method: "DELETE", token }); await load(month); setNotice("Expense deleted."); }
    catch (e) { setNotice(e.message || "Could not delete expense."); }
  };
  const chooseProduct = (id) => {
    const product = data.stock_products.find((row) => String(row.id) === String(id));
    setCosts({ productId: id, new_unit_cost: product?.new_unit_cost ?? "", refill_unit_cost: product?.refill_unit_cost ?? "" });
  };
  const summary = data.summary || {};
  const profit = Number(summary.net_profit || 0);

  return <div className="ga ga-page"><style>{css}</style>
    <header className="ga-head"><div><div className="ga-eyebrow">Gas delivery</div><h2 className="ga-title">Accounts & profit</h2><p className="ga-sub">Delivery-wise profit/loss, every expense and live stock value in one report.</p></div><label className="ga-field">Report month<input className="ga-input" type="month" value={month} onChange={(e) => { setMonth(e.target.value); load(e.target.value); }} /></label></header>
    {notice ? <div className="ga-alert">{notice}</div> : null}
    <section className="ga-card"><div className="ga-card-h"><div><h3>Monthly profit and loss</h3><p>Net profit never treats unsold stock as a monthly loss.</p></div></div><div className="ga-body"><div className="ga-kpis">
      <div className="ga-kpi"><span>Delivered sales</span><b>{money(summary.revenue)}</b><small>{summary.delivered_orders || 0} completed delivery</small></div>
      <div className="ga-kpi"><span>Gas cost (COGS)</span><b>{money(summary.product_cost)}</b><small>Cost saved with each order</small></div>
      <div className="ga-kpi"><span>Delivery costs</span><b>{money(summary.direct_expense)}</b><small>Order-linked expenses</small></div>
      <div className="ga-kpi"><span>General expenses</span><b>{money(summary.general_expense)}</b><small>Fuel, rent, marketing etc.</small></div>
      <div className={`ga-kpi ${profit >= 0 ? "profit" : "loss"}`}><span>Net profit / loss</span><b>{money(profit)}</b><small>Sales − gas cost − all expenses</small></div>
      <div className="ga-kpi"><span>Current stock value</span><b>{money(summary.stock_value)}</b><small>Available stock at purchase cost</small></div>
    </div>{Number(summary.orders_missing_cost || 0) > 0 ? <div className="ga-alert" style={{ marginTop: 14 }}>{summary.orders_missing_cost} delivered order has no gas purchase cost. Set it below so future profit is accurate.</div> : null}</div></section>
    <div className="ga-grid"><section className="ga-card"><div className="ga-card-h"><div><h3>Record expense</h3><p>Enter every taka spent—even small cash costs.</p></div></div><form className="ga-body" onSubmit={addExpense}><div className="ga-form-grid">
      <label className="ga-field">Expense title<input required className="ga-input" value={expense.title} onChange={(e) => setExpense({ ...expense, title: e.target.value })} /></label>
      <label className="ga-field">Amount (৳)<input required min="0.01" step="0.01" type="number" className="ga-input" value={expense.amount} onChange={(e) => setExpense({ ...expense, amount: e.target.value })} /></label>
      <label className="ga-field">Date<input required type="date" className="ga-input" value={expense.spent_on} onChange={(e) => setExpense({ ...expense, spent_on: e.target.value })} /></label>
      <label className="ga-field">Cost head<select className="ga-select" value={expense.gas_expense_category_id} onChange={(e) => setExpense({ ...expense, gas_expense_category_id: e.target.value })}><option value="">Select category</option>{data.categories.map((row) => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
      <label className="ga-field">Delivery (optional)<select className="ga-select" value={expense.gas_order_id} onChange={(e) => setExpense({ ...expense, gas_order_id: e.target.value })}><option value="">General expense</option>{data.delivery_profit.map((row) => <option value={row.id} key={row.id}>{row.order_no} · {money(row.revenue)}</option>)}</select></label>
      <label className="ga-field">Payment method<select className="ga-select" value={expense.payment_method} onChange={(e) => setExpense({ ...expense, payment_method: e.target.value })}><option value="cash">Cash</option><option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="bank">Bank</option><option value="other">Other</option></select></label>
    </div><label className="ga-field" style={{ marginTop: 11 }}>Reference / TrxID (optional)<input className="ga-input" value={expense.reference_no} onChange={(e) => setExpense({ ...expense, reference_no: e.target.value })} /></label><label className="ga-field" style={{ marginTop: 11 }}>Note (optional)<textarea className="ga-textarea" value={expense.note} onChange={(e) => setExpense({ ...expense, note: e.target.value })} /></label><button className="ga-btn primary" style={{ marginTop: 12 }} disabled={saving}>{saving ? "Saving..." : "Save expense"}</button></form></section>
    <section className="ga-card"><div className="ga-card-h"><div><h3>Set gas purchase cost</h3><p>This cost is captured automatically in every new delivery.</p></div></div><form className="ga-body" onSubmit={saveCosts}><div className="ga-form-grid"><label className="ga-field" style={{ gridColumn: "1 / -1" }}>Gas product<select className="ga-select" value={costs.productId} onChange={(e) => chooseProduct(e.target.value)}><option value="">Select product</option>{data.stock_products.map((row) => <option value={row.id} key={row.id}>{row.brand} {row.name} · {row.weight_kg}kg</option>)}</select></label><label className="ga-field">New cylinder cost<input className="ga-input" type="number" min="0" step="0.01" value={costs.new_unit_cost} onChange={(e) => setCosts({ ...costs, new_unit_cost: e.target.value })} /></label><label className="ga-field">Refill cost<input className="ga-input" type="number" min="0" step="0.01" value={costs.refill_unit_cost} onChange={(e) => setCosts({ ...costs, refill_unit_cost: e.target.value })} /></label></div><button className="ga-btn primary" style={{ marginTop: 12 }} disabled={saving || !costs.productId}>{saving ? "Saving..." : "Save purchase costs"}</button></form><div className="ga-body" style={{ paddingTop: 0 }}><div className="ga-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}><input className="ga-input" placeholder="New cost head, e.g. Warehouse rent" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} /><button type="button" className="ga-btn" onClick={addCategory} disabled={saving || !categoryName.trim()}>Add cost head</button></div><div style={{ marginTop: 12 }}>{data.categories.map((row) => <span className="ga-chip" key={row.id}>{row.name}</span>)}</div></div></section></div>
    <div className="ga-grid"><section className="ga-card"><div className="ga-card-h"><div><h3>Delivery-wise profit / loss</h3><p>Revenue minus cylinder cost and order-specific costs.</p></div></div><div className="ga-table-wrap"><table className="ga-table"><thead><tr><th>Order</th><th>Delivered</th><th className="ga-right">Sales</th><th className="ga-right">Gas cost</th><th className="ga-right">Other cost</th><th className="ga-right">Profit / loss</th></tr></thead><tbody>{data.delivery_profit.length ? data.delivery_profit.map((row) => <tr key={row.id}><td><b>{row.order_no}</b><small>{row.dealer || "-"}</small></td><td>{row.delivered_at ? formatDateTime(row.delivered_at) : "-"}</td><td className="ga-right">{money(row.revenue)}</td><td className="ga-right">{money(row.product_cost)}</td><td className="ga-right">{money(row.direct_expense)}</td><td className="ga-right" style={{ color: Number(row.profit) >= 0 ? "var(--green)" : "var(--red)", fontWeight: 900 }}>{money(row.profit)}</td></tr>) : <tr><td colSpan="6">No delivered order in this month.</td></tr>}</tbody></table></div></section>
    <section className="ga-card"><div className="ga-card-h"><div><h3>Expense register</h3><p>All saved costs for the selected month.</p></div></div><div className="ga-table-wrap"><table className="ga-table"><thead><tr><th>Date</th><th>Expense</th><th>Cost head</th><th>Delivery</th><th className="ga-right">Amount</th><th /></tr></thead><tbody>{data.expenses.length ? data.expenses.map((row) => <tr key={row.id}><td>{row.spent_on}</td><td><b>{row.title}</b><small>{row.reference_no || row.payment_method || ""}</small></td><td>{row.category?.name || "Uncategorized"}</td><td>{row.order?.order_no || "General"}</td><td className="ga-right">{money(row.amount)}</td><td><button type="button" className="ga-btn danger" onClick={() => removeExpense(row.id)}>Delete</button></td></tr>) : <tr><td colSpan="6">No expense recorded for this month.</td></tr>}</tbody></table></div></section></div>
    {loading ? <div className="ga-alert">Loading accounts…</div> : null}
  </div>;
}
