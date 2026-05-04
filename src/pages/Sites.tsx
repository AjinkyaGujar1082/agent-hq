import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { api } from "../lib/api";
import type { Site } from "../lib/types";

export default function Sites() {
  const [sites, setSites] = useState<Site[]>([]);

  useEffect(() => {
    api<Site[]>("/sites").then(setSites);
  }, []);

  return (
    <>
      <PageHeader title="Sites" subtitle="All locations across customers" />
      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Site</th>
              <th>Customer</th>
              <th>Contact</th>
              <th>Address</th>
            </tr>
          </thead>
          <tbody>
            {sites.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link to={`/sites/${s.id}`} className="flex items-center gap-2 font-medium text-slate-900 hover:text-brand-600">
                    <MapPin className="w-4 h-4 text-slate-400" /> {s.name}
                  </Link>
                </td>
                <td>
                  <Link to={`/customers/${s.customer_id}`} className="text-sm hover:text-brand-600">
                    {s.customer_name}
                  </Link>
                </td>
                <td className="text-sm">
                  {s.contact_person && <div>{s.contact_person}</div>}
                  {s.contact_phone && <div className="text-slate-500 text-xs">{s.contact_phone}</div>}
                </td>
                <td className="text-sm text-slate-600 max-w-xs truncate">{s.address || "—"}</td>
              </tr>
            ))}
            {sites.length === 0 && (
              <tr><td colSpan={4} className="text-center text-sm text-slate-500 py-10">No sites yet — add one from a customer page.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
