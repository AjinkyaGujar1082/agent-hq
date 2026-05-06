import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, RefreshCcw, Trash2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { AMC } from "../lib/types";
import { fmtDate, inr, daysFromNow } from "../lib/format";

export default function AMCPage() {
  const [items, setItems] = useState<AMC[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "expiring">("all");

  async function load() {
    const query: any = {};
    if (filter === "active") query.status = "active";
    if (filter === "expiring") query.expiring = "30";
    setItems(await api<AMC[]>("/amc", { query }));
  }
  useEffect(() => {
    load();
  }, [filter]);

  async function renew(amc: AMC) {
    const months = Number(prompt("Renew for how many months?", "12"));
    if (!months) return;
    await api(`/amc/${amc.id}/renew`, { method: "POST", body: { months } });
    load();
  }

  async function del(id: number) {
    if (!confirm("Delete this AMC contract?")) return;
    await api(`/amc/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <PageHeader title="AMC Contracts" subtitle="Annual maintenance contracts" />

      <div className="card mb-4 p-3 flex gap-2">
        {([
          ["all", "All"],
          ["active", "Active"],
          ["expiring", "Expiring (30d)"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              filter === key ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Site</th>
              <th>Period</th>
              <th>Amount</th>
              <th>Visits/yr</th>
              <th>Days Left</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => {
              const days = daysFromNow(a.end_date);
              return (
                <tr key={a.id}>
                  <td>
                    <Link to={`/customers/${a.customer_id}`} className="font-medium hover:text-brand-600 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                      {a.customer_name}
                    </Link>
                  </td>
                  <td>
                    <Link to={`/sites/${a.site_id}`} className="text-sm hover:text-brand-600">{a.site_name}</Link>
                  </td>
                  <td className="text-sm">{fmtDate(a.start_date)} → {fmtDate(a.end_date)}</td>
                  <td className="text-sm font-medium">{inr(a.amount)}</td>
                  <td className="text-sm">{a.visits_per_year}</td>
                  <td>
                    {a.status === "active" && days !== null ? (
                      <span className={`badge ${days <= 30 ? (days <= 7 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700") : "bg-emerald-100 text-emerald-700"}`}>
                        {days >= 0 ? `${days} days` : "expired"}
                      </span>
                    ) : <span className="text-sm text-slate-400">—</span>}
                  </td>
                  <td><Badge value={a.status} /></td>
                  <td>
                    <div className="flex items-center gap-1">
                      {a.status === "active" && (
                        <button onClick={() => renew(a)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600" title="Renew">
                          <RefreshCcw className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => del(a.id)} className="p-1.5 rounded hover:bg-red-50 text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr><td colSpan={8} className="text-center text-sm text-slate-500 py-10">No AMC contracts in this view.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
