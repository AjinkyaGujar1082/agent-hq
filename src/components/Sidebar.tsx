import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  MapPin,
  Package,
  Wrench,
  ShieldCheck,
  Headphones,
  LogOut,
  ShieldHalf,
} from "lucide-react";
import { useAuth } from "../lib/auth";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/leads", label: "Leads", icon: UserPlus },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/sites", label: "Sites", icon: MapPin },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/installations", label: "Installations", icon: Wrench },
  { to: "/amc", label: "AMC Contracts", icon: ShieldCheck },
  { to: "/tickets", label: "Service Tickets", icon: Headphones },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  return (
    <aside className="w-60 shrink-0 bg-slate-900 text-slate-200 flex flex-col">
      <div className="px-5 py-5 flex items-center gap-2 border-b border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center">
          <ShieldHalf className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-white leading-tight">SecureCRM</div>
          <div className="text-xs text-slate-400 leading-tight">CCTV & Security</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                isActive
                  ? "bg-brand-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-3 py-3 border-t border-slate-800">
        <div className="px-3 pb-2">
          <div className="text-sm font-medium text-white">{user?.name}</div>
          <div className="text-xs text-slate-400">{user?.email}</div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
