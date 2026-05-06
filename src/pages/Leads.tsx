import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Phone, Trash2, ArrowRight } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { Lead, LeadStatus } from "../lib/types";
import { fmtDate, inr } from "../lib/format";

const STATUSES: LeadStatus[] = ["new", "contacted", "quoted", "negotiating", "won", "lost"];

const empty: Partial<Lead> = {
  name: "",
  phone: "",
  email: "",
  address: "",
  source: "Walk-in",
  requirement: "",
  estimated_value: 0,
  status: "new",
  notes: "",
  next_follow_up: "",
};

export default function Leads() {
  const nav = useNavigate();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Lead>>(empty);

  async function load() {
    const data = await api<Lead[]>("/leads", { query: { q, status } });
    setLeads(data);
  }

  useEffect(() => {
    load();
  }, [q, status]);

  async function save(e: FormEvent) {
    e.preventDefault();
    const payload = { ...form, estimated_value: Number(form.estimated_value || 0) };
    if (form.id) await api(`/leads/${form.id}`, { method: "PUT", body: payload });
    else await api("/leads", { method: "POST", body: payload });
    setOpen(false);
    setForm(empty);
    load();
  }

  async function del(id: number) {
    if (!confirm("Delete this lead?")) return;
    await api(`/leads/${id}`, { method: "DELETE" });
    load();
  }

  async function convert(l: Lead) {
    if (!confirm(`Convert "${l.name}" to a customer?`)) return;
    const cust = await api<{ id: number }>(`/leads/${l.id}/convert`, { method: "POST", body: {} });
    nav(`/customers/${cust.id}`);
  }

  return (
    <>
      <PageHeader
        title="Leads"
        subtitle="Capture and follow-up potential customers"
        actions={
          <button onClick={() => { setForm(empty); setOpen(true); }} className="btn-primary">
            <Plus className="w-4 h-4" /> New Lead
          </button>
        }
      />

      <div className="card mb-4 p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, email…" className="input pl-9" />
        </div>
        <select className="select w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contact</th>
              <th>Source</th>
              <th>Requirement</th>
              <th>Est. Value</th>
              <th>Follow-up</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id}>
                <td>
                  <button className="font-medium text-slate-900 hover:text-brand-600" onClick={() => { setForm(l); setOpen(true); }}>
                    {l.name}
                  </button>
                </td>
                <td>
                  {l.phone && <div className="flex items-center gap-1 text-sm"><Phone className="w-3 h-3" /> {l.phone}</div>}
                  {l.email && <div className="text-xs text-slate-500">{l.email}</div>}
                </td>
                <td className="text-sm">{l.source || "—"}</td>
                <td className="text-sm text-slate-600 max-w-[240px] truncate">{l.requirement || "—"}</td>
                <td className="text-sm">{inr(l.estimated_value)}</td>
                <td className="text-sm">{fmtDate(l.next_follow_up)}</td>
                <td><Badge value={l.status} /></td>
                <td>
                  <div className="flex items-center gap-1">
                    {l.status !== "won" && l.status !== "lost" && (
                      <button onClick={() => convert(l)} className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600" title="Convert to customer">
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => del(l.id)} className="p-1.5 rounded hover:bg-red-50 text-red-600" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr><td colSpan={8} className="text-center text-sm text-slate-500 py-10">No leads yet — add your first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Lead" : "New Lead"} size="lg">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Name *</label>
              <input className="input" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div><label className="label">Phone</label>
              <input className="input" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div><label className="label">Email</label>
              <input className="input" type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div><label className="label">Source</label>
              <select className="select" value={form.source || ""} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option value="Walk-in">Walk-in</option>
                <option value="Phone">Phone</option>
                <option value="Reference">Reference</option>
                <option value="Website">Website</option>
                <option value="Social Media">Social Media</option>
                <option value="JustDial">JustDial</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="col-span-2"><label className="label">Address</label>
              <input className="input" value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="col-span-2"><label className="label">Requirement</label>
              <textarea className="textarea" rows={2} value={form.requirement || ""} onChange={(e) => setForm({ ...form, requirement: e.target.value })} placeholder="e.g. 4 dome cameras + DVR for shop" />
            </div>
            <div><label className="label">Estimated Value (₹)</label>
              <input className="input" type="number" value={form.estimated_value || 0} onChange={(e) => setForm({ ...form, estimated_value: Number(e.target.value) })} />
            </div>
            <div><label className="label">Status</label>
              <select className="select" value={form.status || "new"} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div><label className="label">Next Follow-up</label>
              <input className="input" type="date" value={form.next_follow_up?.slice(0, 10) || ""} onChange={(e) => setForm({ ...form, next_follow_up: e.target.value })} />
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
