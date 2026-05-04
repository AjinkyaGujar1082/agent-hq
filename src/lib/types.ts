export type User = { id: number; name: string; email: string; role: string };

export type LeadStatus = "new" | "contacted" | "quoted" | "negotiating" | "won" | "lost";
export type Lead = {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  source?: string;
  requirement?: string;
  estimated_value?: number;
  status: LeadStatus;
  notes?: string;
  next_follow_up?: string;
  assigned_to?: number;
  created_at: string;
  updated_at: string;
};

export type Customer = {
  id: number;
  name: string;
  type: "residential" | "commercial" | "industrial" | "government";
  phone?: string;
  alt_phone?: string;
  email?: string;
  gst_number?: string;
  billing_address?: string;
  notes?: string;
  lead_id?: number;
  site_count?: number;
  created_at: string;
  sites?: Site[];
};

export type Site = {
  id: number;
  customer_id: number;
  customer_name?: string;
  name: string;
  address?: string;
  contact_person?: string;
  contact_phone?: string;
  notes?: string;
  installations?: Installation[];
  amc?: AMC[];
  tickets?: Ticket[];
};

export type Product = {
  id: number;
  sku?: string;
  name: string;
  category: string;
  brand?: string;
  model?: string;
  description?: string;
  unit_cost: number;
  unit_price: number;
  stock_qty: number;
  reorder_level: number;
  warranty_months: number;
  movements?: StockMovement[];
};

export type StockMovement = {
  id: number;
  product_id: number;
  change_qty: number;
  reason: string;
  notes?: string;
  created_at: string;
};

export type InstallationItem = {
  id: number;
  installation_id: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  category?: string;
  quantity: number;
  unit_price: number;
  serial_numbers?: string;
  warranty_until?: string;
};

export type Installation = {
  id: number;
  site_id: number;
  site_name?: string;
  customer_id?: number;
  customer_name?: string;
  installation_date: string;
  technician?: string;
  total_amount: number;
  paid_amount: number;
  payment_status: "pending" | "partial" | "paid";
  notes?: string;
  items?: InstallationItem[];
};

export type AMC = {
  id: number;
  site_id: number;
  site_name?: string;
  customer_id?: number;
  customer_name?: string;
  start_date: string;
  end_date: string;
  amount: number;
  visits_per_year: number;
  status: "active" | "expired" | "renewed" | "cancelled";
  notes?: string;
};

export type Ticket = {
  id: number;
  site_id: number;
  site_name?: string;
  customer_id?: number;
  customer_name?: string;
  title: string;
  description?: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved";
  assigned_to?: number;
  assignee_name?: string;
  reported_at: string;
  resolved_at?: string;
  resolution?: string;
  charge_amount?: number;
};

export type DashboardData = {
  counts: {
    leads_open: number;
    customers: number;
    sites: number;
    open_tickets: number;
    active_amc: number;
    low_stock: number;
  };
  expiring_amc: AMC[];
  recent_tickets: Ticket[];
  upcoming_followups: Lead[];
  low_stock: Product[];
  revenue_this_month: number;
  revenue_last_30d: number;
};
