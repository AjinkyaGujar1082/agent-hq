import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Customers from "./pages/Customers";
import CustomerDetail from "./pages/CustomerDetail";
import Sites from "./pages/Sites";
import SiteDetail from "./pages/SiteDetail";
import Inventory from "./pages/Inventory";
import Installations from "./pages/Installations";
import InstallationDetail from "./pages/InstallationDetail";
import NewInstallation from "./pages/NewInstallation";
import AMC from "./pages/AMC";
import Tickets from "./pages/Tickets";

function Protected({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/sites" element={<Sites />} />
          <Route path="/sites/:id" element={<SiteDetail />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/installations" element={<Installations />} />
          <Route path="/installations/new" element={<NewInstallation />} />
          <Route path="/installations/:id" element={<InstallationDetail />} />
          <Route path="/amc" element={<AMC />} />
          <Route path="/tickets" element={<Tickets />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
