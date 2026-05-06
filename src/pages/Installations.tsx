import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Wrench } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { Installation } from "../lib/types";
import { fmtDate, inr } from "../lib/format";

export default function Installations() {
  const [items, setItems] = useState<Installation[]>([]);

  useEffect(() => {
    api<Installation[]>("/installations").then(setItems);
  }, []);

  return (
    <>
      <PageHeader
        title="Installations"
        subtitle="Record of all completed CCTV installations"
        actions={
          <Link to="/installations/new" className="btn-primary"><Plus className="w-4 h-4" /> New Installation</Link>
        }
      />

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Date</th>
              <th>Customer / Site</th>
              <th>Technician</th>
              <th className="text-right">Total</th>
              <th className="text-right">Paid</th>
              <th>Payment</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link to={`/installations/${i.id}`} className="flex items-center gap-2 font-medium text-slate-900 hover:text-brand-600">
                    <Wrench className="w-4 h-4 text-slate-400" /> #{i.id}
                  </Link>
                </td>
                <td className="text-sm">{fmtDate(i.installation_date)}</td>
                <td className="text-sm">
                  <Link to={`/customers/${i.customer_id}`} className="font-medium hover:text-brand-600">{i.customer_name}</Link>
                  <div className="text-xs text-slate-500">{i.site_name}</div>
                </td>
                <td className="text-sm">{i.technician || "—"}</td>
                <td className="text-sm text-right font-medium">{inr(i.total_amount)}</td>
                <td className="text-sm text-right">{inr(i.paid_amount)}</td>
                <td><Badge value={i.payment_status} /></td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={7} className="text-center text-sm text-slate-500 py-10">No installations recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
