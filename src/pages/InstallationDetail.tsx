import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import { api } from "../lib/api";
import type { Installation } from "../lib/types";
import { fmtDate, inr } from "../lib/format";

export default function InstallationDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [inst, setInst] = useState<Installation | null>(null);
  const [paid, setPaid] = useState(0);
  const [status, setStatus] = useState("pending");

  async function load() {
    const data = await api<Installation>(`/installations/${id}`);
    setInst(data);
    setPaid(data.paid_amount);
    setStatus(data.payment_status);
  }
  useEffect(() => {
    load();
  }, [id]);

  async function updatePayment(e: FormEvent) {
    e.preventDefault();
    if (!inst) return;
    await api(`/installations/${id}`, {
      method: "PUT",
      body: { paid_amount: paid, payment_status: status },
    });
    load();
  }

  async function del() {
    if (!confirm("Delete this installation? Stock will be returned to inventory.")) return;
    await api(`/installations/${id}`, { method: "DELETE" });
    nav("/installations");
  }

  if (!inst) return <div className="text-slate-500">Loading…</div>;
  const balance = inst.total_amount - inst.paid_amount;

  return (
    <>
      <Link to="/installations" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-3">
        <ArrowLeft className="w-4 h-4" /> Installations
      </Link>
      <PageHeader
        title={`Installation #${inst.id}`}
        subtitle={`${inst.customer_name} — ${inst.site_name}`}
        actions={
          <button onClick={del} className="btn-danger">
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Details</div>
          <div className="text-sm">
            <div>Date: <strong>{fmtDate(inst.installation_date)}</strong></div>
            <div>Technician: <strong>{inst.technician || "—"}</strong></div>
            <div>Site: <Link to={`/sites/${inst.site_id}`} className="text-brand-600 hover:underline">{inst.site_name}</Link></div>
            <div>Customer: <Link to={`/customers/${inst.customer_id}`} className="text-brand-600 hover:underline">{inst.customer_name}</Link></div>
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Payment</div>
          <div className="text-2xl font-bold">{inr(inst.total_amount)}</div>
          <div className="text-sm text-slate-600 mt-1">Paid: {inr(inst.paid_amount)}</div>
          <div className={`text-sm mt-1 ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}>
            Balance: <strong>{inr(balance)}</strong>
          </div>
          <div className="mt-2"><Badge value={inst.payment_status} /></div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Update Payment</div>
          <form onSubmit={updatePayment} className="space-y-2">
            <input className="input" type="number" value={paid} onChange={(e) => setPaid(Number(e.target.value))} />
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pending">pending</option>
              <option value="partial">partial</option>
              <option value="paid">paid</option>
            </select>
            <button className="btn-primary w-full">Update</button>
          </form>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 font-semibold text-slate-900">Items installed</div>
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Subtotal</th>
              <th>Serial #</th>
              <th>Warranty Until</th>
            </tr>
          </thead>
          <tbody>
            {inst.items?.map((it) => (
              <tr key={it.id}>
                <td className="font-medium">{it.product_name}</td>
                <td className="text-xs font-mono">{it.sku}</td>
                <td>{it.quantity}</td>
                <td>{inr(it.unit_price)}</td>
                <td className="font-medium">{inr(it.quantity * it.unit_price)}</td>
                <td className="text-xs">{it.serial_numbers || "—"}</td>
                <td className="text-sm">{fmtDate(it.warranty_until)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {inst.notes && (
        <div className="card p-5 mt-4">
          <div className="text-xs text-slate-500 uppercase font-semibold mb-2">Notes</div>
          <div className="text-sm whitespace-pre-line">{inst.notes}</div>
        </div>
      )}
    </>
  );
}
