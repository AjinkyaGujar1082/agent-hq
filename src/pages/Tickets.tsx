import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Headphones, Trash2, CheckCircle2, Pencil } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import Modal from "../components/Modal";
import { api } from "../lib/api";
import type { Ticket } from "../lib/types";
import { fmtDateTime, inr } from "../lib/format";

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState<"open" | "in_progress" | "resolved" | "all">("open");
  const [edit, setEdit] = useState<Ticket | null>(null);

  async function load() {
    const query: any = {};
    if (filter !== "all") query.status = filter;
    setTickets(await api<Ticket[]>("/tickets", { query }));
  }
  useEffect(() => {
    load();
  }, [filter]);

  async function update(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    await api(`/tickets/${edit.id}`, { method: "PUT", body: edit });
    setEdit(null);
    load();
  }

  async function quickResolve(t: Ticket) {
    const resolution = prompt("Resolution notes (optional):") || t.resolution || "";
    await api(`/tickets/${t.id}`, { method: "PUT", body: { ...t, status: "resolved", resolution } });
    load();
  }

  async function del(id: number) {
    if (!confirm("Delete ticket?")) return;
    await api(`/tickets/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <PageHeader title="Service Tickets" subtitle="Customer service requests and complaints" />

      <div className="card mb-4 p-3 flex gap-2">
        {(["open", "in_progress", "resolved", "all"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition capitalize ${
              filter === k ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {k.replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Customer / Site</th>
              <th>Reported</th>
              <th>Priority</th>
              <th>Status</th>
              <th className="text-right">Charge</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td>
                  <div className="font-medium text-slate-900 flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-slate-400" /> {t.title}
                  </div>
                  {t.description && <div className="text-xs text-slate-500 mt-1 line-clamp-1">{t.description}</div>}
                </td>
                <td className="text-sm">
                  <Link to={`/customers/${t.customer_id}`} className="font-medium hover:text-brand-600">{t.customer_name}</Link>
                  <div className="text-xs text-slate-500"><Link to={`/sites/${t.site_id}`} className="hover:text-brand-600">{t.site_name}</Link></div>
                </td>
                <td className="text-sm">{fmtDateTime(t.reported_at)}</td>
                <td><Badge value={t.priority} /></td>
                <td><Badge value={t.status} /></td>
                <td className="text-right text-sm">{inr(t.charge_amount)}</td>
                <td>
                  <div className="flex items-center gap-1">
                    {t.status !== "resolved" && (
                      <button onClick={() => quickResolve(t)} className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600" title="Mark resolved">
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => setEdit(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-600" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => del(t.id)} className="p-1.5 rounded hover:bg-red-50 text-red-600" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr><td colSpan={7} className="text-center text-sm text-slate-500 py-10">No tickets.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit Ticket" size="lg">
        {edit && (
          <form onSubmit={update} className="space-y-3">
            <div><label className="label">Title *</label>
              <input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required />
            </div>
            <div><label className="label">Description</label>
              <textarea className="textarea" rows={3} value={edit.description || ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className="label">Status</label>
                <select className="select" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as any })}>
                  <option value="open">open</option><option value="in_progress">in_progress</option><option value="resolved">resolved</option>
                </select>
              </div>
              <div><label className="label">Priority</label>
                <select className="select" value={edit.priority} onChange={(e) => setEdit({ ...edit, priority: e.target.value as any })}>
                  <option value="low">low</option><option value="normal">normal</option><option value="high">high</option><option value="urgent">urgent</option>
                </select>
              </div>
              <div><label className="label">Charge (₹)</label>
                <input className="input" type="number" value={edit.charge_amount || 0} onChange={(e) => setEdit({ ...edit, charge_amount: Number(e.target.value) })} />
              </div>
            </div>
            <div><label className="label">Resolution</label>
              <textarea className="textarea" rows={2} value={edit.resolution || ""} onChange={(e) => setEdit({ ...edit, resolution: e.target.value })} placeholder="What was done to fix it" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn-primary">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
