import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";
import type { Customer, Product, Site } from "../lib/types";
import { inr } from "../lib/format";

type Item = {
  product_id: number | "";
  quantity: number;
  unit_price: number;
  serial_numbers: string;
};

export default function NewInstallation() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initialSiteId = params.get("site_id") ? Number(params.get("site_id")) : 0;

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [siteId, setSiteId] = useState<number | "">(initialSiteId || "");
  const [installDate, setInstallDate] = useState(new Date().toISOString().slice(0, 10));
  const [technician, setTechnician] = useState("");
  const [paid, setPaid] = useState(0);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Item[]>([{ product_id: "", quantity: 1, unit_price: 0, serial_numbers: "" }]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Customer[]>("/customers").then(setCustomers);
    api<Product[]>("/products").then(setProducts);
  }, []);

  useEffect(() => {
    if (initialSiteId) {
      api<any>(`/sites/${initialSiteId}`).then((s) => {
        setCustomerId(s.customer_id);
      });
    }
  }, []);

  useEffect(() => {
    if (!customerId) {
      setSites([]);
      return;
    }
    api<Site[]>("/sites", { query: { customer_id: customerId } }).then(setSites);
  }, [customerId]);

  const total = useMemo(
    () => items.reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0),
    [items]
  );

  function updateItem(idx: number, patch: Partial<Item>) {
    setItems((arr) => arr.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function pickProduct(idx: number, productId: number) {
    const p = products.find((x) => x.id === productId);
    updateItem(idx, { product_id: productId, unit_price: p?.unit_price || 0 });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    if (!siteId) return setErr("Pick a site");
    const validItems = items.filter((it) => it.product_id && it.quantity > 0);
    if (validItems.length === 0) return setErr("Add at least one product");

    setBusy(true);
    try {
      const payload = {
        site_id: siteId,
        installation_date: installDate,
        technician,
        paid_amount: paid,
        payment_status: paid >= total ? "paid" : paid > 0 ? "partial" : "pending",
        notes,
        items: validItems.map((it) => ({
          product_id: it.product_id,
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          serial_numbers: it.serial_numbers,
        })),
      };
      const res = await api<{ id: number }>("/installations", { method: "POST", body: payload });
      nav(`/installations/${res.id}`);
    } catch (e: any) {
      setErr(e.message || "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link to="/installations" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-3">
        <ArrowLeft className="w-4 h-4" /> Installations
      </Link>
      <PageHeader title="New Installation" subtitle="Record a CCTV/security installation" />

      <form onSubmit={submit} className="space-y-4">
        <div className="card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="label">Customer *</label>
            <select className="select" value={customerId} onChange={(e) => { setCustomerId(Number(e.target.value)); setSiteId(""); }} required>
              <option value="">Select customer…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Site *</label>
            <select className="select" value={siteId} onChange={(e) => setSiteId(Number(e.target.value))} required disabled={!customerId}>
              <option value="">Select site…</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Installation Date *</label>
            <input className="input" type="date" value={installDate} onChange={(e) => setInstallDate(e.target.value)} required />
          </div>
          <div>
            <label className="label">Technician</label>
            <input className="input" value={technician} onChange={(e) => setTechnician(e.target.value)} placeholder="Name of installer" />
          </div>
          <div>
            <label className="label">Amount Paid (₹)</label>
            <input className="input" type="number" value={paid} onChange={(e) => setPaid(Number(e.target.value))} />
          </div>
          <div className="md:col-span-1">
            <label className="label">Notes</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">Items</h2>
            <button type="button" onClick={() => setItems([...items, { product_id: "", quantity: 1, unit_price: 0, serial_numbers: "" }])} className="btn-secondary py-1 px-2 text-sm">
              <Plus className="w-3 h-3" /> Add line
            </button>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Serial #s</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => {
                const p = products.find((x) => x.id === it.product_id);
                const subtotal = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);
                return (
                  <tr key={idx}>
                    <td>
                      <select className="select" value={it.product_id} onChange={(e) => pickProduct(idx, Number(e.target.value))}>
                        <option value="">Select product…</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} ({p.stock_qty} in stock)</option>
                        ))}
                      </select>
                    </td>
                    <td className="w-24">
                      <input className="input" type="number" min={1} value={it.quantity} onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })} />
                      {p && it.quantity > p.stock_qty && <div className="text-xs text-red-600 mt-1">Only {p.stock_qty} in stock</div>}
                    </td>
                    <td className="w-32">
                      <input className="input" type="number" step="0.01" value={it.unit_price} onChange={(e) => updateItem(idx, { unit_price: Number(e.target.value) })} />
                    </td>
                    <td>
                      <input className="input" value={it.serial_numbers} onChange={(e) => updateItem(idx, { serial_numbers: e.target.value })} placeholder="comma-separated" />
                    </td>
                    <td className="text-sm font-medium">{inr(subtotal)}</td>
                    <td>
                      <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-1.5 rounded hover:bg-red-50 text-red-600" disabled={items.length === 1}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200">
                <td colSpan={4} className="text-right font-semibold py-3">Total</td>
                <td className="text-lg font-bold">{inr(total)}</td>
                <td></td>
              </tr>
              <tr>
                <td colSpan={4} className="text-right text-sm text-slate-500">Balance</td>
                <td className={`text-sm ${total - paid > 0 ? "text-red-600 font-semibold" : "text-emerald-600"}`}>{inr(total - paid)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {err && <div className="text-sm text-red-600">{err}</div>}

        <div className="flex justify-end gap-2">
          <Link to="/installations" className="btn-secondary">Cancel</Link>
          <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save Installation"}</button>
        </div>
      </form>
    </>
  );
}
