import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Package, AlertTriangle, Pencil, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import { api } from "../lib/api";
import type { Product } from "../lib/types";
import { inr } from "../lib/format";

const empty: Partial<Product> = {
  name: "",
  category: "Camera",
  warranty_months: 12,
  unit_cost: 0,
  unit_price: 0,
  stock_qty: 0,
  reorder_level: 5,
};

const categories = ["Camera", "DVR", "NVR", "Storage", "Display", "Cable", "Accessory", "Other"];

export default function Inventory() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [low, setLow] = useState(params.get("low") === "true");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Product>>(empty);
  const [stockOpen, setStockOpen] = useState<Product | null>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("purchase");

  async function load() {
    const data = await api<Product[]>("/products", {
      query: { q, category, low: low ? "true" : "" },
    });
    setProducts(data);
  }
  useEffect(() => {
    load();
  }, [q, category, low]);

  useEffect(() => {
    if (low) params.set("low", "true"); else params.delete("low");
    setParams(params, { replace: true });
  }, [low]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (form.id) await api(`/products/${form.id}`, { method: "PUT", body: form });
    else await api("/products", { method: "POST", body: form });
    setOpen(false);
    setForm(empty);
    load();
  }

  async function adjustStock(e: FormEvent) {
    e.preventDefault();
    if (!stockOpen) return;
    await api(`/products/${stockOpen.id}/stock`, {
      method: "POST",
      body: { change_qty: Number(delta), reason },
    });
    setStockOpen(null);
    setDelta(0);
    load();
  }

  const totalValue = useMemo(
    () => products.reduce((acc, p) => acc + p.unit_cost * p.stock_qty, 0),
    [products]
  );

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle={`${products.length} products · stock value ${inr(totalValue)}`}
        actions={
          <button onClick={() => { setForm(empty); setOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4" /> New Product
          </button>
        }
      />

      <div className="card mb-4 p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="input pl-9" />
        </div>
        <select className="select w-44" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> Low stock only
        </label>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>SKU</th>
              <th className="text-right">Cost</th>
              <th className="text-right">Price</th>
              <th className="text-right">Stock</th>
              <th>Warranty</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const lowStock = p.stock_qty <= p.reorder_level;
              return (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-slate-400" />
                      <div>
                        <div className="font-medium text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.brand} {p.model}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-sm">{p.category}</td>
                  <td className="text-sm font-mono text-xs">{p.sku || "—"}</td>
                  <td className="text-sm text-right">{inr(p.unit_cost)}</td>
                  <td className="text-sm text-right font-medium">{inr(p.unit_price)}</td>
                  <td className="text-right">
                    <span className={`badge ${lowStock ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                      {lowStock && <AlertTriangle className="w-3 h-3 mr-1" />}
                      {p.stock_qty}
                    </span>
                    <div className="text-xs text-slate-500 mt-0.5">reorder: {p.reorder_level}</div>
                  </td>
                  <td className="text-sm">{p.warranty_months}m</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setStockOpen(p)} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Adjust stock">
                        <ArrowUpCircle className="w-4 h-4" />
                      </button>
                      <button onClick={() => { setForm(p); setOpen(true); }} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr><td colSpan={8} className="text-center text-sm text-slate-500 py-10">No products.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Product" : "New Product"} size="lg">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Name *</label>
              <input className="input" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div><label className="label">SKU</label>
              <input className="input" value={form.sku || ""} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div><label className="label">Category *</label>
              <select className="select" value={form.category || "Camera"} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Brand</label>
              <input className="input" value={form.brand || ""} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            </div>
            <div><label className="label">Model</label>
              <input className="input" value={form.model || ""} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </div>
            <div><label className="label">Warranty (months)</label>
              <input className="input" type="number" value={form.warranty_months || 0} onChange={(e) => setForm({ ...form, warranty_months: Number(e.target.value) })} />
            </div>
            <div><label className="label">Unit Cost (₹)</label>
              <input className="input" type="number" step="0.01" value={form.unit_cost || 0} onChange={(e) => setForm({ ...form, unit_cost: Number(e.target.value) })} />
            </div>
            <div><label className="label">Unit Price (₹)</label>
              <input className="input" type="number" step="0.01" value={form.unit_price || 0} onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })} />
            </div>
            <div><label className="label">Stock Qty</label>
              <input className="input" type="number" value={form.stock_qty || 0} onChange={(e) => setForm({ ...form, stock_qty: Number(e.target.value) })} disabled={!!form.id} />
              {form.id && <div className="text-xs text-slate-500 mt-1">Use stock adjust to change qty</div>}
            </div>
            <div><label className="label">Reorder Level</label>
              <input className="input" type="number" value={form.reorder_level || 0} onChange={(e) => setForm({ ...form, reorder_level: Number(e.target.value) })} />
            </div>
            <div className="col-span-2"><label className="label">Description</label>
              <textarea className="textarea" rows={2} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary">{form.id ? "Update" : "Create"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!stockOpen} onClose={() => setStockOpen(null)} title={stockOpen ? `Adjust Stock — ${stockOpen.name}` : ""}>
        <form onSubmit={adjustStock} className="space-y-3">
          <div className="text-sm text-slate-600">Current stock: <strong>{stockOpen?.stock_qty}</strong></div>
          <div><label className="label">Change Quantity</label>
            <input className="input" type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} placeholder="+10 to add, -2 to remove" required />
            <div className="text-xs text-slate-500 mt-1">Use positive number to add stock, negative to remove</div>
          </div>
          <div><label className="label">Reason</label>
            <select className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="purchase">Purchase</option>
              <option value="return">Return / Refund</option>
              <option value="damaged">Damaged / Lost</option>
              <option value="adjustment">Manual adjustment</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setStockOpen(null)}>Cancel</button>
            <button className="btn-primary"><ArrowDownCircle className="w-4 h-4" /> Apply</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
