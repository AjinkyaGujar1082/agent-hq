import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Trash2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import { api } from "../lib/api";
import type { Customer } from "../lib/types";
import { fmtDate } from "../lib/format";

const empty: Partial<Customer> = {
  name: "",
  type: "residential",
  phone: "",
  email: "",
  billing_address: "",
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Customer>>(empty);

  async function load() {
    setCustomers(await api<Customer[]>("/customers", { query: { q } }));
  }

  useEffect(() => {
    load();
  }, [q]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (form.id) await api(`/customers/${form.id}`, { method: "PUT", body: form });
    else await api("/customers", { method: "POST", body: form });
    setOpen(false);
    setForm(empty);
    load();
  }

  async function del(id: number) {
    if (!confirm("Delete this customer? This will also delete their sites, installations, AMC, and tickets.")) return;
    await api(`/customers/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Manage your customer database"
        actions={
          <button onClick={() => { setForm(empty); setOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4" /> New Customer
          </button>
        }
      />

      <div className="card mb-4 p-3 flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="input pl-9" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Contact</th>
              <th>GST</th>
              <th>Sites</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/customers/${c.id}`} className="font-medium text-slate-900 hover:text-brand-600">
                    {c.name}
                  </Link>
                </td>
                <td className="text-sm capitalize">{c.type}</td>
                <td className="text-sm">
                  {c.phone}
                  {c.email && <div className="text-xs text-slate-500">{c.email}</div>}
                </td>
                <td className="text-sm">{c.gst_number || "—"}</td>
                <td className="text-sm">{c.site_count || 0}</td>
                <td className="text-sm text-slate-500">{fmtDate(c.created_at)}</td>
                <td>
                  <button onClick={() => del(c.id)} className="p-1.5 rounded hover:bg-red-50 text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={7} className="text-center text-sm text-slate-500 py-10">No customers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Customer" : "New Customer"} size="lg">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Name *</label>
              <input className="input" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div><label className="label">Type</label>
              <select className="select" value={form.type || "residential"} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>
                <option value="residential">Residential</option>
                <option value="commercial">Commercial</option>
                <option value="industrial">Industrial</option>
                <option value="government">Government</option>
              </select>
            </div>
            <div><label className="label">Phone</label>
              <input className="input" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div><label className="label">Alt. Phone</label>
              <input className="input" value={form.alt_phone || ""} onChange={(e) => setForm({ ...form, alt_phone: e.target.value })} />
            </div>
            <div><label className="label">Email</label>
              <input className="input" type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div><label className="label">GST Number</label>
              <input className="input" value={form.gst_number || ""} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} />
            </div>
            <div className="col-span-2"><label className="label">Billing Address</label>
              <textarea className="textarea" rows={2} value={form.billing_address || ""} onChange={(e) => setForm({ ...form, billing_address: e.target.value })} />
            </div>
            <div className="col-span-2"><label className="label">Notes</label>
              <textarea className="textarea" rows={2} value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary">{form.id ? "Update" : "Create"}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
