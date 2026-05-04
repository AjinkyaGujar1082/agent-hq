import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, Users, MapPin, Headphones, ShieldCheck, AlertTriangle, IndianRupee } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { DashboardData } from "../lib/types";
import { inr, fmtDate, daysFromNow } from "../lib/format";

const stats = [
  { key: "leads_open", label: "Open Leads", icon: UserPlus, color: "text-blue-600 bg-blue-50", to: "/leads" },
  { key: "customers", label: "Customers", icon: Users, color: "text-indigo-600 bg-indigo-50", to: "/customers" },
  { key: "sites", label: "Sites", icon: MapPin, color: "text-purple-600 bg-purple-50", to: "/sites" },
  { key: "open_tickets", label: "Open Tickets", icon: Headphones, color: "text-amber-600 bg-amber-50", to: "/tickets" },
  { key: "active_amc", label: "Active AMC", icon: ShieldCheck, color: "text-emerald-600 bg-emerald-50", to: "/amc" },
  { key: "low_stock", label: "Low Stock Items", icon: AlertTriangle, color: "text-red-600 bg-red-50", to: "/inventory?low=true" },
] as const;

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api<DashboardData>("/dashboard").then(setData).catch(console.error);
  }, []);

  if (!data) return <div className="text-slate-500">Loading…</div>;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of your CCTV business" />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {stats.map(({ key, label, icon: Icon, color, to }) => (
          <Link key={key} to={to} className="card p-4 hover:shadow-md transition">
            <div className={`w-9 h-9 rounded-lg ${color} flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-bold text-slate-900">{data.counts[key as keyof typeof data.counts]}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <IndianRupee className="w-4 h-4 text-emerald-600" />
            <h3 className="font-semibold text-slate-900">This Month — Collections</h3>
          </div>
          <div className="text-3xl font-bold text-slate-900">{inr(data.revenue_this_month)}</div>
          <div className="text-xs text-slate-500 mt-1">From installation payments</div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <IndianRupee className="w-4 h-4 text-blue-600" />
            <h3 className="font-semibold text-slate-900">Last 30 Days — Collections</h3>
          </div>
          <div className="text-3xl font-bold text-slate-900">{inr(data.revenue_last_30d)}</div>
          <div className="text-xs text-slate-500 mt-1">Rolling 30-day window</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">AMC Expiring Soon (30 days)</h3>
            <Link to="/amc" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          {data.expiring_amc.length === 0 ? (
            <div className="text-sm text-slate-500">No AMC contracts expiring in the next 30 days.</div>
          ) : (
            <ul className="space-y-2">
              {data.expiring_amc.map((a) => {
                const days = daysFromNow(a.end_date) ?? 0;
                return (
                  <li key={a.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                    <div>
                      <div className="font-medium text-slate-800">{a.customer_name} — {a.site_name}</div>
                      <div className="text-xs text-slate-500">Expires {fmtDate(a.end_date)}</div>
                    </div>
                    <span className={`badge ${days <= 7 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                      {days} day{days === 1 ? "" : "s"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Open Tickets</h3>
            <Link to="/tickets" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          {data.recent_tickets.length === 0 ? (
            <div className="text-sm text-slate-500">No open tickets.</div>
          ) : (
            <ul className="space-y-2">
              {data.recent_tickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                  <div>
                    <div className="font-medium text-slate-800">{t.title}</div>
                    <div className="text-xs text-slate-500">{t.customer_name} — {t.site_name}</div>
                  </div>
                  <Badge value={t.priority} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Lead Follow-ups (next 7 days)</h3>
            <Link to="/leads" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          {data.upcoming_followups.length === 0 ? (
            <div className="text-sm text-slate-500">No scheduled follow-ups.</div>
          ) : (
            <ul className="space-y-2">
              {data.upcoming_followups.map((l) => (
                <li key={l.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                  <div>
                    <div className="font-medium text-slate-800">{l.name}</div>
                    <div className="text-xs text-slate-500">{l.phone} · {fmtDate(l.next_follow_up)}</div>
                  </div>
                  <Badge value={l.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Low Stock Alerts</h3>
            <Link to="/inventory" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          {data.low_stock.length === 0 ? (
            <div className="text-sm text-slate-500">All products are above reorder level.</div>
          ) : (
            <ul className="space-y-2">
              {data.low_stock.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
                  <div>
                    <div className="font-medium text-slate-800">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.brand} {p.model} · {p.sku}</div>
                  </div>
                  <span className="badge bg-red-100 text-red-700">{p.stock_qty} left</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
