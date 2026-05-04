import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Headphones, Wrench, Plus, Phone } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Modal from "../components/Modal";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { Site, AMC, Ticket } from "../lib/types";
import { fmtDate, inr, daysFromNow } from "../lib/format";

export default function SiteDetail() {
  const { id } = useParams();
  const [site, setSite] = useState<any>(null);
  const [amcOpen, setAmcOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [amcForm, setAmcForm] = useState<Partial<AMC>>({ status: "active", visits_per_year: 4 });
  const [ticketForm, setTicketForm] = useState<Partial<Ticket>>({ priority: "normal", status: "open" });

  async function load() {
    setSite(await api(`/sites/${id}`));
  }
  useEffect(() => {
    load();
  }, [id]);

  async function saveAmc(e: FormEvent) {
    e.preventDefault();
    await api("/amc", { method: "POST", body: { ...amcForm, site_id: Number(id) } });
    setAmcOpen(false);
    setAmcForm({ status: "active", visits_per_year: 4 });
    load();
  }

  async function saveTicket(e: FormEvent) {
    e.preventDefault();
    await api("/tickets", { method: "POST", body: { ...ticketForm, site_id: Number(id) } });
    setTicketOpen(false);
    setTicketForm({ priority: "normal", status: "open" });
    load();
  }

  if (!site) return <div className="text-slate-500">Loading…</div>;

  return (
    <>
      <Link to={`/customers/${site.customer_id}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-3">
        <ArrowLeft className="w-4 h-4" /> {site.customer_name}
      </Link>
      <PageHeader title={site.name} subtitle={site.address} />

      <div className="card p-5 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Customer</div>
          <Link to={`/customers/${site.customer_id}`} className="text-sm font-medium hover:text-brand-600">{site.customer_name}</Link>
          {site.customer_phone && <div className="flex items-center gap-1 text-sm text-slate-600 mt-1"><Phone className="w-3 h-3" /> {site.customer_phone}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Site Contact</div>
          <div className="text-sm">{site.contact_person || "—"}</div>
          {site.contact_phone && <div className="text-sm text-slate-600">{site.contact_phone}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Notes</div>
          <div className="text-sm whitespace-pre-line">{site.notes || "—"}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Wrench className="w-4 h-4" /> Installations</h2>
            <Link to={`/installations/new?site_id=${id}`} className="btn-secondary py-1 px-2 text-xs">
              <Plus className="w-3 h-3" /> Add
            </Link>
          </div>
          {site.installations.length === 0 ? (
            <div className="text-sm text-slate-500">No installations yet.</div>
          ) : (
            <ul className="space-y-3">
              {site.installations.map((inst: any) => (
                <li key={inst.id} className="border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex items-center justify-between">
                    <Link to={`/installations/${inst.id}`} className="font-medium hover:text-brand-600">
                      Installation #{inst.id} · {fmtDate(inst.installation_date)}
                    </Link>
                    <Badge value={inst.payment_status} />
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {inst.items.length} item(s) · {inr(inst.total_amount)} (paid {inr(inst.paid_amount)})
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {inst.items.slice(0, 3).map((it: any) => `${it.quantity}× ${it.product_name}`).join(", ")}
                    {inst.items.length > 3 && ` +${inst.items.length - 3} more`}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> AMC Contracts</h2>
            <button onClick={() => setAmcOpen(true)} className="btn-secondary py-1 px-2 text-xs">
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
          {site.amc.length === 0 ? (
            <div className="text-sm text-slate-500">No AMC contracts.</div>
          ) : (
            <ul className="space-y-3">
              {site.amc.map((a: AMC) => {
                const days = daysFromNow(a.end_date);
                return (
                  <li key={a.id} className="border-b border-slate-100 pb-3 last:border-0">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-slate-800">{fmtDate(a.start_date)} → {fmtDate(a.end_date)}</div>
                      <Badge value={a.status} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {inr(a.amount)} · {a.visits_per_year} visits/year
                      {a.status === "active" && days !== null && (
                        <span className={`ml-2 ${days <= 30 ? "text-red-600" : ""}`}>
                          {days >= 0 ? `${days} days remaining` : `expired ${Math.abs(days)} days ago`}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Headphones className="w-4 h-4" /> Service Tickets</h2>
            <button onClick={() => setTicketOpen(true)} className="btn-secondary py-1 px-2 text-xs">
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
          {site.tickets.length === 0 ? (
            <div className="text-sm text-slate-500">No service tickets.</div>
          ) : (
            <ul className="space-y-3">
              {site.tickets.map((t: Ticket) => (
                <li key={t.id} className="border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-slate-800">{t.title}</div>
                    <div className="flex items-center gap-2">
                      <Badge value={t.priority} />
                      <Badge value={t.status} />
                    </div>
                  </div>
                  {t.description && <div className="text-sm text-slate-600 mt-1">{t.description}</div>}
                  <div className="text-xs text-slate-500 mt-1">Reported {fmtDate(t.reported_at)}{t.resolved_at && ` · Resolved ${fmtDate(t.resolved_at)}`}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Modal open={amcOpen} onClose={() => setAmcOpen(false)} title="New AMC Contract">
        <form onSubmit={saveAmc} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Start Date *</label>
              <input className="input" type="date" value={amcForm.start_date || ""} onChange={(e) => setAmcForm({ ...amcForm, start_date: e.target.value })} required />
            </div>
            <div><label className="label">End Date *</label>
              <input className="input" type="date" value={amcForm.end_date || ""} onChange={(e) => setAmcForm({ ...amcForm, end_date: e.target.value })} required />
            </div>
            <div><label className="label">Amount (₹)</label>
              <input className="input" type="number" value={amcForm.amount || 0} onChange={(e) => setAmcForm({ ...amcForm, amount: Number(e.target.value) })} />
            </div>
            <div><label className="label">Visits / year</label>
              <input className="input" type="number" value={amcForm.visits_per_year || 4} onChange={(e) => setAmcForm({ ...amcForm, visits_per_year: Number(e.target.value) })} />
            </div>
            <div className="col-span-2"><label className="label">Notes</label>
              <textarea className="textarea" rows={2} value={amcForm.notes || ""} onChange={(e) => setAmcForm({ ...amcForm, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setAmcOpen(false)}>Cancel</button>
            <button className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={ticketOpen} onClose={() => setTicketOpen(false)} title="New Service Ticket">
        <form onSubmit={saveTicket} className="space-y-3">
          <div><label className="label">Title *</label>
            <input className="input" value={ticketForm.title || ""} onChange={(e) => setTicketForm({ ...ticketForm, title: e.target.value })} required />
          </div>
          <div><label className="label">Description</label>
            <textarea className="textarea" rows={3} value={ticketForm.description || ""} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Priority</label>
              <select className="select" value={ticketForm.priority || "normal"} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as any })}>
                <option value="low">low</option><option value="normal">normal</option><option value="high">high</option><option value="urgent">urgent</option>
              </select>
            </div>
            <div><label className="label">Charge Amount (₹)</label>
              <input className="input" type="number" value={ticketForm.charge_amount || 0} onChange={(e) => setTicketForm({ ...ticketForm, charge_amount: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setTicketOpen(false)}>Cancel</button>
            <button className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
