import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus, MapPin, Phone, Mail, Building2, ArrowLeft } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import { api } from "../lib/api";
import type { Customer, Site } from "../lib/types";

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Site>>({ name: "", address: "" });

  async function load() {
    setCustomer(await api<Customer>(`/customers/${id}`));
  }
  useEffect(() => {
    load();
  }, [id]);

  async function saveSite(e: FormEvent) {
    e.preventDefault();
    await api("/sites", { method: "POST", body: { ...form, customer_id: Number(id) } });
    setOpen(false);
    setForm({ name: "", address: "" });
    load();
  }

  if (!customer) return <div className="text-slate-500">Loading…</div>;

  return (
    <>
      <Link to="/customers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-3">
        <ArrowLeft className="w-4 h-4" /> Customers
      </Link>
      <PageHeader
        title={customer.name}
        subtitle={`${customer.type} customer`}
        actions={
          <button onClick={() => setOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Site
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Contact</div>
          {customer.phone && <div className="flex items-center gap-2 text-sm mb-1"><Phone className="w-4 h-4 text-slate-400" />{customer.phone}</div>}
          {customer.alt_phone && <div className="flex items-center gap-2 text-sm mb-1"><Phone className="w-4 h-4 text-slate-400" />{customer.alt_phone}</div>}
          {customer.email && <div className="flex items-center gap-2 text-sm mb-1"><Mail className="w-4 h-4 text-slate-400" />{customer.email}</div>}
          {!customer.phone && !customer.email && <div className="text-sm text-slate-500">No contact info</div>}
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Billing</div>
          {customer.gst_number && <div className="flex items-center gap-2 text-sm mb-1"><Building2 className="w-4 h-4 text-slate-400" />GSTIN: {customer.gst_number}</div>}
          {customer.billing_address && <div className="text-sm text-slate-700 whitespace-pre-line">{customer.billing_address}</div>}
          {!customer.gst_number && !customer.billing_address && <div className="text-sm text-slate-500">No billing info</div>}
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Notes</div>
          <div className="text-sm text-slate-700 whitespace-pre-line">{customer.notes || "—"}</div>
        </div>
      </div>

      <h2 className="text-lg font-semibold text-slate-900 mb-3">Sites</h2>
      {customer.sites && customer.sites.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customer.sites.map((s) => (
            <Link key={s.id} to={`/sites/${s.id}`} className="card p-5 hover:shadow-md transition">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  {s.address && <div className="text-xs text-slate-500 mt-1 line-clamp-2">{s.address}</div>}
                  {s.contact_person && <div className="text-xs text-slate-500 mt-1">Contact: {s.contact_person} {s.contact_phone}</div>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center text-sm text-slate-500">No sites yet — add one to start tracking installations.</div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New Site">
        <form onSubmit={saveSite} className="space-y-3">
          <div><label className="label">Site Name *</label>
            <input className="input" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Main Shop, Warehouse 2" />
          </div>
          <div><label className="label">Address</label>
            <textarea className="textarea" rows={2} value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Contact Person</label>
              <input className="input" value={form.contact_person || ""} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div><label className="label">Contact Phone</label>
              <input className="input" value={form.contact_phone || ""} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </div>
          </div>
          <div><label className="label">Notes</label>
            <textarea className="textarea" rows={2} value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
